/**
 * The Onyx · yellow lead palette (ADR 0003).
 * Keep in step with src/styles/tokens.css. The contrast test reads this file.
 */
export const palette = {
  onyx: '#0f110c',
  band: '#141b25',
  surface: '#1c2533',
  text: '#e5eafa',
  textSoft: '#9aa6bd',
  yellow: '#ffbc42',
  red: '#bb342f',
  blue: '#3e78b2',
} as const

export type PaletteName = keyof typeof palette

export interface Pairing {
  fg: PaletteName | 'white'
  bg: PaletteName
  /** 4.5 for body text, 3 for large display type only */
  min: 4.5 | 3
}

/** Every text and background combination the design uses. Add one here before using it. */
export const pairings: readonly Pairing[] = [
  { fg: 'text', bg: 'onyx', min: 4.5 },
  { fg: 'text', bg: 'band', min: 4.5 },
  { fg: 'text', bg: 'surface', min: 4.5 },
  { fg: 'textSoft', bg: 'onyx', min: 4.5 },
  { fg: 'onyx', bg: 'yellow', min: 4.5 },
  { fg: 'white', bg: 'red', min: 4.5 },
  { fg: 'white', bg: 'blue', min: 4.5 },
  { fg: 'onyx', bg: 'blue', min: 3 },
  { fg: 'yellow', bg: 'onyx', min: 3 },
]

function channel(value: number): number {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG 2.1 contrast ratio between two #rrggbb colours, from 1 to 21. */
export function contrast(fg: string, bg: string): number {
  const a = luminance(fg)
  const b = luminance(bg)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
