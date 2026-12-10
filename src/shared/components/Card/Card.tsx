import type { HTMLAttributes } from 'react'

import './Card.css'

export type CardVariant =
  | 'default'
  | 'raised'
  | 'featured'
  | 'outline'

export type CardPadding =
  | 'none'
  | 'sm'
  | 'md'
  | 'lg'

export interface CardProps
  extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  padding?: CardPadding
}

export function Card({
  variant = 'default',
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  const classes = [
    'idunn-card',
    `idunn-card--${variant}`,
    `idunn-card--padding-${padding}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      {...props}
      className={classes}
    >
      {children}
    </div>
  )
}
