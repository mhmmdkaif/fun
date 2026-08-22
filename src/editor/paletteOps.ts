import type { Grid, PaletteColor, PixelGrid, RGB } from '../processing/types'
import { assignCodes } from '../processing/palette'

/** Adds a new manual color to the palette, re-assigning codes so they stay unique/contiguous. */
export function addColor(pixelGrid: PixelGrid, rgb: RGB): PixelGrid {
  const nextColors = [...pixelGrid.palette.map(({ code: _code, ...rest }) => rest), rgb]
  const nextPalette = assignCodes(nextColors)
  return { ...pixelGrid, palette: nextPalette }
}

/**
 * Removes a color from the palette. Any cells using it are reassigned to the
 * nearest remaining color (by simple RGB distance) so the image stays fully
 * covered rather than leaving holes.
 */
export function removeColor(pixelGrid: PixelGrid, indexToRemove: number): PixelGrid {
  if (pixelGrid.palette.length <= 1) return pixelGrid // must always have at least one color

  const removedColor = pixelGrid.palette[indexToRemove]
  const remainingColors = pixelGrid.palette.filter((_, i) => i !== indexToRemove)
  const fallbackNewIndex = nearestIndex(removedColor, remainingColors)

  return remapGrid(pixelGrid, indexToRemove, fallbackNewIndex, remainingColors)
}

/** Merges `fromIndex` into `intoIndex`: every cell using `fromIndex` becomes `intoIndex`, and `fromIndex` is dropped from the palette. */
export function mergeColors(pixelGrid: PixelGrid, fromIndex: number, intoIndex: number): PixelGrid {
  if (fromIndex === intoIndex) return pixelGrid
  const remainingColors = pixelGrid.palette.filter((_, i) => i !== fromIndex)
  // `intoIndex` is an index into the OLD palette; convert it to the
  // corresponding index in the already-filtered `remainingColors` array.
  const intoNewIndex = intoIndex < fromIndex ? intoIndex : intoIndex - 1
  return remapGrid(pixelGrid, fromIndex, intoNewIndex, remainingColors)
}

/**
 * Removes `removedIndex` from the palette, remapping every old palette
 * index to its new position, and pointing any cell that used `removedIndex`
 * at `replacementNewIndex` (already expressed in the NEW, post-removal
 * index space).
 */
function remapGrid(
  pixelGrid: PixelGrid,
  removedIndex: number,
  replacementNewIndex: number,
  remainingColorsWithoutCodes: PaletteColor[]
): PixelGrid {
  // Build an old-index -> new-index map, dropping `removedIndex`.
  const oldToNew = new Map<number, number>()
  let newIdx = 0
  for (let i = 0; i < pixelGrid.palette.length; i++) {
    if (i === removedIndex) continue
    oldToNew.set(i, newIdx)
    newIdx++
  }

  const newGrid = new Int16Array(pixelGrid.data.length) as Grid
  for (let i = 0; i < pixelGrid.data.length; i++) {
    const old = pixelGrid.data[i]
    if (old === -1) {
      newGrid[i] = -1
    } else if (old === removedIndex) {
      newGrid[i] = replacementNewIndex
    } else {
      newGrid[i] = oldToNew.get(old) ?? 0
    }
  }

  const newPalette = assignCodes(remainingColorsWithoutCodes.map(({ code: _code, ...rest }) => rest))

  return { ...pixelGrid, data: newGrid, palette: newPalette }
}

function nearestIndex(color: RGB, palette: RGB[]): number {
  let best = 0
  let bestDist = Infinity
  palette.forEach((c, i) => {
    const dr = c.r - color.r
    const dg = c.g - color.g
    const db = c.b - color.b
    const d = dr * dr + dg * dg + db * db
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  })
  return best
}
