import { describe, it, expect } from 'vitest'
import { addColor, removeColor, mergeColors } from '../paletteOps'
import type { Grid, PixelGrid } from '../../processing/types'

function makeGrid(): PixelGrid {
  return {
    width: 2,
    height: 2,
    data: new Int16Array([0, 1, 2, -1]) as Grid,
    palette: [
      { r: 255, g: 0, b: 0, code: 'A' },
      { r: 0, g: 255, b: 0, code: 'B' },
      { r: 0, g: 0, b: 255, code: 'C' },
    ],
  }
}

describe('addColor', () => {
  it('appends a new color and keeps codes unique', () => {
    const result = addColor(makeGrid(), { r: 10, g: 10, b: 10 })
    expect(result.palette.length).toBe(4)
    expect(result.palette[3]).toMatchObject({ r: 10, g: 10, b: 10, code: 'D' })
    // Grid untouched.
    expect(Array.from(result.data)).toEqual([0, 1, 2, -1])
  })
})

describe('removeColor', () => {
  it('reassigns affected cells to the nearest remaining color and reindexes the rest', () => {
    const result = removeColor(makeGrid(), 1) // remove green
    expect(result.palette.length).toBe(2)
    // Old index 0 (red) -> new index 0, old index 2 (blue) -> new index 1.
    expect(result.data[0]).toBe(0) // was red, stays red
    expect(result.data[2]).toBe(1) // was blue, now index 1
    // Cell that was green (index 1) should now point at whichever of
    // red/blue is nearer -- blue is nearer to green than red is, by our
    // simple RGB distance, but either way it must be a valid remaining index.
    expect(result.data[1]).toBeGreaterThanOrEqual(0)
    expect(result.data[1]).toBeLessThan(2)
    expect(result.data[3]).toBe(-1) // transparent cell untouched
  })

  it('refuses to remove the last remaining color', () => {
    const single: PixelGrid = {
      width: 1,
      height: 1,
      data: new Int16Array([0]) as Grid,
      palette: [{ r: 1, g: 2, b: 3, code: 'A' }],
    }
    const result = removeColor(single, 0)
    expect(result.palette.length).toBe(1)
  })
})

describe('mergeColors', () => {
  it('merges fromIndex cells into intoIndex and drops fromIndex from the palette', () => {
    const result = mergeColors(makeGrid(), 1, 2) // merge green into blue
    expect(result.palette.length).toBe(2)
    // Old red(0) -> new 0, old blue(2) -> new 1.
    expect(result.data[0]).toBe(0)
    expect(result.data[1]).toBe(1) // green cell now points at blue's new index
    expect(result.data[2]).toBe(1) // blue cell stays at blue's new index
    expect(result.data[3]).toBe(-1)
  })

  it('is a no-op when merging a color into itself', () => {
    const grid = makeGrid()
    const result = mergeColors(grid, 1, 1)
    expect(result).toBe(grid)
  })
})
