import { expect, test } from '@playwright/test'

test.describe('nav', () => {
  test('tab order', async ({ page }) => {
    await page.goto('/')
    const names = ['Skip to content', 'rabbyte, home', 'Work', 'How I work', 'Book a call']
    for (const name of names) {
      await page.keyboard.press('Tab')
      await expect(page.locator(':focus')).toHaveAccessibleName(name)
    }
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toHaveAccessibleName('Sound effects')
  })

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`anchor targets clear the sticky nav (${reducedMotion})`, async ({ browser }) => {
      const context = await browser.newContext({ reducedMotion })
      const page = await context.newPage()
      await page.goto('/')
      await page.getByRole('link', { name: 'Work', exact: true }).click()
      const heading = page.locator('#work h2')
      await expect
        .poll(
          async () => {
            const navBottom = await page.locator('#site-nav').evaluate((el) => {
              return el.getBoundingClientRect().bottom
            })
            const top = await heading.evaluate((el) => el.getBoundingClientRect().top)
            return top >= navBottom - 0.5
          },
          { timeout: 5000 },
        )
        .toBe(true)
      // Settled and exactly one nav height plus 16px from the top: not hidden, not double offset.
      const gap = () =>
        page.evaluate(() => {
          const nav = document.querySelector('#site-nav')?.getBoundingClientRect().bottom ?? 0
          return (document.querySelector('#work')?.getBoundingClientRect().top ?? 0) - nav
        })
      await expect.poll(async () => Math.abs((await gap()) - 16) <= 4, { timeout: 8000 }).toBe(true)
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
      await context.close()
    })
  }

  test('Book a call points at contact until launch', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('header').getByRole('link', { name: 'Book a call' })).toHaveAttribute(
      'href',
      '#contact',
    )
  })

  test('links go to the home page from other pages', async ({ page }) => {
    await page.goto('/nope')
    await expect(page.getByRole('link', { name: 'Work', exact: true })).toHaveAttribute(
      'href',
      '/#work',
    )
    await expect(page.locator('header').getByRole('link', { name: 'Book a call' })).toHaveAttribute(
      'href',
      '/#contact',
    )
  })

  test('nav readable without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Work', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'How I work' })).toBeVisible()
    await expect(page.locator('header').getByRole('link', { name: 'Book a call' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sound effects' })).toBeHidden()
    await context.close()
  })

  test('nav fits at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    await expect(page.locator('header').getByRole('link', { name: 'Book a call' })).toBeVisible()
  })
})
