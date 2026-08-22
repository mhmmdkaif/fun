import { TOOLS, type ToolId } from './tools'
import { Button } from '../ui/Button'
import { Slider } from '../ui/Slider'
import type { ViewMode } from './PixelCanvas'

interface ToolbarProps {
  activeTool: ToolId
  onToolChange: (t: ToolId) => void
  tolerance: number
  onToleranceChange: (v: number) => void
  zoom: number
  onZoomChange: (z: number) => void
  showGridLines: boolean
  onToggleGridLines: () => void
  viewMode: ViewMode
  onViewModeChange: (v: ViewMode) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

export function Toolbar({
  activeTool,
  onToolChange,
  tolerance,
  onToleranceChange,
  zoom,
  onZoomChange,
  showGridLines,
  onToggleGridLines,
  viewMode,
  onViewModeChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: ToolbarProps) {
  return (
    <div className="pixel-panel p-3 mb-3 flex flex-wrap items-center gap-3">
      <div className="flex gap-1">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            title={t.hint}
            onClick={() => onToolChange(t.id)}
            className={`pixel-btn ${activeTool === t.id ? 'accent' : 'secondary'} !text-[9px] !px-2 !py-2`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTool === 'select' && (
        <div className="w-40">
          <Slider label="Tolerance" value={tolerance} min={0} max={80} onChange={onToleranceChange} />
        </div>
      )}

      <div className="flex gap-1 ml-auto">
        <Button variant="secondary" onClick={onUndo} disabled={!canUndo} title="Undo">
          ↶ Undo
        </Button>
        <Button variant="secondary" onClick={onRedo} disabled={!canRedo} title="Redo">
          ↷ Redo
        </Button>
      </div>

      <div className="flex gap-1">
        <button
          className={`pixel-btn !text-[9px] !px-2 !py-2 ${viewMode === 'template' ? 'accent' : 'secondary'}`}
          onClick={() => onViewModeChange('template')}
        >
          Template
        </button>
        <button
          className={`pixel-btn !text-[9px] !px-2 !py-2 ${viewMode === 'finished' ? 'accent' : 'secondary'}`}
          onClick={() => onViewModeChange('finished')}
        >
          Finished
        </button>
      </div>

      <button
        className={`pixel-btn secondary !text-[9px] !px-2 !py-2 ${showGridLines ? '!bg-yellow' : ''}`}
        onClick={onToggleGridLines}
      >
        Grid Lines
      </button>

      <div className="flex items-center gap-2">
        <button className="pixel-btn secondary !px-2 !py-1" onClick={() => onZoomChange(Math.max(4, zoom - 4))}>
          −
        </button>
        <span className="font-data text-xs w-10 text-center">{zoom}px</span>
        <button className="pixel-btn secondary !px-2 !py-1" onClick={() => onZoomChange(Math.min(48, zoom + 4))}>
          +
        </button>
      </div>
    </div>
  )
}
