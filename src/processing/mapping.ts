import type { RGBAImage } from './resize'
import type { Grid, PaletteColor } from './types'

/**
 * Maps each cell of a (already resized-to-grid) RGBA image to the nearest
 * palette color, using "redmean" — a low-cost weighted Euclidean distance
 * that approximates human color perception much better than plain RGB
 * Euclidean distance, without the overhead of full Lab conversion.
 * https://en.wikipedia.org/wiki/Color_difference#sRGB
 */
export function mapToPalette(img: RGBAImage, palette: PaletteColor[]): Grid {
  const grid = new Int16Array(img.width * img.height)

  for (let cell = 0; cell < grid.length; cell++) {
    const i = cell * 4
    const a = img.data[i + 3]
    if (a < 16) {
      grid[cell] = -1
      continue
    }
    const r = img.data[i]
    const g = img.data[i + 1]
    const b = img.data[i + 2]
    grid[cell] = nearestColorIndex(r, g, b, palette)
  }

  return grid
}

export function nearestColorIndex(r: number, g: number, b: number, palette: PaletteColor[]): number {
  let best = 0
  let bestDist = Infinity
  for (let p = 0; p < palette.length; p++) {
    const d = redmeanDistance(r, g, b, palette[p])
    if (d < bestDist) {
      bestDist = d
      best = p
    }
  }
  return best
}

function redmeanDistance(r: number, g: number, b: number, c: { r: number; g: number; b: number }): number {
  const rMean = (r + c.r) / 2
  const dr = r - c.r
  const dg = g - c.g
  const db = b - c.b
  const weightR = 2 + rMean / 256
  const weightG = 4.0
  const weightB = 2 + (255 - rMean) / 256
  return weightR * dr * dr + weightG * dg * dg + weightB * db * db
}
