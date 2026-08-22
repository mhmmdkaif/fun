import { useEffect, useRef, useState, useCallback } from 'react'
import type { PixelGrid } from '../processing/types'

export type ViewMode = 'template' | 'finished'

interface PixelCanvasProps {
  grid: PixelGrid
  viewMode: ViewMode
  zoom: number // cell size in px
  showGridLines: boolean
  selection: Set<number> | null
  onCellClick: (x: number, y: number) => void
  onCellDrag?: (x: number, y: number) => void
}

export function PixelCanvas({
  grid,
  viewMode,
  zoom,
  showGridLines,
  selection,
  onCellClick,
  onCellDrag,
}: PixelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isPointerDown, setIsPointerDown] = useState(false)

  const width = grid.width * zoom
  const height = grid.height * zoom

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, width, height)

    // Checkerboard background for empty/transparent cells.
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const idx = y * grid.width + x
        const colorIdx = grid.data[idx]
        const px = x * zoom
        const py = y * zoom

        if (colorIdx === -1) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#e8e4d8' : '#d9d4c4'
          ctx.fillRect(px, py, zoom, zoom)
        } else if (viewMode === 'finished') {
          const c = grid.palette[colorIdx]
          ctx.fillStyle = `rgb(${c.r},${c.g},${c.b})`
          ctx.fillRect(px, py, zoom, zoom)
        } else {
          // Template view: white cell + letter code.
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(px, py, zoom, zoom)
          ctx.strokeStyle = '#00000055'
          ctx.lineWidth = 1
          ctx.strokeRect(px + 0.5, py + 0.5, zoom - 1, zoom - 1)
          if (zoom >= 12) {
            ctx.fillStyle = '#111'
            ctx.font = `${Math.max(6, Math.floor(zoom * 0.42))}px monospace`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(grid.palette[colorIdx].code, px + zoom / 2, py + zoom / 2 + 1)
          }
        }

        if (selection?.has(idx)) {
          ctx.fillStyle = 'rgba(255, 93, 93, 0.35)'
          ctx.fillRect(px, py, zoom, zoom)
          ctx.strokeStyle = '#ff5d5d'
          ctx.lineWidth = 1.5
          ctx.strokeRect(px + 0.75, py + 0.75, zoom - 1.5, zoom - 1.5)
        }
      }
    }

    if (showGridLines && zoom >= 4) {
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'
      ctx.lineWidth = 1
      for (let x = 0; x <= grid.width; x++) {
        ctx.beginPath()
        ctx.moveTo(x * zoom + 0.5, 0)
        ctx.lineTo(x * zoom + 0.5, height)
        ctx.stroke()
      }
      for (let y = 0; y <= grid.height; y++) {
        ctx.beginPath()
        ctx.moveTo(0, y * zoom + 0.5)
        ctx.lineTo(width, y * zoom + 0.5)
        ctx.stroke()
      }
    }
  }, [grid, viewMode, zoom, showGridLines, selection, width, height])

  useEffect(() => {
    draw()
  }, [draw])

  function cellFromEvent(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const px = (e.clientX - rect.left) * scaleX
    const py = (e.clientY - rect.top) * scaleY
    const x = Math.floor(px / zoom)
    const y = Math.floor(py / zoom)
    if (x < 0 || x >= grid.width || y < 0 || y >= grid.height) return null
    return { x, y }
  }

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="pixelated touch-none cursor-crosshair"
      style={{ width, height }}
      onPointerDown={(e) => {
        setIsPointerDown(true)
        const cell = cellFromEvent(e)
        if (cell) onCellClick(cell.x, cell.y)
      }}
      onPointerMove={(e) => {
        if (!isPointerDown || !onCellDrag) return
        const cell = cellFromEvent(e)
        if (cell) onCellDrag(cell.x, cell.y)
      }}
      onPointerUp={() => setIsPointerDown(false)}
      onPointerLeave={() => setIsPointerDown(false)}
    />
  )
}
