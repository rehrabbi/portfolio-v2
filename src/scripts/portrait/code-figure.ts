import { motionAllowed } from '../motion'
import { alphaBounds, type Cell, sampleCells } from './sample'

const GLYPHS = '{}[]()<>/\\;:=+-*#%&|!?01'
const FAR = -9999
/** Pointer position below this means "no cursor nearby". */
const NEAR = -999
/** A cursor that has not moved for this long counts as calm, so the loop can idle. */
const REST_MS = 500

export interface FigureOptions {
  cols: number
  text: string
  palette: (lum: number) => string
  aspect?: number
}

const clamp = (lo: number, hi: number, v: number) => Math.min(hi, Math.max(lo, v))
const randomGlyph = () => GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length))

/**
 * An image redrawn as code characters. They fly in from scattered spots and settle while
 * `progress` goes from 0 to 1 (the caller drives it), scrambling until each one lands, and the
 * cursor pushes nearby characters aside. The frame loop only runs while the canvas is on screen
 * and stops once everything is settled with no cursor nearby.
 */
export class CodeFigure {
  /** 0 to 1, set by the caller (a GSAP tween). */
  progress = 0

  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly cols: number
  private readonly text: string
  private readonly palette: (lum: number) => string
  private readonly aspect: number

  private cells: Cell[] = []
  private colors: string[] = []
  private scramble: string[] = []
  private rows = 0
  private cw = 0
  private ch = 0
  private offX = 0
  private offY = 0
  private dpr = 1
  private family = 'monospace'
  private frame = 0
  private raf = 0
  private mouseX = FAR
  private mouseY = FAR
  private lastMove = 0
  private running = false
  private visible = true
  private settled = false
  private io: IntersectionObserver | undefined
  private ro: ResizeObserver | undefined

  constructor(canvas: HTMLCanvasElement, opts: FigureOptions) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2d canvas is not available')
    this.canvas = canvas
    this.ctx = ctx
    this.cols = opts.cols
    this.text = opts.text
    this.palette = opts.palette
    this.aspect = opts.aspect ?? 0.56
  }

  get done(): boolean {
    return this.settled
  }

  /** Samples the image into one cell per visible pixel. Call before `start`. */
  load(img: HTMLImageElement): void {
    const pw = 240
    const ph = Math.max(1, Math.round((pw * img.naturalHeight) / img.naturalWidth))
    const probe = document.createElement('canvas')
    probe.width = pw
    probe.height = ph
    const pc = probe.getContext('2d', { willReadFrequently: true })
    if (!pc) return
    pc.drawImage(img, 0, 0, pw, ph)
    const box = alphaBounds(pc.getImageData(0, 0, pw, ph))
    if (!box) return

    const sx = (box.x0 / pw) * img.naturalWidth
    const sy = (box.y0 / ph) * img.naturalHeight
    const sw = ((box.x1 - box.x0 + 1) / pw) * img.naturalWidth
    const sh = ((box.y1 - box.y0 + 1) / ph) * img.naturalHeight
    const rows = Math.max(1, Math.round(this.cols * (sh / sw) * this.aspect))
    const small = document.createElement('canvas')
    small.width = this.cols
    small.height = rows
    const g = small.getContext('2d', { willReadFrequently: true })
    if (!g) return
    g.drawImage(img, sx, sy, sw, sh, 0, 0, this.cols, rows)

    this.rows = rows
    this.cells = sampleCells(g.getImageData(0, 0, this.cols, rows), this.text, Math.random)
    this.colors = this.cells.map((c) => this.palette(c.lum))
    this.scramble = this.cells.map(() => '')
    this.layout()
  }

  /** Begins drawing. With reduced motion it draws the finished portrait once and stops. */
  start(): void {
    if (this.running) return
    this.running = true
    this.canvas.dataset.state = 'compiling'

    if (!motionAllowed()) {
      // One draw, once the mono face is in; no listeners, no observers, no frame loop.
      this.progress = 1
      void document.fonts.ready.then(() => {
        this.layout()
        this.draw()
        this.finish()
      })
      return
    }

    this.canvas.addEventListener('pointermove', this.onMove)
    this.canvas.addEventListener('pointerleave', this.onLeave)
    this.io = new IntersectionObserver((entries) => {
      this.visible = entries.some((e) => e.isIntersecting)
      if (this.visible) this.kick()
    })
    this.io.observe(this.canvas)
    this.ro = new ResizeObserver(() => {
      this.layout()
      this.kick()
    })
    this.ro.observe(this.canvas)
    // The mono face may replace the fallback after the first frames: draw once more when it does.
    void document.fonts.ready.then(() => {
      if (this.running) this.kick()
    })
    this.kick()
  }

  stop(): void {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.canvas.removeEventListener('pointermove', this.onMove)
    this.canvas.removeEventListener('pointerleave', this.onLeave)
    this.io?.disconnect()
    this.ro?.disconnect()
    this.io = undefined
    this.ro = undefined
  }

  private readonly onMove = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect()
    if (!r.width) return
    this.mouseX = ((e.clientX - r.left) / r.width) * this.canvas.width
    this.mouseY = ((e.clientY - r.top) / r.height) * this.canvas.height
    this.lastMove = performance.now()
    this.kick()
  }

  private readonly onLeave = () => {
    this.mouseX = FAR
    this.mouseY = FAR
    this.kick()
  }

  /** Schedules a frame unless one is already waiting or the canvas is off screen. */
  private kick(): void {
    if (!this.running || !this.visible || this.raf) return
    this.raf = requestAnimationFrame(this.tick)
  }

  private readonly tick = () => {
    this.raf = 0
    if (!this.running || !this.visible) return
    this.draw()
    const still = performance.now() - this.lastMove > REST_MS
    const calm = this.progress >= 1 && (this.mouseX < NEAR || still)
    if (calm) this.finish()
    else this.raf = requestAnimationFrame(this.tick)
  }

  private finish(): void {
    this.settled = true
    this.canvas.dataset.state = 'done'
  }

  private layout(): void {
    if (!this.rows) return
    const r = this.canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.canvas.width = Math.round(r.width * this.dpr)
    this.canvas.height = Math.round(r.height * this.dpr)
    this.family = getComputedStyle(this.canvas).fontFamily || 'monospace'
    const W = this.canvas.width
    const H = this.canvas.height
    this.ch = Math.min(H / this.rows, W / this.cols / this.aspect)
    this.cw = this.ch * this.aspect
    this.offX = (W - this.cw * this.cols) / 2
    this.offY = (H - this.ch * this.rows) / 2
  }

  private draw(): void {
    if (!this.ch) this.layout()
    if (!this.ch) return
    const { ctx, cw, ch, dpr } = this
    const W = this.canvas.width
    const H = this.canvas.height
    const p = this.progress
    this.frame++

    ctx.clearRect(0, 0, W, H)
    ctx.font = `${ch * 0.92}px ${this.family}`
    ctx.textBaseline = 'top'
    const rad = 90 * dpr
    const push = 26 * dpr

    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i]
      if (!c) continue
      const t = clamp(0, 1, (p - c.delay) / 0.45)
      const e = 1 - (1 - t) ** 3
      const tx = this.offX + c.x * cw
      const ty = this.offY + c.y * ch
      const sx = (c.ox - 0.5) * W * 1.4 + W / 2
      const sy = (c.oy - 0.5) * H * 1.4 + H / 2
      let x = sx + (tx - sx) * e
      let y = sy + (ty - sy) * e
      let glyph = c.ch

      if (t < 1) {
        if ((this.frame + Math.floor(c.jit * 10)) % 4 === 0) this.scramble[i] = randomGlyph()
        glyph = this.scramble[i] || glyph
      }

      const dx = x - this.mouseX
      const dy = y - this.mouseY
      const dist = Math.hypot(dx, dy)
      if (dist < rad) {
        const f = 1 - dist / rad
        x += (dx / (dist || 1)) * f * push
        y += (dy / (dist || 1)) * f * push
        if (Math.random() < 0.3) glyph = randomGlyph()
      }

      ctx.globalAlpha = 0.18 + 0.82 * e
      ctx.fillStyle = this.colors[i] ?? '#e5eafa'
      ctx.fillText(glyph, x, y)
    }
    ctx.globalAlpha = 1
  }
}
