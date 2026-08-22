import type { Grid } from './types'

/**
 * Detects isolated stray cells (e.g. anti-aliasing blend artifacts that
 * quantized to their own near-duplicate color) and snaps them to the
 * dominant color among their 8 neighbors, so a clean flat-color region
 * doesn't fragment into several near-identical colors.
 *
 * A cell is considered "isolated" if NONE of its (up to 8) neighbors share
 * its color — i.e. it has zero support in its own neighborhood. This
 * deliberately only catches true single-cell stray artifacts and leaves
 * genuine one-cell-wide region edges (which always have at least one
 * same-color neighbor along the edge) untouched.
 */
export function cleanupOutliers(
  grid: Grid,
  width: number,
  height: number,
  minMatchingNeighbors = 1
): Grid {
  const out = grid.slice() as Grid

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x
      const own = grid[idx]
      if (own === -1) continue

      const counts = new Map<number, number>()
      let neighborCount = 0

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
          const nVal = grid[ny * width + nx]
          if (nVal === -1) continue
          neighborCount++
          counts.set(nVal, (counts.get(nVal) ?? 0) + 1)
        }
      }

      if (neighborCount === 0) continue

      const ownMatches = counts.get(own) ?? 0
      if (ownMatches >= minMatchingNeighbors) continue // not isolated

      // Find the dominant neighbor color.
      let dominant = own
      let dominantCount = ownMatches
      for (const [color, count] of counts) {
        if (count > dominantCount) {
          dominant = color
          dominantCount = count
        }
      }

      if (dominant !== own) {
        out[idx] = dominant
      }
    }
  }

  return out
}
