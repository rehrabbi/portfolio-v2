import { describe, expect, it } from 'vitest'
import { contrast, pairings, palette } from '../src/theme/tokens'

describe('contrast', () => {
  it('matches the WCAG extremes', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(contrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
  })

  it('is symmetric', () => {
    expect(contrast(palette.text, palette.onyx)).toBeCloseTo(
      contrast(palette.onyx, palette.text),
      10,
    )
  })
})

describe('palette', () => {
  it('keeps the exact hex values from the design', () => {
    expect(palette).toEqual({
      onyx: '#0f110c',
      band: '#141b25',
      surface: '#1c2533',
      text: '#e5eafa',
      textSoft: '#9aa6bd',
      yellow: '#ffbc42',
      red: '#bb342f',
      blue: '#3e78b2',
    })
  })

  it('declares every pairing the design uses', () => {
    expect(pairings).toHaveLength(9)
  })

  it.each(pairings)('$fg on $bg passes $min:1', ({ fg, bg, min }) => {
    const fgHex = fg === 'white' ? '#ffffff' : palette[fg]
    expect(contrast(fgHex, palette[bg])).toBeGreaterThanOrEqual(min)
  })
})
