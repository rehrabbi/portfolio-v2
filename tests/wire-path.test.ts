import { describe, expect, test } from 'vitest'
import { buildWirePath } from '../src/scripts/wire/path'

describe('buildWirePath', () => {
  test('empty for fewer than two points', () => {
    expect(buildWirePath([{ x: 0, y: 0 }], 24)).toBe('')
    expect(buildWirePath([], 24)).toBe('')
  })

  test('straight line has no curves', () => {
    expect(
      buildWirePath(
        [
          { x: 10, y: 0 },
          { x: 10, y: 100 },
        ],
        24,
      ),
    ).toBe('M10 0L10 100')
  })

  test('corner becomes a quadratic curve', () => {
    expect(
      buildWirePath(
        [
          { x: 100, y: 0 },
          { x: 100, y: 100 },
          { x: 0, y: 100 },
        ],
        24,
      ),
    ).toBe('M100 0L100 76Q100 100 76 100L0 100')
  })

  test('radius shrinks on short segments', () => {
    expect(
      buildWirePath(
        [
          { x: 100, y: 0 },
          { x: 100, y: 20 },
          { x: 0, y: 20 },
        ],
        24,
      ),
    ).toBe('M100 0L100 10Q100 20 90 20L0 20')
  })

  test('several corners keep every curve', () => {
    const d = buildWirePath(
      [
        { x: 0, y: 0 },
        { x: 0, y: 100 },
        { x: 100, y: 100 },
        { x: 100, y: 200 },
      ],
      10,
    )
    expect(d).toBe('M0 0L0 90Q0 100 10 100L90 100Q100 100 100 110L100 200')
  })
})
