import { expect, test } from '@playwright/test'

test.describe('motion setup', () => {
  test('smooth scroll runs by default', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/\bjs\b/)
    await expect(page.locator('html')).toHaveClass(/\blenis\b/)
  })

  test('reduced motion turns smooth scroll off', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/\bjs\b/)
    await expect(page.locator('html')).not.toHaveClass(/\blenis\b/)
    await context.close()
  })

  test('no JavaScript leaves no js class', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('html')).not.toHaveClass(/\bjs\b/)
    await context.close()
  })
})
