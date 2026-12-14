import { expect, type Page, test } from '@playwright/test'

const countContexts = `
  window.__contexts = 0
  const Real = window.AudioContext
  if (Real) {
    window.AudioContext = class extends Real {
      constructor(...args) {
        super(...args)
        window.__contexts++
      }
    }
  }
`

const contexts = (page: Page) =>
  page.evaluate(() => (window as unknown as { __contexts: number }).__contexts)

test.describe('sound toggle', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(countContexts)
  })

  test('no audio before the visitor asks', async ({ page }) => {
    await page.goto('/')
    for (const name of ['rabbyte, home', 'Work', 'How I work', 'Book a call']) {
      await page.locator('header').getByRole('link', { name, exact: true }).hover()
    }
    expect(await contexts(page)).toBe(0)
  })

  test('toggle turns sound on and remembers it', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByRole('button', { name: 'Sound effects' })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(await contexts(page)).toBe(1)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Sound effects' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('toggle turns sound off', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByRole('button', { name: 'Sound effects' })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Sound effects' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  test('no console errors without AudioContext', async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>
      w.AudioContext = undefined
      w.webkitAudioContext = undefined
    })
    await page.goto('/')
    const toggle = page.getByRole('button', { name: 'Sound effects' })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(errors).toEqual([])
    await context.close()
  })
})
