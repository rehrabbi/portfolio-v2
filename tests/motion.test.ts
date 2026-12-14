import { describe, expect, test } from 'vitest'
import { motionAllowed } from '../src/scripts/motion'

describe('motionAllowed', () => {
  test('allows motion when reduce does not match', () => {
    expect(motionAllowed(() => ({ matches: false }))).toBe(true)
  })

  test('blocks motion when reduce matches', () => {
    expect(motionAllowed((q) => ({ matches: q === '(prefers-reduced-motion: reduce)' }))).toBe(
      false,
    )
  })
})
