import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 375, height: 812 } })

const menuButton = (page: import('@playwright/test').Page) => page.locator('[data-menu-button]')

test.describe('mobile menu', () => {
  test('menu button shows on phones only', async ({ page }) => {
    await page.goto('/')
    await expect(menuButton(page)).toBeVisible()
    await expect(menuButton(page)).toHaveAccessibleName('Menu')
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(menuButton(page)).toBeHidden()
  })

  test('closed header is exactly the nav height', async ({ page }) => {
    await page.goto('/')
    const { header, navH } = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement)
      const rem = Number.parseFloat(root.fontSize)
      return {
        header: document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0,
        navH: Number.parseFloat(root.getPropertyValue('--nav-h')) * rem,
      }
    })
    expect(Math.abs(header - navH)).toBeLessThanOrEqual(1)
  })

  test('Escape closes the menu when focus has dropped to the body', async ({ page }) => {
    await page.goto('/')
    const button = menuButton(page)
    await button.click()
    await page.evaluate(() => (document.activeElement as HTMLElement).blur())
    await page.keyboard.press('Escape')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden')
  })

  test('opens, traps focus and closes on Escape', async ({ page }) => {
    await page.goto('/')
    const button = menuButton(page)
    await expect(page.getByRole('link', { name: 'Work', exact: true })).toBeHidden()
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator(':focus')).toHaveAccessibleName('Work')
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab')
      const inside = await page.evaluate(() => {
        return Boolean(document.activeElement?.closest('#site-nav'))
      })
      expect(inside).toBe(true)
    }
    await page.keyboard.press('Shift+Tab')
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#site-nav')))).toBe(
      true,
    )
    await page.keyboard.press('Escape')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toBeFocused()
    await expect(page.getByRole('link', { name: 'Work', exact: true })).toBeHidden()
  })

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`link click closes the menu and lands below the nav (${reducedMotion})`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        reducedMotion,
        viewport: { width: 375, height: 812 },
      })
      const page = await context.newPage()
      await page.goto('/')
      const button = menuButton(page)
      await button.click()
      await page.getByRole('link', { name: 'How I work' }).click()
      await expect(button).toHaveAttribute('aria-expanded', 'false')
      // Once everything has settled the section sits 16px under the closed 72px nav.
      await expect
        .poll(
          async () =>
            page.evaluate(() => {
              const nav = document.querySelector('#site-nav')?.getBoundingClientRect().bottom ?? 0
              const top = document.querySelector('#how')?.getBoundingClientRect().top ?? 0
              return Math.abs(top - nav - 16) <= 4
            }),
          { timeout: 8000 },
        )
        .toBe(true)
      await context.close()
    })
  }

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`open menu has real height and pushes the page down (${reducedMotion})`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        reducedMotion,
        viewport: { width: 375, height: 812 },
      })
      const page = await context.newPage()
      await page.goto('/')
      const top = () => page.locator('main').evaluate((el) => el.getBoundingClientRect().top)
      const closedTop = await top()
      await page.locator('[data-menu-button]').click()
      const panel = page.locator('[data-menu-panel]')
      await expect
        .poll(async () => (await panel.boundingBox())?.height ?? 0, { timeout: 5000 })
        .toBeGreaterThan(0)
      await expect.poll(top, { timeout: 5000 }).toBeGreaterThan(closedTop)
      await page.waitForTimeout(600)
      const panelHeight = (await panel.boundingBox())?.height ?? 0
      expect(panelHeight).toBeGreaterThan(0)
      expect((await top()) - closedTop).toBeGreaterThanOrEqual(panelHeight - 1)
      const barBottom = await page
        .locator('.logo')
        .evaluate((el) => el.getBoundingClientRect().bottom)
      for (const name of ['Work', 'How I work']) {
        const link = page.getByRole('link', { name, exact: true })
        await expect(link).toBeVisible()
        await expect(link).toBeInViewport({ ratio: 1 })
        const box = await link.boundingBox()
        expect(box?.height ?? 0).toBeGreaterThan(0)
        expect(box?.y ?? 0).toBeGreaterThanOrEqual(barBottom - 1)
      }
      await page.locator('[data-menu-button]').click()
      await expect.poll(top, { timeout: 5000 }).toBeCloseTo(closedTop, 0)
      await context.close()
    })
  }

  test('closes on a click outside', async ({ page }) => {
    await page.goto('/')
    const button = menuButton(page)
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await page.mouse.click(200, 700)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  test('menu resets when the viewport grows', async ({ page }) => {
    await page.goto('/')
    const button = menuButton(page)
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden')
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden')
    await expect(page.getByRole('link', { name: 'Work', exact: true })).toBeVisible()
  })

  test('menu has no axe violations when open', async ({ page }) => {
    await page.goto('/')
    await menuButton(page).click()
    await expect(page.getByRole('link', { name: 'How I work' })).toBeVisible()
    await page.waitForTimeout(500)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })

  test('links reachable without JavaScript at 375', async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 812 },
    })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Work', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'How I work' })).toBeVisible()
    await expect(page.locator('[data-menu-button]')).toBeHidden()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    await context.close()
  })
})
