import { jsPDF } from 'jspdf'
import type { PixelGrid } from '../processing/types'
import { renderFinishedArtCanvas } from './png'

export interface PdfExportOptions {
  title: string
  pageSize: 'a4' | 'letter'
  includeFinishedArtPreview: boolean
}

const PAGE_SIZES = {
  a4: { width: 210, height: 297 }, // mm
  letter: { width: 215.9, height: 279.4 }, // mm
}

export function exportPdf(grid: PixelGrid, options: PdfExportOptions): jsPDF {
  const { title, pageSize, includeFinishedArtPreview } = options
  const page = PAGE_SIZES[pageSize]
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: pageSize })

  const margin = 12
  let cursorY = margin

  // Title
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text(title || 'PixelPaint Template', margin, cursorY + 6)
  cursorY += 12

  // Dimensions subtitle
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`Grid: ${grid.width} x ${grid.height} cells  •  ${grid.palette.length} colors`, margin, cursorY)
  cursorY += 8

  // Optional finished-art preview thumbnail
  if (includeFinishedArtPreview) {
    const thumbCanvas = renderFinishedArtCanvas(grid, 4)
    const thumbDataUrl = thumbCanvas.toDataURL('image/png')
    const thumbSize = 40 // mm
    doc.addImage(thumbDataUrl, 'PNG', page.width - margin - thumbSize, margin, thumbSize, thumbSize)
  }

  // Grid area: square, fits within available width, leaving room below for the legend.
  const availableWidth = page.width - margin * 2
  const legendReserve = 45 // mm reserved at bottom for the legend
  const availableHeight = page.height - cursorY - margin - legendReserve
  const gridSizeMm = Math.min(availableWidth, availableHeight)
  const cellMm = gridSizeMm / Math.max(grid.width, grid.height)

  const gridStartX = margin
  const gridStartY = cursorY + 4

  doc.setLineWidth(0.1)
  doc.setDrawColor(180)

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const colorIdx = grid.data[y * grid.width + x]
      const cx = gridStartX + x * cellMm
      const cy = gridStartY + y * cellMm
      doc.rect(cx, cy, cellMm, cellMm, 'S')
      if (colorIdx !== -1) {
        const code = grid.palette[colorIdx].code
        doc.setFontSize(Math.max(4, Math.min(7, cellMm * 3.2)))
        doc.setTextColor(60)
        doc.text(code, cx + cellMm / 2, cy + cellMm / 2 + 1, { align: 'center' })
      }
    }
  }

  // Legend below the grid: code -> swatch -> nothing else needed (codes are self-explanatory).
  let legendY = gridStartY + grid.height * cellMm + 8
  doc.setFontSize(11)
  doc.setTextColor(0)
  doc.setFont('helvetica', 'bold')
  doc.text('Color legend', margin, legendY)
  legendY += 5

  const swatchSize = 5
  const colPerRow = Math.max(1, Math.floor(availableWidth / 32))
  let col = 0
  let rowStartY = legendY

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)

  grid.palette.forEach((color, i) => {
    const colX = margin + col * 32
    if (rowStartY + swatchSize > page.height - margin) {
      doc.addPage(pageSize)
      rowStartY = margin
    }
    doc.setFillColor(color.r, color.g, color.b)
    doc.rect(colX, rowStartY, swatchSize, swatchSize, 'F')
    doc.setDrawColor(0)
    doc.rect(colX, rowStartY, swatchSize, swatchSize, 'S')
    doc.setTextColor(0)
    doc.text(color.code, colX + swatchSize + 2, rowStartY + swatchSize - 1)

    col++
    if (col >= colPerRow) {
      col = 0
      rowStartY += swatchSize + 4
    }
    void i
  })

  return doc
}

export function downloadPdf(doc: jsPDF, filename: string): void {
  doc.save(filename)
}
