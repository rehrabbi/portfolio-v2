import { expect, type Page, test } from '@playwright/test'

const ready = (page: Page) => page.locator('main[data-wire-ready]')

const dashOffset = (page: Page) =>
  page.locator('path[data-wire-path]').evaluate((el) => {
    return Number.parseFloat(getComputedStyle(el).strokeDashoffset)
  })

interface Sample {
  x: number
  y: number
}

/** Points along the wire, in page coordinates (the wire is laid out at scroll 0 or anywhere). */
const samplePath = (page: Page, step = 3) =>
  page.evaluate((stepPx): Sample[] => {
    const path = document.querySelector<SVGPathElement>('path[data-wire-path]')
    if (!path) return []
    const svg = path.ownerSVGElement
    if (!svg) return []
    const box = svg.getBoundingClientRect()
    const out: Sample[] = []
    const total = path.getTotalLength()
    for (let len = 0; len <= total; len += stepPx) {
      const p = path.getPointAtLength(len)
      out.push({ x: p.x + box.left + scrollX, y: p.y + box.top + scrollY })
    }
    const last = path.getPointAtLength(total)
    out.push({ x: last.x + box.left + scrollX, y: last.y + box.top + scrollY })
    return out
  }, step)

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

const boxes = (page: Page, selector: string) =>
  page.evaluate((sel): Box[] => {
    return [...document.querySelectorAll(sel)].map((el) => {
      const r = el.getBoundingClientRect()
      return {
        left: r.left + scrollX,
        right: r.right + scrollX,
        top: r.top + scrollY,
        bottom: r.bottom + scrollY,
      }
    })
  }, selector)

const inside = (s: Sample, b: Box, margin: number) =>
  s.x > b.left - margin && s.x < b.right + margin && s.y > b.top - margin && s.y < b.bottom + margin

test.describe('yellow wire', () => {
  test('wire is decoration', async ({ page }) => {
    await page.goto('/')
    await expect(ready(page)).toHaveCount(1)
    const svg = page.locator('svg[data-wire]')
    await expect(svg).toHaveCount(1)
    await expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(await svg.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none')
    const stroke = await page
      .locator('path[data-wire-path]')
      .evaluate((el) => [getComputedStyle(el).stroke, getComputedStyle(el).strokeWidth])
    expect(stroke).toEqual(['rgb(255, 188, 66)', '2px'])
  })

  test('wire draws as you scroll', async ({ page }) => {
    await page.goto('/')
    await expect(ready(page)).toHaveCount(1)
    expect(await dashOffset(page)).toBeGreaterThan(50)

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(() => dashOffset(page), { timeout: 5000 }).toBeLessThanOrEqual(2)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(() => dashOffset(page), { timeout: 5000 }).toBeGreaterThan(50)
  })

  test('nodes fill as the wire reaches them and empty again on the way back', async ({ page }) => {
    await page.goto('/')
    await expect(ready(page)).toHaveCount(1)
    const rings = page.locator('[data-wire-ring]')
    expect(await rings.count()).toBe(3)
    await expect(page.locator('[data-wire-ring][data-reached]')).toHaveCount(0)

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.locator('[data-wire-ring][data-reached]')).toHaveCount(3, { timeout: 5000 })

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(page.locator('[data-wire-ring][data-reached]')).toHaveCount(0, { timeout: 5000 })
  })

  test('wire is fully drawn with reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(ready(page)).toHaveCount(1)
    expect(await dashOffset(page)).toBe(0)
    await expect(page.locator('[data-wire-ring][data-reached]')).toHaveCount(3)
    await context.close()
  })

  for (const [width, height] of [
    [1280, 800],
    [1024, 768],
    [900, 800],
    [768, 1024],
    [375, 812],
  ] as const) {
    test(`wire never sits on text at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await expect(ready(page)).toHaveCount(1)

      const samples = await samplePath(page)
      expect(samples.length).toBeGreaterThan(100)

      const text = await boxes(
        page,
        'main h1, main h2, main p:not(:has([data-wire-end])), main a:not([data-wire-end]), main button',
      )
      expect(text.length).toBeGreaterThan(6)
      const shots = await boxes(page, '[data-shot]')
      if (width >= 768) expect(shots.length).toBe(3)
      const end = await boxes(page, '[data-wire-end]')
      expect(end.length).toBe(1)
      const rings = await boxes(page, '[data-wire-ring]')
      expect(rings.length).toBe(3)

      const hits: string[] = []
      for (const s of samples) {
        const at = `${Math.round(s.x)},${Math.round(s.y)}`
        if (text.some((b) => inside(s, b, 4))) hits.push(`${at} on text`)
        if (shots.some((b) => inside(s, b, 14))) hits.push(`${at} on a shot`)
        // the end button may be touched at its left edge, never entered
        if (end.some((b) => inside(s, b, -1))) hits.push(`${at} in the button`)
      }
      expect(hits).toEqual([])
      for (const ring of rings) {
        const corners = [
          { x: ring.left, y: ring.top },
          { x: ring.right, y: ring.bottom },
        ]
        for (const c of corners) {
          for (const b of text) expect(inside(c, b, 0), 'ring on text').toBe(false)
        }
        expect(ring.left).toBeGreaterThanOrEqual(0)
        expect(ring.right).toBeLessThan(await page.evaluate(() => document.body.clientWidth))
      }
    })
  }

  for (const [width, height] of [
    [1280, 800],
    [1024, 768],
    [900, 800],
    [768, 1024],
  ] as const) {
    test(`wire starts on the portrait circle and stops at the button edge at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await expect(ready(page)).toHaveCount(1)
      const samples = await samplePath(page)
      const first = samples[0]
      const last = samples[samples.length - 1]
      if (!first || !last) throw new Error('no samples')

      const disc = (await boxes(page, '[data-wire-start] [data-portrait-disc]'))[0]
      const end = (await boxes(page, '[data-wire-end]'))[0]
      if (!disc || !end) throw new Error('missing disc or end')
      const r = (disc.right - disc.left) / 2
      const cx = disc.left + r
      const cy = disc.top + r
      expect(Math.hypot(first.x - cx, first.y - cy)).toBeLessThan(r - 8)
      expect(first.x).toBeLessThan(width)
      expect(first.y).toBeLessThan(height)
      expect(first.y).toBeGreaterThan(cy)

      expect(Math.abs(last.x - end.left)).toBeLessThanOrEqual(1)
      expect(Math.abs(last.y - (end.top + end.bottom) / 2)).toBeLessThanOrEqual(1.5)
    })
  }

  test('nodes tick once each on the way down, never on resize, and again on a second pass', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __cues: Record<string, number> }
      w.__cues = {}
      const Real = window.AudioContext
      if (!Real) return
      const make = Real.prototype.createOscillator
      Real.prototype.createOscillator = function (this: AudioContext) {
        const osc = make.call(this)
        const start = osc.start.bind(osc)
        osc.start = (when?: number) => {
          w.__cues[osc.type] = (w.__cues[osc.type] ?? 0) + 1
          start(when)
        }
        return osc
      }
    })
    // tick is the square wave, pop (the toggle's own cue) is the triangle
    const ticks = () =>
      page.evaluate(
        () => (window as unknown as { __cues: Record<string, number> }).__cues.square ?? 0,
      )
    const down = async () => {
      const bottom = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      )
      for (let y = 0; y <= bottom; y += 150) {
        await page.evaluate((to) => window.scrollTo(0, to), y)
        await page.waitForTimeout(120)
      }
      await page.evaluate((to) => window.scrollTo(0, to), bottom)
      await page.waitForTimeout(300)
    }

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(ready(page)).toHaveCount(1)
    await page.getByRole('button', { name: 'Sound effects' }).click()
    await expect(page.getByRole('button', { name: 'Sound effects' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.mouse.move(640, 400)
    await page.waitForTimeout(500)
    const baseline = await ticks()

    await down()
    const firstPass = (await ticks()) - baseline
    expect(firstPass, 'one tick per node on the way down').toBeGreaterThanOrEqual(3)
    expect(firstPass, 'no burst').toBeLessThanOrEqual(4)
    await expect(page.locator('[data-wire-ring][data-reached]')).toHaveCount(3)

    const afterDown = await ticks()
    await page.setViewportSize({ width: 900, height: 800 })
    await page.waitForTimeout(600)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.waitForTimeout(600)
    expect(await ticks(), 'a resize makes no sound').toBe(afterDown)
    await expect(page.locator('[data-wire-ring][data-reached]')).toHaveCount(3)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(page.locator('[data-wire-ring][data-reached]')).toHaveCount(0, { timeout: 5000 })
    expect(await ticks(), 'going back up makes no sound').toBe(afterDown)
    await down()
    const secondPass = (await ticks()) - afterDown
    expect(secondPass, 'ticks again on the second pass').toBeGreaterThanOrEqual(3)
    expect(secondPass, 'no burst').toBeLessThanOrEqual(4)
  })

  test('wire follows nodes after a resize', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(ready(page)).toHaveCount(1)
    await page.setViewportSize({ width: 900, height: 800 })

    // gutter is 4vw here (36px), so the rail sits at 18px
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const ring = document.querySelector('[data-wire-ring]')
            return ring ? Math.round(ring.getBoundingClientRect().left + 4) : -1
          }),
        { timeout: 5000 },
      )
      .toBe(18)

    const samples = await samplePath(page, 1)
    const rings = await page.evaluate(() =>
      [...document.querySelectorAll('[data-wire-ring]')].map((el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }
      }),
    )
    const heads = await page.evaluate(() =>
      [...document.querySelectorAll('section[data-wire-node] h2')].map((el) => {
        const r = el.getBoundingClientRect()
        return r.top + r.height / 2 + scrollY
      }),
    )
    expect(rings.length).toBe(3)
    expect(heads.length).toBe(3)
    rings.forEach((ring, i) => {
      const nearest = Math.min(...samples.map((s) => Math.hypot(s.x - ring.x, s.y - ring.y)))
      expect(nearest, `ring ${i} off the path`).toBeLessThanOrEqual(2)
      expect(
        Math.abs(ring.y - (heads[i] ?? -1)),
        `ring ${i} beside its heading`,
      ).toBeLessThanOrEqual(3)
    })
  })

  test('fallback line without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    const line = await page.locator('main').evaluate((el) => {
      const s = getComputedStyle(el, '::before')
      return { bg: s.backgroundColor, width: s.width, display: s.display }
    })
    expect(line.display).not.toBe('none')
    expect(line.bg).toBe('rgb(255, 188, 66)')
    expect(line.width).toBe('2px')
    await expect(page.locator('svg[data-wire]')).toHaveAttribute('aria-hidden', 'true')
    await context.close()
  })

  test('no fallback line flashes while a JS page loads', async ({ page }) => {
    // The wire script never arrives, so the wire stays unbuilt: the no-JS line must not show.
    await page.route('**/Wire.astro*.js', (route) => route.abort())
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const sample = await page.locator('main').evaluate((el) => {
      const s = getComputedStyle(el, '::before')
      return {
        ready: el.hasAttribute('data-wire-ready'),
        js: document.documentElement.classList.contains('js'),
        visible:
          s.content !== 'none' && s.display !== 'none' && s.backgroundColor !== 'rgba(0, 0, 0, 0)',
      }
    })
    expect(sample.js).toBe(true)
    expect(sample.ready).toBe(false)
    expect(sample.visible).toBe(false)
  })

  test('the fallback line goes away once the wire is built', async ({ page }) => {
    await page.goto('/')
    await expect(ready(page)).toHaveCount(1)
    const display = await page.locator('main').evaluate((el) => {
      const s = getComputedStyle(el, '::before')
      return { bg: s.backgroundColor, width: s.width }
    })
    expect(display.bg).not.toBe('rgb(255, 188, 66)')
    expect(display.width).not.toBe('2px')
  })
})
