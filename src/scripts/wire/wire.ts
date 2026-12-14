import { getMotion, ScrollTrigger } from '../motion'
import { getSound } from '../sound'
import { buildWirePath, type Point } from './path'

const NS = 'http://www.w3.org/2000/svg'
const RADIUS = 24
const RING_RADIUS = 4
/** How far down the screen the drawing tip sits, as a share of the viewport height. */
const TIP = 0.9
const SAMPLE_STEP = 4
const WIDE = '(min-width: 768px)'

let teardown: (() => void) | null = null

interface Profile {
  /** y of the path at each sample, y never decreases along the wire */
  ys: number[]
  lens: number[]
}

/** The path length at which the wire reaches height `y`. */
function lengthAtY({ ys, lens }: Profile, y: number): number {
  const lastLen = lens[lens.length - 1] ?? 0
  const firstY = ys[0] ?? 0
  if (y < firstY) return 0
  let lo = 0
  let hi = ys.length - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if ((ys[mid] ?? 0) <= y) lo = mid
    else hi = mid - 1
  }
  if (lo >= ys.length - 1) return lastLen
  const y0 = ys[lo] ?? 0
  const y1 = ys[lo + 1] ?? y0
  const l0 = lens[lo] ?? 0
  const l1 = lens[lo + 1] ?? l0
  return y1 === y0 ? l0 : l0 + ((y - y0) / (y1 - y0)) * (l1 - l0)
}

function relativeBox(el: Element, origin: DOMRect) {
  const r = el.getBoundingClientRect()
  return {
    left: r.left - origin.left,
    right: r.right - origin.left,
    top: r.top - origin.top,
    bottom: r.bottom - origin.top,
    centreX: r.left + r.width / 2 - origin.left,
    centreY: r.top + r.height / 2 - origin.top,
  }
}

/**
 * Draws the yellow wire: from the code portrait, down a left rail past a node at each section,
 * to the Book a call button. Decoration only: it is hidden from assistive tech and never takes
 * pointer events.
 */
export function initWire(main: HTMLElement): void {
  teardown?.()
  teardown = null

  const svg = main.querySelector<SVGSVGElement>('svg[data-wire]')
  const path = svg?.querySelector<SVGPathElement>('path[data-wire-path]')
  const probe = main.querySelector<HTMLElement>('[data-wire-probe]')
  const start = main.querySelector<HTMLElement>('[data-wire-start]')
  const end = main.querySelector<HTMLElement>('[data-wire-end]')
  if (!svg || !path || !probe || !start || !end) return

  const { allowed } = getMotion()
  const hero = main.querySelector<HTMLElement>('[data-hero]') ?? start

  let profile: Profile = { ys: [], lens: [] }
  let total = 0
  let nodeLens: number[] = []
  let rings: SVGCircleElement[] = []
  let reached: boolean[] = []

  /** Moves the dash and fills the nodes the wire has passed. Ticks only for new ones, once. */
  const update = (silent: boolean) => {
    if (total === 0) return
    let drawn = total
    if (allowed) {
      const tipY = window.innerHeight * TIP - main.getBoundingClientRect().top
      drawn = lengthAtY(profile, tipY)
      path.style.strokeDashoffset = String(Math.max(0, total - drawn))
    }
    let fresh = false
    rings.forEach((ring, i) => {
      const now = drawn >= (nodeLens[i] ?? Number.POSITIVE_INFINITY)
      if (now === reached[i]) return
      reached[i] = now
      ring.toggleAttribute('data-reached', now)
      if (now) fresh = true
    })
    if (fresh && !silent && allowed) getSound().play('tick')
  }

  const build = () => {
    const origin = main.getBoundingClientRect()
    const railX = probe.getBoundingClientRect().width
    const heroBox = relativeBox(hero, origin)
    const endBox = relativeBox(end, origin)

    const nodes = [...main.querySelectorAll<HTMLElement>('[data-wire-node]')].map((node) => {
      const heading = node.querySelector('h2') ?? node
      return relativeBox(heading, origin).centreY
    })

    const points: Point[] = []
    const disc = start.querySelector<HTMLElement>('[data-portrait-disc]')
    if (window.matchMedia(WIDE).matches && disc) {
      const d = relativeBox(disc, origin)
      const r = (d.right - d.left) / 2
      // The run left stays 24px above the hero's bottom, or lower if a floating shot is there.
      const shots = [...start.querySelectorAll('[data-shot]')].map((el) => relativeBox(el, origin))
      let shotsBottom = Number.NEGATIVE_INFINITY
      for (const shot of shots) shotsBottom = Math.max(shotsBottom, shot.bottom + 12 + 8)
      const run = Math.max(heroBox.bottom - 24, shotsBottom)
      // The drop is a point on the visible lower part of the circle, inside the viewport and
      // clear of any floating shot it would otherwise fall through (shots bob by 12px).
      let x = d.centreX + r * 0.25
      for (const shot of shots) {
        const overlapsDrop = shot.bottom + 20 > d.centreY && shot.top - 20 < run
        if (overlapsDrop && x > shot.left - 20 && x < shot.right + 20) x = shot.right + 20
      }
      x = Math.min(x, origin.width - 24, d.centreX + r * 0.9)
      const half = Math.sqrt(Math.max(0, r * r - (x - d.centreX) ** 2))
      const y = Math.min(d.centreY + half * 0.5, heroBox.bottom - 48)
      points.push({ x, y }, { x, y: run }, { x: railX, y: run })
    } else {
      points.push({ x: railX, y: heroBox.bottom })
    }
    points.push({ x: railX, y: endBox.centreY }, { x: endBox.left, y: endBox.centreY })

    svg.setAttribute('width', String(origin.width))
    svg.setAttribute('height', String(origin.height))
    svg.setAttribute('viewBox', `0 0 ${origin.width} ${origin.height}`)
    path.setAttribute('d', buildWirePath(points, RADIUS))

    total = path.getTotalLength()
    const ys: number[] = []
    const lens: number[] = []
    for (let len = 0; len < total; len += SAMPLE_STEP) {
      ys.push(path.getPointAtLength(len).y)
      lens.push(len)
    }
    ys.push(path.getPointAtLength(total).y)
    lens.push(total)
    profile = { ys, lens }

    if (allowed) path.style.strokeDasharray = String(total)

    for (const ring of rings) ring.remove()
    rings = nodes.map((y) => {
      const ring = document.createElementNS(NS, 'circle')
      ring.setAttribute('class', 'wire-ring')
      ring.setAttribute('data-wire-ring', '')
      ring.setAttribute('cx', String(railX))
      ring.setAttribute('cy', String(y))
      ring.setAttribute('r', String(RING_RADIUS))
      svg.append(ring)
      return ring
    })
    nodeLens = nodes.map((y) => lengthAtY(profile, y))
    reached = rings.map(() => false)

    update(true)
    main.setAttribute('data-wire-ready', '')
  }

  // One rebuild per frame at most, however many resizes or font loads arrive.
  let frame = 0
  const schedule = () => {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!main.isConnected) {
        teardown?.()
        return
      }
      build()
      if (allowed) ScrollTrigger.refresh()
    })
  }

  build()

  const observer = new ResizeObserver(schedule)
  observer.observe(main)
  window.addEventListener('load', schedule)
  document.fonts.ready.then(schedule)

  const trigger = allowed
    ? ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: () => update(false),
      })
    : null

  teardown = () => {
    observer.disconnect()
    window.removeEventListener('load', schedule)
    cancelAnimationFrame(frame)
    frame = 0
    trigger?.kill()
    main.removeAttribute('data-wire-ready')
    teardown = null
  }
}
