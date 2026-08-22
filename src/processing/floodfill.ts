import type { Grid, PaletteColor } from './types'

/**
 * Standard connected-component flood fill (BFS) over the pixel grid,
 * starting from a clicked cell. Selects all CONTIGUOUS cells whose color
 * is within `tolerance` of the clicked cell's color — not every
 * matching-color cell in the whole image.
 *
 * Tolerance is a perceptual color distance (redmean-based), adjustable via
 * a slider in the UI, so a single click can grab a whole logical region
 * even if auto-quantization split it into 2-3 near-identical colors.
 *
 * Returns a Set of cell indices (y*width + x) that were selected.
 */
export function floodFillSelect(
  grid: Grid,
  width: number,
  height: number,
  palette: PaletteColor[],
  startX: number,
  startY: number,
  tolerance = 0
): Set<number> {
  const selected = new Set<number>()
  if (startX < 0 || startX >= width || startY < 0 || startY >= height) return selected

  const startIdx = startY * width + startX
  const startColorIdx = grid[startIdx]
  if (startColorIdx === -1) return selected // transparent/empty cell, nothing to select

  const startColor = palette[startColorIdx]
  const visited = new Uint8Array(width * height)
  const queue: number[] = [startIdx]
  visited[startIdx] = 1

  while (queue.length > 0) {
    const idx = queue.pop() as number
    const colorIdx = grid[idx]
    if (colorIdx === -1) continue

    const color = palette[colorIdx]
    if (colorIdx !== startColorIdx && colorDistance(color, startColor) > tolerance) {
      continue
    }

    selected.add(idx)

    const x = idx % width
    const y = Math.floor(idx / width)

    // 4-connected neighbors (standard flood fill connectivity).
    const neighbors = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]

    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
      const nIdx = ny * width + nx
      if (visited[nIdx]) continue
      visited[nIdx] = 1
      queue.push(nIdx)
    }
  }

  return selected
}

function colorDistance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  // Redmean distance, same family used elsewhere in the engine, then
  // sqrt'd so the exposed tolerance is a friendlier ~0-100 scale rather
  // than a raw squared value.
  const rMean = (a.r + b.r) / 2
  const dr = a.r - b.r
  const dg = a.g - b.g
  const db = a.b - b.b
  const weightR = 2 + rMean / 256
  const weightG = 4.0
  const weightB = 2 + (255 - rMean) / 256
  return Math.sqrt(weightR * dr * dr + weightG * dg * dg + weightB * db * db)
}

/** Recolors the given selection in-place-safe fashion, returning a new grid. */
export function recolorSelection(grid: Grid, selection: Set<number>, newColorIndex: number): Grid {
  const out = grid.slice() as Grid
  for (const idx of selection) {
    out[idx] = newColorIndex
  }
  return out
}
