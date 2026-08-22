import { useState } from 'react'
import type { PaletteColor } from '../processing/types'
import { Panel, PanelTitle } from '../ui/Panel'
import { Button } from '../ui/Button'

interface PalettePanelProps {
  palette: PaletteColor[]
  activeIndex: number
  onSelect: (index: number) => void
  onRemove: (index: number) => void
  onMerge: (fromIndex: number, intoIndex: number) => void
  onAdd: (rgb: { r: number; g: number; b: number }) => void
}

export function PalettePanel({ palette, activeIndex, onSelect, onRemove, onMerge, onAdd }: PalettePanelProps) {
  const [mergeMode, setMergeMode] = useState(false)
  const [mergeFrom, setMergeFrom] = useState<number | null>(null)

  function handleSwatchClick(i: number) {
    if (!mergeMode) {
      onSelect(i)
      return
    }
    if (mergeFrom === null) {
      setMergeFrom(i)
    } else if (mergeFrom === i) {
      setMergeFrom(null)
    } else {
      onMerge(mergeFrom, i)
      setMergeFrom(null)
      setMergeMode(false)
    }
  }

  return (
    <Panel>
      <PanelTitle>Palette</PanelTitle>

      {mergeMode && (
        <p className="font-body text-lg mb-2 text-coral">
          {mergeFrom === null ? 'Click a color to merge…' : 'Now click the color to merge it into.'}
        </p>
      )}

      <div className="grid grid-cols-5 gap-2 mb-4">
        {palette.map((c, i) => (
          <button
            key={i}
            onClick={() => handleSwatchClick(i)}
            title={`${c.code} — rgb(${c.r},${c.g},${c.b})`}
            className={`relative aspect-square border-2 ${
              i === activeIndex && !mergeMode ? 'border-coral' : 'border-ink'
            } ${mergeFrom === i ? 'ring-2 ring-blue' : ''}`}
            style={{ background: `rgb(${c.r},${c.g},${c.b})` }}
          >
            <span
              className="absolute inset-0 flex items-center justify-center font-data text-[10px]"
              style={{ color: luminance(c) > 140 ? '#111' : '#fff' }}
            >
              {c.code}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="pixel-btn secondary cursor-pointer">
          + Add
          <input
            type="color"
            className="hidden"
            onChange={(e) => {
              const hex = e.target.value
              const r = parseInt(hex.slice(1, 3), 16)
              const g = parseInt(hex.slice(3, 5), 16)
              const b = parseInt(hex.slice(5, 7), 16)
              onAdd({ r, g, b })
            }}
          />
        </label>
        <Button
          variant={mergeMode ? 'accent' : 'secondary'}
          onClick={() => {
            setMergeMode((m) => !m)
            setMergeFrom(null)
          }}
        >
          Merge
        </Button>
        <Button
          variant="secondary"
          disabled={palette.length <= 1}
          onClick={() => onRemove(activeIndex)}
        >
          Remove Active
        </Button>
      </div>
    </Panel>
  )
}

function luminance(c: { r: number; g: number; b: number }): number {
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b
}
