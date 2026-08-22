import { useEffect, useRef } from 'react'
import { Panel, PanelTitle } from '../ui/Panel'
import { Slider } from '../ui/Slider'
import { Button } from '../ui/Button'
import type { Adjustments, GridResolution } from '../processing/types'
import { GRID_RESOLUTIONS } from '../processing/types'
import type { RGBAImage } from '../processing/resize'

interface SourcePanelProps {
  source: RGBAImage
  fileName: string
  adjustments: Adjustments
  onAdjustmentsChange: (adj: Adjustments) => void
  gridResolution: GridResolution
  onGridResolutionChange: (res: GridResolution) => void
  maxColors: number
  onMaxColorsChange: (n: number) => void
  onReupload: () => void
}

export function SourcePanel({
  source,
  fileName,
  adjustments,
  onAdjustmentsChange,
  gridResolution,
  onGridResolutionChange,
  maxColors,
  onMaxColorsChange,
  onReupload,
}: SourcePanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = source.width
    canvas.height = source.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const imageData = new ImageData(Uint8ClampedArray.from(source.data), source.width, source.height)
    ctx.putImageData(imageData, 0, 0)
  }, [source])

  return (
    <Panel>
      <PanelTitle>Source</PanelTitle>

      <div className="pixel-panel-dark p-2 mb-3 flex items-center justify-center">
        <canvas ref={canvasRef} className="max-w-full max-h-40 pixelated" />
      </div>
      <p className="font-data text-xs text-ink/60 mb-3 truncate">{fileName}</p>
      <Button variant="secondary" className="w-full mb-5" onClick={onReupload}>
        Re-upload
      </Button>

      <label className="block mb-4">
        <div className="font-data text-xs mb-1">Grid resolution</div>
        <select
          className="pixel-select w-full"
          value={gridResolution}
          onChange={(e) => onGridResolutionChange(Number(e.target.value) as GridResolution)}
        >
          {GRID_RESOLUTIONS.map((r) => (
            <option key={r} value={r}>
              {r} × {r}
            </option>
          ))}
        </select>
      </label>

      <Slider
        label="Max colors"
        value={maxColors}
        min={2}
        max={32}
        onChange={onMaxColorsChange}
      />

      <div className="border-t-2 border-ink/20 my-4" />
      <div className="font-data text-xs mb-2 uppercase text-ink/60">Adjustments</div>

      <Slider
        label="Brightness"
        value={adjustments.brightness}
        min={-100}
        max={100}
        onChange={(v) => onAdjustmentsChange({ ...adjustments, brightness: v })}
      />
      <Slider
        label="Contrast"
        value={adjustments.contrast}
        min={-100}
        max={100}
        onChange={(v) => onAdjustmentsChange({ ...adjustments, contrast: v })}
      />
      <Slider
        label="Saturation"
        value={adjustments.saturation}
        min={-100}
        max={100}
        onChange={(v) => onAdjustmentsChange({ ...adjustments, saturation: v })}
      />
    </Panel>
  )
}
