import type { ReactNode } from 'react'

export function Panel({
  children,
  className = '',
  dark = false,
}: {
  children: ReactNode
  className?: string
  dark?: boolean
}) {
  return <div className={`${dark ? 'pixel-panel-dark' : 'pixel-panel'} p-4 ${className}`}>{children}</div>
}

export function PanelTitle({ children }: { children: ReactNode }) {
  return <h3 className="font-display text-[11px] tracking-wide mb-3 uppercase">{children}</h3>
}
