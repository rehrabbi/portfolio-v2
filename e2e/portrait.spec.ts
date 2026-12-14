import { expect, type Page, test } from '@playwright/test'

const canvas = (page: Page) => page.locator('canvas[data-portrait-canvas]')
const done = (page: Page) => page.locator('canvas[data-portrait-canvas][data-state="done"]')

const pixels = (page: Page) =>
  canvas(page).evaluate((el) => (el as HTMLCanvasElement).toDataURL('image/png'))

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.describe('code portrait', () => {
  test('portrait is decorative', async ({ page }) => {
    await page.goto('/')
    await expect(canvas(page)).toHaveAttribute('aria-hidden', 'true')
    const shots = page.locator('[data-portrait] img')
    expect(await shots.count()).toBe(3)
    for (const alt of await shots.evaluateAll((els) => els.map((el) => el.getAttribute('alt')))) {
      expect(alt).toBe('')
    }
  })

  test('portrait finishes compiling', async ({ page }) => {
    await page.goto('/')
    await expect(done(page)).toHaveCount(1, { timeout: 6000 })
  })

  test('portrait is finished at once with reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(done(page)).toHaveCount(1, { timeout: 1000 })
    await context.close()
  })

  test('reduced motion draws once: nothing reacts to the cursor and no scan runs', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 800 },
    })
    const page = await context.newPage()
    await page.goto('/')
    await expect(done(page)).toHaveCount(1, { timeout: 1000 })
    const before = await pixels(page)
    const box = await canvas(page).boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.move(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + (box?.height ?? 0) / 2,
    )
    await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2 + 20, (box?.y ?? 0) + 200, {
      steps: 6,
    })
    await page.waitForTimeout(300)
    expect(await pixels(page)).toBe(before)
    const scan = await page
      .locator('[data-portrait-scan]')
      .evaluate((el) => getComputedStyle(el).animationName)
    expect(scan).toBe('none')
    await context.close()
  })

  test('once done the cursor disturbs the characters and a thin scan sweeps', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(done(page)).toHaveCount(1, { timeout: 6000 })
    const before = await pixels(page)
    const box = await canvas(page).boundingBox()
    expect(box).not.toBeNull()
    const cx = (box?.x ?? 0) + (box?.width ?? 0) / 2
    const cy = (box?.y ?? 0) + (box?.height ?? 0) / 2
    await page.mouse.move(cx - 60, cy)
    await page.mouse.move(cx, cy, { steps: 8 })
    await page.waitForTimeout(200)
    expect(await pixels(page)).not.toBe(before)
    const scan = await page.locator('[data-portrait-scan]').evaluate((el) => ({
      name: getComputedStyle(el).animationName,
      h: el.getBoundingClientRect().height,
    }))
    expect(scan.name).not.toBe('none')
    expect(scan.h).toBe(2)
  })

  for (const width of [375, 1280]) {
    test(`no horizontal scroll with the portrait bleeding off at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(done(page)).toHaveCount(1, { timeout: 6000 })
      expect(await overflow(page)).toBeLessThanOrEqual(0)
    })
  }

  for (const width of [768, 1024, 1280, 1440, 1920]) {
    test(`at ${width} the circle holds the canvas and bleeds off the right edge`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(done(page)).toHaveCount(1, { timeout: 6000 })
      const c = await canvas(page).boundingBox()
      const d = await page.locator('[data-portrait-disc]').boundingBox()
      expect(c?.width).toBeGreaterThan(0)
      expect(c?.height).toBeGreaterThan(0)
      expect(c?.x).toBeLessThan(width)
      expect((c?.x ?? 0) + (c?.width ?? 0)).toBeGreaterThan(0)
      expect(c?.y).toBeLessThan(800)
      expect((c?.y ?? 0) + (c?.height ?? 0)).toBeGreaterThan(0)
      expect((d?.x ?? 0) + (d?.width ?? 0)).toBeGreaterThan(width)
      expect(d?.width).toBeGreaterThan(400)
      expect(await overflow(page)).toBeLessThanOrEqual(0)
      // the three shots are on show at this size, starting inside the viewport
      const shots = await page.locator('[data-portrait] img').all()
      expect(shots).toHaveLength(3)
      for (const shot of shots) {
        const b = await shot.boundingBox()
        expect(b?.width).toBeGreaterThan(0)
        expect(b?.x).toBeGreaterThanOrEqual(0)
        expect(b?.x).toBeLessThan(width - 96)
      }
    })
  }

  for (const width of [800, 900, 1024, 1280, 1440]) {
    test(`at ${width} no shot touches the hero copy`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(done(page)).toHaveCount(1, { timeout: 6000 })
      await page.waitForTimeout(1500)
      const hits = await page.evaluate(() => {
        const rect = (el: Element) => el.getBoundingClientRect()
        const hero = document.querySelector('[data-hero]')
        if (!hero) return ['no hero']
        const texts = [...hero.querySelectorAll('h1, .offer, .support, .actions a')]
        const shots = [...document.querySelectorAll('[data-portrait] img')]
        const bad: string[] = shots.length === 3 ? [] : ['expected 3 shots']
        for (const shot of shots) {
          const s = rect(shot)
          if (s.width === 0) bad.push('shot is hidden')
          for (const t of texts) {
            const r = rect(t)
            if (s.left < r.right && s.right > r.left && s.top < r.bottom && s.bottom > r.top) {
              bad.push(`${t.tagName}.${t.className} meets a shot`)
            }
          }
        }
        return bad
      })
      expect(hits).toEqual([])
    })
  }

  test('at 375 the circle sits behind the name and the name stays readable', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    await expect(done(page)).toHaveCount(1, { timeout: 6000 })
    await page.waitForTimeout(1500)
    const h1 = await page.getByRole('heading', { level: 1 }).boundingBox()
    const d = await page.locator('[data-portrait-disc]').boundingBox()
    expect(h1).not.toBeNull()
    expect(d?.width).toBeGreaterThan(0)
    // the circle overlaps the name's box ...
    const overlaps =
      (d?.x ?? 0) < (h1?.x ?? 0) + (h1?.width ?? 0) &&
      (d?.x ?? 0) + (d?.width ?? 0) > (h1?.x ?? 0) &&
      (d?.y ?? 0) < (h1?.y ?? 0) + (h1?.height ?? 0) &&
      (d?.y ?? 0) + (d?.height ?? 0) > (h1?.y ?? 0)
    expect(overlaps).toBe(true)
    // ... but nothing above the name is in the way, at points across its whole box
    const covered = await page.evaluate(() => {
      const h = document.querySelector('h1')
      if (!h) return ['no h1']
      const r = h.getBoundingClientRect()
      const bad: string[] = []
      for (const fx of [0.1, 0.5, 0.9]) {
        for (const fy of [0.15, 0.5, 0.85]) {
          const el = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy)
          if (!el || !h.contains(el)) bad.push(`${fx},${fy}:${el?.tagName}.${el?.className}`)
        }
      }
      return bad
    })
    expect(covered).toEqual([])
    const disc = await page
      .locator('[data-portrait-disc]')
      .evaluate((el) => Number(getComputedStyle(el).opacity))
    expect(disc).toBeLessThan(0.6)
    // the shots are hidden on phones
    for (const shot of await page.locator('[data-portrait] img').all()) {
      await expect(shot).toBeHidden()
    }
    expect(await overflow(page)).toBeLessThanOrEqual(0)
  })
})
