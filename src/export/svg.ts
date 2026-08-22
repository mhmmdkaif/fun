import type { PixelGrid } from '../processing/types'

/** Exports each cell as a `<rect>` for scalable/vector use. */
export function exportSvg(grid: PixelGrid, cellSize = 16, showTemplate = false): string {
  const width = grid.width * cellSize
  const height = grid.height * cellSize
  const rects: string[] = []
  const texts: string[] = []

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const colorIdx = grid.data[y * grid.width + x]
      if (colorIdx === -1) continue
      const c = grid.palette[colorIdx]
      const px = x * cellSize
      const py = y * cellSize
      const fill = showTemplate ? '#ffffff' : `rgb(${c.r},${c.g},${c.b})`
      rects.push(
        `<rect x="${px}" y="${py}" width="${cellSize}" height="${cellSize}" fill="${fill}" stroke="#00000022" stroke-width="0.5" />`
      )
      if (showTemplate) {
        texts.push(
          `<text x="${px + cellSize / 2}" y="${py + cellSize / 2}" font-size="${Math.max(6, cellSize * 0.4)}" text-anchor="middle" dominant-baseline="central" font-family="monospace" fill="#000">${c.code}</text>`
        )
      }
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${rects.join('\n')}
${texts.join('\n')}
</svg>`
}

export function downloadSvg(svgString: string, filename: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
