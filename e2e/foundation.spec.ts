import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('foundation', () => {
  test('has no axe violations', async ({ page }) => {
    await page.goto('/')
    // Axe reads colours, so let the hero reveal finish first (it clears its inline styles).
    await page.waitForFunction(() =>
      [...document.querySelectorAll('[data-reveal]')].every((el) => !el.getAttribute('style')),
    )
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('skip link is the first tab stop', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    const focused = page.locator(':focus')
    await expect(focused).toHaveText('Skip to content')
    await expect(focused).toBeVisible()
  })

  test('no horizontal scroll at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('readable with reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await context.close()
  })

  test('readable without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await context.close()
  })

  test('404 page renders', async ({ page }) => {
    const response = await page.goto('/nope')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: /nothing here/i })).toBeVisible()
  })

  test('canonical link only on real pages', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://rabbyte-dev2.vercel.app/',
    )
    await page.goto('/nope')
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  })
})
