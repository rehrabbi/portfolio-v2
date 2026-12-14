import { describe, expect, test } from 'vitest'
import { alphaBounds, type Pixels, sampleCells } from '../src/scripts/portrait/sample'

function image(width: number, height: number, px: (x: number, y: number) => number[]): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set(px(x, y), (y * width + x) * 4)
    }
  }
  return { data, width, height }
}

const fixed = () => 0.5

describe('alphaBounds', () => {
  test('finds the opaque box', () => {
    const img = image(4, 4, (x, y) =>
      x >= 1 && x <= 2 && y >= 1 && y <= 2 ? [0, 0, 0, 255] : [0, 0, 0, 0],
    )
    expect(alphaBounds(img)).toEqual({ x0: 1, y0: 1, x1: 2, y1: 2 })
  })

  test('is null for a clear image', () => {
    expect(alphaBounds(image(4, 4, () => [255, 255, 255, 0]))).toBeNull()
  })

  test('ignores pixels at or below the threshold', () => {
    expect(alphaBounds(image(2, 2, () => [0, 0, 0, 100]))).toBeNull()
    expect(alphaBounds(image(2, 2, () => [0, 0, 0, 101]))).not.toBeNull()
  })
})

describe('sampleCells', () => {
  test('skips faint pixels', () => {
    const img = image(2, 1, (x) => [255, 255, 255, x === 0 ? 109 : 110])
    const cells = sampleCells(img, 'a', fixed)
    expect(cells).toHaveLength(1)
    expect(cells[0]?.x).toBe(1)
  })

  test('measures luminance', () => {
    const img = image(
      3,
      1,
      (x) =>
        [
          [255, 255, 255, 255],
          [0, 0, 0, 255],
          [255, 0, 0, 255],
        ][x] ?? [],
    )
    const lums = sampleCells(img, 'a', fixed).map((c) => c.lum)
    expect(lums[0]).toBeCloseTo(1, 5)
    expect(lums[1]).toBe(0)
    expect(lums[2]).toBeCloseTo(0.299, 5)
  })

  test('cycles the source text', () => {
    const img = image(3, 1, () => [10, 10, 10, 255])
    expect(sampleCells(img, 'ab', fixed).map((c) => c.ch)).toEqual(['a', 'b', 'a'])
  })

  test('draws delay, offsets and jitter from the random source', () => {
    const img = image(1, 1, () => [10, 10, 10, 255])
    const [cell] = sampleCells(img, 'a', fixed)
    expect(cell?.delay).toBeCloseTo(0.275, 5)
    expect(cell?.ox).toBe(0.5)
    expect(cell?.oy).toBe(0.5)
    expect(cell?.jit).toBe(0.5)
  })
})
