import { useState } from 'react'
import { Panel, PanelTitle } from '../ui/Panel'
import { Button } from '../ui/Button'
import type { PixelGrid } from '../processing/types'
import { exportPdf, downloadPdf } from '../export/pdf'
import { exportPng, downloadDataUrl } from '../export/png'
import { exportSvg, downloadSvg } from '../export/svg'

export function ExportPanel({ grid, title }: { grid: PixelGrid; title: string }) {
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('letter')
  const [includePreview, setIncludePreview] = useState(true)

  return (
    <Panel>
      <PanelTitle>Export</PanelTitle>

      <label className="block mb-3">
        <div className="font-data text-xs mb-1">Page size</div>
        <select className="pixel-select w-full" value={pageSize} onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}>
          <option value="letter">Letter</option>
          <option value="a4">A4</option>
        </select>
      </label>

      <label className="flex items-center gap-2 font-body text-lg mb-4">
        <input
          type="checkbox"
          checked={includePreview}
          onChange={(e) => setIncludePreview(e.target.checked)}
        />
        Include finished-art preview
      </label>

      <div className="flex flex-col gap-2">
        <Button
          variant="accent"
          onClick={() => {
            const doc = exportPdf(grid, { title, pageSize, includeFinishedArtPreview: includePreview })
            downloadPdf(doc, `${slug(title)}.pdf`)
          }}
        >
          Download PDF
        </Button>
        <Button
          variant="blue"
          onClick={() => downloadDataUrl(exportPng(grid, 16), `${slug(title)}.png`)}
        >
          Download PNG
        </Button>
        <Button
          variant="secondary"
          onClick={() => downloadSvg(exportSvg(grid, 16, false), `${slug(title)}.svg`)}
        >
          Download SVG
        </Button>
      </div>
    </Panel>
  )
}

function slug(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'pixelpaint'
}
