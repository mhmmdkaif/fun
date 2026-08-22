import type { PixelGrid } from '../processing/types'

/** Renders the finished (true-color) art to an offscreen canvas at `cellSize` px per cell. */
export function renderFinishedArtCanvas(grid: PixelGrid, cellSize = 16): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = grid.width * cellSize
  canvas.height = grid.height * cellSize
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create a 2D canvas context in this browser.')

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const colorIdx = grid.data[y * grid.width + x]
      if (colorIdx === -1) continue
      const c = grid.palette[colorIdx]
      ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize)
    }
  }

  return canvas
}

export function exportPng(grid: PixelGrid, cellSize = 16): string {
  const canvas = renderFinishedArtCanvas(grid, cellSize)
  return canvas.toDataURL('image/png')
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
