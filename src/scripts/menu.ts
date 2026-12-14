import { getMotion } from './motion'
import { getSound } from './sound'

const WIDE = '(min-width: 768px)'
const FOCUSABLE = 'a[href], button:not([disabled])'

/** Wires the push-down menu below 768 px: toggle, focus trap, scroll lock and every way out. */
export function initMenu(nav: HTMLElement): void {
  const button = nav.querySelector<HTMLButtonElement>('[data-menu-button]')
  const panel = nav.querySelector<HTMLElement>('[data-menu-panel]')
  if (!button || !panel) return

  const wide = window.matchMedia(WIDE)
  let open = false
  let settle = 0

  const visibleFocusables = () =>
    Array.from(nav.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden',
    )

  const set = (next: boolean, returnFocus = false, instant = false) => {
    if (next === open) return
    open = next
    // A CSS transition only moves with the frame clock. If frames are throttled (a hidden
    // or background tab) it would sit at its first frame, so a timer snaps it to the end.
    window.clearTimeout(settle)
    panel.classList.remove('settled')
    button.setAttribute('aria-expanded', String(open))
    // A link click closes with no transition, so the layout is final before Lenis measures the
    // anchor target in the same click.
    if (instant) panel.classList.add('settled')
    panel.classList.toggle('is-open', open)
    if (!instant) settle = window.setTimeout(() => panel.classList.add('settled'), 450)
    document.body.style.overflow = open ? 'hidden' : ''
    const { lenis } = getMotion()
    if (open) {
      lenis?.stop()
      document.addEventListener('keydown', onKeydown)
    } else {
      lenis?.start()
      document.removeEventListener('keydown', onKeydown)
    }
    if (open) {
      getSound().play('pop')
      panel.querySelector<HTMLElement>('a')?.focus()
    } else if (returnFocus) {
      button.focus()
    }
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      set(false, true)
      return
    }
    if (event.key !== 'Tab') return
    const items = visibleFocusables()
    const first = items[0]
    const last = items[items.length - 1]
    if (!first || !last) return
    const active = document.activeElement
    const inside = active instanceof Node && nav.contains(active)
    if (event.shiftKey && (!inside || active === first)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (!inside || active === last)) {
      event.preventDefault()
      first.focus()
    }
  }

  button.addEventListener('click', () => set(!open))

  panel.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) set(false, false, true)
  })

  document.addEventListener('pointerdown', (event) => {
    if (open && event.target instanceof Node && !nav.contains(event.target)) set(false)
  })

  wide.addEventListener('change', () => {
    if (wide.matches) set(false)
  })
}
