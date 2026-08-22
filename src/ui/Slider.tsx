export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  formatValue?: (v: number) => string
}) {
  return (
    <label className="block mb-3">
      <div className="flex justify-between font-data text-xs mb-1">
        <span>{label}</span>
        <span>{formatValue ? formatValue(value) : value}</span>
      </div>
      <input
        type="range"
        className="pixel-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
