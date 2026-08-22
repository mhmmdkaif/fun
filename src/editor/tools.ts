export type ToolId = 'paint' | 'bucket' | 'select' | 'eraser' | 'eyedropper'

export interface ToolDef {
  id: ToolId
  label: string
  hint: string
}

export const TOOLS: ToolDef[] = [
  { id: 'paint', label: 'Paint', hint: 'Click or drag to paint one cell at a time' },
  { id: 'bucket', label: 'Bucket', hint: 'Fill a whole contiguous region at once' },
  { id: 'select', label: 'Select', hint: 'Flood-fill select a region, then pick a color to recolor it' },
  { id: 'eraser', label: 'Eraser', hint: 'Clear cells back to empty' },
  { id: 'eyedropper', label: 'Eyedropper', hint: 'Pick the active color from a cell' },
]
