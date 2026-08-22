import { areaAverageResize, type RGBAImage } from './resize'
import { applyAdjustments } from './adjustments'
import { detectPalette } from './palette'
import { mapToPalette } from './mapping'
import { cleanupOutliers } from './cleanup'
import type { Adjustments, PixelGrid } from './types'

export interface PipelineOptions {
  gridResolution: number // grid is square: gridResolution x gridResolution
  maxColors: number
  adjustments: Adjustments
  /** Pass a fixed palette (e.g. after manual add/remove/merge) to skip auto-detection. */
  fixedPalette?: PixelGrid['palette']
}

/**
 * Runs the full pipeline: resize -> adjust -> detect palette -> map -> cleanup.
 * Always operates on the ORIGINAL source image (never an already-downscaled
 * one), so changing grid resolution never compounds quality loss.
 */
export function runPipeline(source: RGBAImage, options: PipelineOptions): PixelGrid {
  const resized = areaAverageResize(source, options.gridResolution, options.gridResolution)
  const adjusted = applyAdjustments(resized, options.adjustments)

  const palette = options.fixedPalette ?? detectPalette(adjusted, options.maxColors)
  const rawGrid = mapToPalette(adjusted, palette)
  const cleanedGrid = cleanupOutliers(rawGrid, options.gridResolution, options.gridResolution)

  return {
    width: options.gridResolution,
    height: options.gridResolution,
    data: cleanedGrid,
    palette,
  }
}
