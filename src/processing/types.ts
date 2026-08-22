// Pure, framework-agnostic types shared across the processing engine.
// No React / DOM types beyond the standard ImageData, which is available
// in both browser and jsdom test environments.

export interface RGB {
  r: number
  g: number
  b: number
}

export interface PaletteColor extends RGB {
  /** Auto-assigned short code, e.g. "A", "B", ... "AA" once >20 colors. */
  code: string
}

export type Grid = Int16Array // length = width*height, value = index into palette (-1 = transparent/empty)

export interface PixelGrid {
  width: number
  height: number
  /** Row-major grid of palette indices. */
  data: Grid
  palette: PaletteColor[]
}

export interface Adjustments {
  brightness: number // -100..100
  contrast: number // -100..100
  saturation: number // -100..100
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
}

export const GRID_RESOLUTIONS = [16, 24, 32, 48, 64, 128] as const
export type GridResolution = (typeof GRID_RESOLUTIONS)[number]
