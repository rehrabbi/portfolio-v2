import { expect, type Page, test } from '@playwright/test'

const OFFER =
  'I turn spreadsheets, group chats and paper logbooks into systems that run themselves.'

const IDENTITY = /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/

/** One-shot computed-style sample (no retrying matcher). `total` is how many revealable
 * elements matched (so an empty match cannot pass); `pending` lists those not fully shown. */
const notShown = (page: Page) =>
  page.evaluate((identity) => {
    const re = new RegExp(identity)
    const all = [...document.querySelectorAll('[data-reveal], [data-line-inner]')]
    const pending = all
      .map((el) => {
        const cs = getComputedStyle(el)
        return { el: el.className, opacity: cs.opacity, transform: cs.transform }
      })
      .filter((x) => x.opacity !== '1' || !re.test(x.transform))
    return { total: all.length, pending }
  }, IDENTITY.source)

test.describe('hero', () => {
  test('hero says who and what', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Jireh Rabbi' })).toBeVisible()
    const offer = page.getByText(OFFER, { exact: true })
    await expect(offer).toBeVisible()
    const top = await offer.evaluate((el) => el.getBoundingClientRect().top)
    expect(top).toBeLessThan(800)
  })

  test('one primary call to action in the hero', async ({ page }) => {
    await page.goto('/')
    const hero = page.locator('[data-hero]')
    await expect(hero.getByRole('link', { name: 'Book a call' })).toHaveCount(1)
    await expect(hero.getByRole('link', { name: 'Book a call' })).toHaveAttribute(
      'href',
      '#contact',
    )
    const work = hero.getByRole('link', { name: 'See my work' })
    await expect(work).toHaveCount(1)
    await expect(work).toHaveAttribute('href', '#work')
  })

  test('name is fully visible after the reveal', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(2000)
    const shown = await notShown(page)
    expect(shown.total).toBeGreaterThan(0)
    expect(shown.pending).toEqual([])
    const h1 = page.getByRole('heading', { level: 1 })
    const box = await h1.boundingBox()
    const vp = page.viewportSize()
    expect(box).not.toBeNull()
    expect(box?.width).toBeGreaterThan(0)
    expect(box?.height).toBeGreaterThan(0)
    expect(box?.y).toBeGreaterThanOrEqual(0)
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(vp?.height ?? 0)
  })

  test('everything visible at once with reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const shown = await notShown(page)
    expect(shown.total).toBeGreaterThan(0)
    expect(shown.pending).toEqual([])
    await context.close()
  })

  test('everything visible without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const shown = await notShown(page)
    expect(shown.total).toBeGreaterThan(0)
    expect(shown.pending).toEqual([])
    await context.close()
  })

  test('failsafe shows the hero if the scripts never run', async ({ page }) => {
    await page.route('**/_astro/**/*.js', (route) => route.abort())
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    // The hidden start states are really in force, so the failsafe has something to undo.
    const start = await notShown(page)
    expect(start.total).toBeGreaterThan(0)
    expect(start.pending.length).toBeGreaterThan(0)
    await expect.poll(async () => (await notShown(page)).pending, { timeout: 3500 }).toEqual([])
    // The hero script never ran: the visible result came from the CSS failsafe alone.
    await expect(page.locator('[data-hero]')).not.toHaveClass(/hero-live/)
  })

  test('a late script does not hide the hero again after the failsafe showed it', async ({
    page,
  }) => {
    // The hero script lands about 3.5s in, after the 2.5s CSS failsafe has shown everything.
    await page.route('**/Hero.astro*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3500))
      await route.continue().catch(() => {})
    })
    // 'commit' returns at once: a module script that is still loading holds back the load events.
    await page.goto('/', { waitUntil: 'commit' })
    const samples = await page.evaluate(async () => {
      const out: { t: number; live: boolean; hidden: number }[] = []
      while (performance.now() < 7500) {
        const hidden = Array.from(
          document.querySelectorAll('[data-hero] [data-reveal], [data-hero] [data-line-inner]'),
        ).filter((el) => {
          const s = getComputedStyle(el)
          return (
            Number(s.opacity) < 1 ||
            (s.transform !== 'none' && s.transform !== 'matrix(1, 0, 0, 1, 0, 0)')
          )
        }).length
        const live = document.querySelector('[data-hero]')?.classList.contains('hero-live') ?? false
        out.push({ t: performance.now(), live, hidden })
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      return out
    })
    // It started hidden, the failsafe showed it, and then the late script ran (hero-live).
    const shownAt = samples.findIndex(
      (x, i) => x.hidden === 0 && samples.slice(0, i).some((y) => y.hidden > 0),
    )
    expect(shownAt).toBeGreaterThan(0)
    const liveAt = samples.findIndex((x) => x.live)
    expect(liveAt).toBeGreaterThan(shownAt)
    // From the moment it was shown, through and after the script running, it never hides again.
    expect(samples.slice(shownAt).filter((x) => x.hidden > 0)).toEqual([])
  })

  for (const size of [
    { width: 1280, height: 800 },
    { width: 375, height: 812 },
  ]) {
    test(`layout after the reveal at ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.goto('/')
      await page.waitForTimeout(2500)
      for (const locator of [
        page.getByRole('heading', { level: 1 }),
        page.getByText(OFFER, { exact: true }),
        page.locator('[data-hero]').getByRole('link', { name: 'Book a call' }),
      ]) {
        const box = await locator.boundingBox()
        expect(box).not.toBeNull()
        expect(box?.width).toBeGreaterThan(0)
        expect(box?.height).toBeGreaterThan(0)
        expect(box?.x).toBeGreaterThanOrEqual(0)
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(size.width)
        expect(box?.y).toBeGreaterThanOrEqual(0)
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size.height)
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }

  test('portrait slot is marked for the wire', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('[data-hero] [data-wire-start]')).toHaveCount(1)
  })
})
