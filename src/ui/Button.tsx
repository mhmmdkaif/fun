import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'accent' | 'blue'
  children: ReactNode
}

export function Button({ variant = 'default', className = '', children, ...rest }: ButtonProps) {
  const variantClass = variant === 'default' ? '' : variant
  return (
    <button className={`pixel-btn ${variantClass} ${className}`} {...rest}>
      {children}
    </button>
  )
}
