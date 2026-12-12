
import type { HTMLAttributes, ReactNode } from 'react'

import './Badge.css'

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'featured'
  | 'outline'

export type BadgeSize =
  | 'sm'
  | 'md'

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: BadgeSize
  icon?: ReactNode
}

export function Badge({
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
  children,
  ...props
}: BadgeProps) {
  const classes = [
    'idunn-badge',
    `idunn-badge--${variant}`,
    `idunn-badge--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span
      {...props}
      className={classes}
    >
      {icon && (
        <span
          className="idunn-badge__icon"
          aria-hidden="true"
        >
          {icon}
        </span>
      )}

      <span className="idunn-badge__label">
        {children}
      </span>
    </span>
  )
}
