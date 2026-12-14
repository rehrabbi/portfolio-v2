/** Pure pixel sampling for the code portrait. No DOM, so it runs under Vitest. */

export interface Pixels {
  data: Uint8ClampedArray
  width: number
  height: number
}

export interface Cell {
  x: number
  y: number
  lum: number
  ch: string
  delay: number
  ox: number
  oy: number
  jit: number
}

/** Smallest box holding every pixel whose alpha is above `threshold`, or null if none is. */
export function alphaBounds(
  img: Pixels,
  threshold = 100,
): { x0: number; y0: number; x1: number; y1: number } | null {
  let x0 = img.width
  let y0 = img.height
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if ((img.data[(y * img.width + x) * 4 + 3] ?? 0) > threshold) {
        if (x < x0) x0 = x
        if (y < y0) y0 = y
        if (x > x1) x1 = x
        if (y > y1) y1 = y
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1, y1 }
}

/** One cell per pixel with alpha of 110 or more, each given a character from `text` in turn. */
export function sampleCells(img: Pixels, text: string, rand: () => number): Cell[] {
  const cells: Cell[] = []
  let k = 0
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4
      if ((img.data[i + 3] ?? 0) < 110) continue
      const lum =
        ((img.data[i] ?? 0) * 0.299 +
          (img.data[i + 1] ?? 0) * 0.587 +
          (img.data[i + 2] ?? 0) * 0.114) /
        255
      cells.push({
        x,
        y,
        lum,
        ch: text.charAt(k++ % text.length),
        delay: rand() * 0.55,
        ox: rand(),
        oy: rand(),
        jit: rand(),
      })
    }
  }
  return cells
}
