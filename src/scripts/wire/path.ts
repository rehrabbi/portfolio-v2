export interface Point {
  x: number
  y: number
}

const num = (n: number): number => Math.round(n * 100) / 100

const dist = (a: Point, b: Point): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

/** The point `by` units from `from`, on the way to `to`, along an axis-aligned segment. */
function toward(from: Point, to: Point, by: number): Point {
  const length = dist(from, to)
  if (length === 0) return from
  return {
    x: from.x + ((to.x - from.x) / length) * by,
    y: from.y + ((to.y - from.y) / length) * by,
  }
}

/**
 * SVG path data for an orthogonal polyline. Each interior corner is rounded with a quadratic
 * curve of `radius`, clamped to half of the shorter neighbouring segment so curves never overlap.
 */
export function buildWirePath(points: Point[], radius: number): string {
  const [first, ...rest] = points
  if (!first || rest.length === 0) return ''

  let d = `M${num(first.x)} ${num(first.y)}`
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const here = points[i]
    const next = points[i + 1]
    if (!prev || !here) continue
    if (!next) {
      d += `L${num(here.x)} ${num(here.y)}`
      continue
    }
    const r = Math.min(radius, dist(prev, here) / 2, dist(here, next) / 2)
    const before = toward(here, prev, r)
    const after = toward(here, next, r)
    d += `L${num(before.x)} ${num(before.y)}Q${num(here.x)} ${num(here.y)} ${num(after.x)} ${num(after.y)}`
  }
  return d
}
