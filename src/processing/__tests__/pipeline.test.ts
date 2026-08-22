import { describe, it, expect } from 'vitest'
import { areaAverageResize, type RGBAImage } from '../resize'
import { detectPalette } from '../palette'
import { mapToPalette, nearestColorIndex } from '../mapping'
import { cleanupOutliers } from '../cleanup'
import { floodFillSelect, recolorSelection } from '../floodfill'
import type { Grid, PaletteColor } from '../types'

// ---- Fixed synthetic fixtures standing in for "simple logo", "combined
// logo", and "flat character art" per the spec's testing requirement. ----

/** A 2x2-quadrant flat "logo": red / blue / green / yellow blocks. Stands in for "simple logo". */
function makeSimpleLogoFixture(size = 8): RGBAImage {
  const data = new Uint8ClampedArray(size * size * 4)
  const half = size / 2
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const quadrant = (x < half ? 0 : 1) + (y < half ? 0 : 2)
      const colors = [
        [220, 30, 30], // red
        [30, 60, 220], // blue
        [40, 180, 60], // green
        [230, 210, 30], // yellow
      ]
      const [r, g, b] = colors[quadrant]
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = 255
    }
  }
  return { width: size, height: size, data }
}

/** A flat character stand-in: solid body color with a smaller "eye" region and a few stray anti-aliasing pixels. */
function makeFlatCharacterFixture(size = 10): RGBAImage {
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const isEye = x >= 4 && x <= 5 && y >= 3 && y <= 4
      const [r, g, b] = isEye ? [20, 20, 20] : [250, 180, 90]
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = 255
    }
  }
  // Inject a single stray pixel, fully surrounded by skin-tone neighbors and
  // far from the eye, in a distinctly different shade -- simulates a
  // one-off compression/anti-aliasing artifact rather than a real region.
  const strayIdx = (8 * size + 8) * 4
  data[strayIdx] = 90
  data[strayIdx + 1] = 40
  data[strayIdx + 2] = 10
  data[strayIdx + 3] = 255
  return { width: size, height: size, data }
}

describe('areaAverageResize', () => {
  it('downscales without throwing and preserves dimensions requested', () => {
    const src = makeSimpleLogoFixture(16)
    const out = areaAverageResize(src, 8, 8)
    expect(out.width).toBe(8)
    expect(out.height).toBe(8)
    expect(out.data.length).toBe(8 * 8 * 4)
  })

  it('averages a mixed region rather than sampling a single pixel', () => {
    // 2x2 source: black, white, black, white -> downscale to 1x1 should be mid-gray, not pure black/white.
    const src: RGBAImage = {
      width: 2,
      height: 2,
      data: new Uint8ClampedArray([
        0, 0, 0, 255, // black
        255, 255, 255, 255, // white
        0, 0, 0, 255, // black
        255, 255, 255, 255, // white
      ]),
    }
    const out = areaAverageResize(src, 1, 1)
    // Averaging 0,255,0,255 rounds to 128 -- crucially NOT a raw 0 or 255
    // pulled from a single nearest-neighbor sample.
    expect(out.data[0]).toBe(128)
  })
})

describe('detectPalette (median-cut)', () => {
  it('detects the four dominant flat colors in the simple logo fixture', () => {
    const img = makeSimpleLogoFixture(16)
    const palette = detectPalette(img, 4)
    expect(palette.length).toBe(4)
    // Each detected color should closely match one of the four source colors.
    const expected = [
      [220, 30, 30],
      [30, 60, 220],
      [40, 180, 60],
      [230, 210, 30],
    ]
    for (const e of expected) {
      const match = palette.some(
        (p) => Math.abs(p.r - e[0]) < 10 && Math.abs(p.g - e[1]) < 10 && Math.abs(p.b - e[2]) < 10
      )
      expect(match).toBe(true)
    }
  })

  it('assigns unique short codes, falling back to two letters beyond 26 colors', () => {
    // A smooth gradient has plenty of genuinely distinct colors, unlike the
    // 4-flat-color logo fixture, so median-cut can actually produce 30 boxes.
    const size = 32
    const data = new Uint8ClampedArray(size * size * 4)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4
        data[i] = Math.round((x / (size - 1)) * 255)
        data[i + 1] = Math.round((y / (size - 1)) * 255)
        data[i + 2] = Math.round(((x + y) / (2 * (size - 1))) * 255)
        data[i + 3] = 255
      }
    }
    const gradientImg = { width: size, height: size, data }
    const palette = detectPalette(gradientImg, 30)
    const codes = palette.map((p) => p.code)
    expect(new Set(codes).size).toBe(codes.length) // all unique
    expect(codes).toContain('A')
    // With 30 colors requested from a gradient we should see a two-letter code appear.
    expect(codes.some((c) => c.length === 2)).toBe(true)
  })

  it('ignores near-transparent pixels', () => {
    const img: RGBAImage = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0]),
    }
    const palette = detectPalette(img, 4)
    expect(palette.length).toBe(1)
    expect(palette[0].r).toBeGreaterThan(200)
  })
})

describe('mapToPalette / nearestColorIndex', () => {
  it('maps each pixel to its closest palette entry', () => {
    const palette: PaletteColor[] = [
      { r: 255, g: 0, b: 0, code: 'A' },
      { r: 0, g: 0, b: 255, code: 'B' },
    ]
    expect(nearestColorIndex(250, 5, 5, palette)).toBe(0)
    expect(nearestColorIndex(5, 5, 250, palette)).toBe(1)
  })

  it('marks near-transparent cells as -1 (empty)', () => {
    const img: RGBAImage = { width: 1, height: 1, data: new Uint8ClampedArray([10, 10, 10, 0]) }
    const palette: PaletteColor[] = [{ r: 10, g: 10, b: 10, code: 'A' }]
    const grid = mapToPalette(img, palette)
    expect(grid[0]).toBe(-1)
  })
})

describe('cleanupOutliers', () => {
  it('snaps an isolated stray cell to its dominant neighbor color', () => {
    // 3x3 grid, all color 0 except the center which is a lone stray color 1.
    const width = 3
    const height = 3
    const grid = new Int16Array([0, 0, 0, 0, 1, 0, 0, 0, 0]) as Grid
    const cleaned = cleanupOutliers(grid, width, height)
    expect(cleaned[4]).toBe(0)
  })

  it('leaves a genuine region boundary alone', () => {
    // Left column is color 0, right two columns are color 1 -- a real
    // boundary, not noise, so cleanup should not erase it.
    const width = 3
    const height = 3
    // prettier-ignore
    const grid = new Int16Array([
      0, 1, 1,
      0, 1, 1,
      0, 1, 1,
    ]) as Grid
    const cleaned = cleanupOutliers(grid, width, height)
    expect(Array.from(cleaned)).toEqual(Array.from(grid))
  })
})

describe('flat character fixture end-to-end', () => {
  it('cleans up the injected stray "anti-aliasing" pixel after quantization', () => {
    const img = makeFlatCharacterFixture(10)
    const palette = detectPalette(img, 4)
    const raw = mapToPalette(img, palette)
    const cleaned = cleanupOutliers(raw, 10, 10)

    // Before cleanup the stray pixel quantizes to its own distinct color;
    // after cleanup it must match the majority (skin-tone) color of its
    // fully-surrounding neighborhood.
    const strayIdx = 8 * 10 + 8
    const neighborIdx = 8 * 10 + 9 // adjacent skin-tone cell
    expect(raw[strayIdx]).not.toBe(raw[neighborIdx])
    expect(cleaned[strayIdx]).toBe(cleaned[neighborIdx])
  })
})

describe('floodFillSelect', () => {
  it('selects only the contiguous region matching the clicked color', () => {
    // Two separate red squares in the same 4x4 grid, sharing color index 0,
    // separated by a blue column -- flood fill must select only the
    // clicked square, not both.
    const width = 4
    const height = 4
    // prettier-ignore
    const grid = new Int16Array([
      0, 0, 1, 0,
      0, 0, 1, 0,
      1, 1, 1, 0,
      1, 1, 1, 0,
    ]) as Grid
    const palette: PaletteColor[] = [
      { r: 255, g: 0, b: 0, code: 'A' },
      { r: 0, g: 0, b: 255, code: 'B' },
    ]
    const selection = floodFillSelect(grid, width, height, palette, 0, 0)
    expect(selection.has(0)).toBe(true) // (0,0)
    expect(selection.has(5)).toBe(true) // (1,1)
    expect(selection.has(15)).toBe(false) // (3,3) bottom-right red-ish area is disconnected
    expect(selection.size).toBe(4)
  })

  it('respects a tolerance threshold to bridge near-identical quantization noise', () => {
    const width = 3
    const height = 1
    const grid = new Int16Array([0, 1, 1]) as Grid
    const palette: PaletteColor[] = [
      { r: 250, g: 180, b: 90, code: 'A' },
      { r: 252, g: 182, b: 92, code: 'B' }, // near-duplicate from quantization noise
    ]
    const noTolerance = floodFillSelect(grid, width, height, palette, 0, 0, 0)
    expect(noTolerance.size).toBe(1)

    const withTolerance = floodFillSelect(grid, width, height, palette, 0, 0, 20)
    expect(withTolerance.size).toBe(3)
  })

  it('does not select non-contiguous cells of the same color across a gap', () => {
    const width = 3
    const height = 1
    const grid = new Int16Array([0, 1, 0]) as Grid
    const palette: PaletteColor[] = [
      { r: 255, g: 0, b: 0, code: 'A' },
      { r: 0, g: 255, b: 0, code: 'B' },
    ]
    const selection = floodFillSelect(grid, width, height, palette, 0, 0, 0)
    expect(selection.has(0)).toBe(true)
    expect(selection.has(2)).toBe(false)
  })
})

describe('recolorSelection', () => {
  it('updates only the selected cells and leaves the original grid untouched', () => {
    const grid = new Int16Array([0, 0, 1, 1]) as Grid
    const selection = new Set([0, 1])
    const recolored = recolorSelection(grid, selection, 2)
    expect(Array.from(recolored)).toEqual([2, 2, 1, 1])
    expect(Array.from(grid)).toEqual([0, 0, 1, 1]) // original untouched
  })
})
