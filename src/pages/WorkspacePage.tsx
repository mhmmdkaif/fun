import { useEffect, useMemo, useRef, useState } from 'react'
import type { RGBAImage } from '../processing/resize'
import type { Adjustments, GridResolution, PixelGrid } from '../processing/types'
import { DEFAULT_ADJUSTMENTS } from '../processing/types'
import { runPipeline } from '../processing/pipeline'
import { floodFillSelect, recolorSelection } from '../processing/floodfill'
import { addColor, mergeColors, removeColor } from '../editor/paletteOps'
import { useGridHistory } from '../editor/useGridHistory'
import { PixelCanvas, type ViewMode } from '../editor/PixelCanvas'
import { SourcePanel } from '../editor/SourcePanel'
import { PalettePanel } from '../editor/PalettePanel'
import { Toolbar } from '../editor/Toolbar'
import { ExportPanel } from '../export/ExportPanel'
import type { ToolId } from '../editor/tools'
import { Button } from '../ui/Button'
import type { Grid } from '../processing/types'

interface WorkspacePageProps {
  source: RGBAImage
  fileName: string
  onBack: () => void
}

export function WorkspacePage({ source, fileName, onBack }: WorkspacePageProps) {
  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS)
  const [gridResolution, setGridResolution] = useState<GridResolution>(32)
  const [maxColors, setMaxColors] = useState(12)

  const initialGrid = useMemo(
    () => runPipeline(source, { gridResolution, maxColors, adjustments }),
    // Only ever used for the very first render; subsequent regeneration is
    // handled explicitly below so we can push it into history correctly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const { grid, push, replace, undo, redo, canUndo, canRedo } = useGridHistory(initialGrid)

  // Regenerate from the ORIGINAL source whenever resolution, color count, or
  // adjustments change -- never from an already-downscaled grid, so quality
  // never compounds.
  const isFirstRun = useRef(true)
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false
      return
    }
    const next = runPipeline(source, { gridResolution, maxColors, adjustments })
    replace(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridResolution, maxColors, adjustments, source])

  const [activeTool, setActiveTool] = useState<ToolId>('select')
  const [activeColorIndex, setActiveColorIndex] = useState(0)
  const [tolerance, setTolerance] = useState(10)
  const [zoom, setZoom] = useState(20)
  const [showGridLines, setShowGridLines] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('finished')
  const [selection, setSelection] = useState<Set<number> | null>(null)

  // Live working grid used while dragging paint/eraser, committed as a
  // single history entry on pointer-up rather than one entry per cell.
  const dragGridRef = useRef<Grid | null>(null)
  const [liveGrid, setLiveGrid] = useState<PixelGrid | null>(null)

  const displayedGrid = liveGrid ?? grid

  useEffect(() => {
    if (activeColorIndex >= grid.palette.length) {
      setActiveColorIndex(0)
    }
  }, [grid.palette.length, activeColorIndex])

  function commitCellEdit(x: number, y: number, colorIndex: number, isDragStart: boolean) {
    const idx = y * grid.width + x
    if (isDragStart) {
      dragGridRef.current = grid.data.slice() as Grid
    }
    const working = dragGridRef.current ?? (grid.data.slice() as Grid)
    working[idx] = colorIndex
    dragGridRef.current = working
    setLiveGrid({ ...grid, data: working })
  }

  function commitDragEnd() {
    if (dragGridRef.current) {
      push({ ...grid, data: dragGridRef.current })
      dragGridRef.current = null
      setLiveGrid(null)
    }
  }

  function handleCellClick(x: number, y: number) {
    const idx = y * grid.width + x

    if (activeTool === 'paint') {
      commitCellEdit(x, y, activeColorIndex, true)
    } else if (activeTool === 'eraser') {
      commitCellEdit(x, y, -1, true)
    } else if (activeTool === 'eyedropper') {
      const colorIdx = grid.data[idx]
      if (colorIdx !== -1) setActiveColorIndex(colorIdx)
    } else if (activeTool === 'bucket') {
      const sel = floodFillSelect(grid.data, grid.width, grid.height, grid.palette, x, y, tolerance)
      if (sel.size > 0) {
        push({ ...grid, data: recolorSelection(grid.data, sel, activeColorIndex) })
      }
    } else if (activeTool === 'select') {
      const sel = floodFillSelect(grid.data, grid.width, grid.height, grid.palette, x, y, tolerance)
      setSelection(sel.size > 0 ? sel : null)
    }
  }

  function handleCellDrag(x: number, y: number) {
    if (activeTool === 'paint') {
      commitCellEdit(x, y, activeColorIndex, false)
    } else if (activeTool === 'eraser') {
      commitCellEdit(x, y, -1, false)
    }
  }

  function handlePaletteSelect(index: number) {
    setActiveColorIndex(index)
    // If a selection is active (from the select tool), clicking a swatch
    // recolors the selection immediately rather than just changing the
    // "active" paint color.
    if (activeTool === 'select' && selection && selection.size > 0) {
      push({ ...grid, data: recolorSelection(grid.data, selection, index) })
      setSelection(null)
    }
  }

  function handleAddColor(rgb: { r: number; g: number; b: number }) {
    push(addColor(grid, rgb))
  }

  function handleRemoveColor(index: number) {
    push(removeColor(grid, index))
  }

  function handleMergeColor(fromIndex: number, intoIndex: number) {
    push(mergeColors(grid, fromIndex, intoIndex))
  }

  return (
    <div className="dither-bg min-h-screen text-paper">
      <div className="max-w-[1400px] mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="font-display text-sm">PIXEL▮PAINT</div>
          <Button variant="secondary" onClick={onBack}>
            ← New Image
          </Button>
        </div>

        <div className="grid lg:grid-cols-[260px_1fr_260px] gap-4">
          <div className="flex flex-col gap-4">
            <SourcePanel
              source={source}
              fileName={fileName}
              adjustments={adjustments}
              onAdjustmentsChange={setAdjustments}
              gridResolution={gridResolution}
              onGridResolutionChange={setGridResolution}
              maxColors={maxColors}
              onMaxColorsChange={setMaxColors}
              onReupload={onBack}
            />
          </div>

          <div className="min-w-0">
            <Toolbar
              activeTool={activeTool}
              onToolChange={(t) => {
                setActiveTool(t)
                setSelection(null)
              }}
              tolerance={tolerance}
              onToleranceChange={setTolerance}
              zoom={zoom}
              onZoomChange={setZoom}
              showGridLines={showGridLines}
              onToggleGridLines={() => setShowGridLines((v) => !v)}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={undo}
              onRedo={redo}
            />

            <div className="pixel-panel p-4 overflow-auto" style={{ maxHeight: '70vh' }}>
              <div className="inline-block" onPointerUp={commitDragEnd}>
                <PixelCanvas
                  grid={displayedGrid}
                  viewMode={viewMode}
                  zoom={zoom}
                  showGridLines={showGridLines}
                  selection={selection}
                  onCellClick={(x, y) => handleCellClick(x, y)}
                  onCellDrag={handleCellDrag}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <PalettePanel
              palette={grid.palette}
              activeIndex={activeColorIndex}
              onSelect={handlePaletteSelect}
              onRemove={handleRemoveColor}
              onMerge={handleMergeColor}
              onAdd={handleAddColor}
            />
            <ExportPanel grid={grid} title={fileName} />
          </div>
        </div>
      </div>
    </div>
  )
}
