
import type { ReactNode } from 'react'

import { Card } from '../Card'

import './StatCard.css'

export type StatCardVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'

export interface StatCardProps {
  title: string
  value: number | string
  description?: string
  icon?: ReactNode
  variant?: StatCardVariant
  className?: string
}

export function StatCard({
  title,
  value,
  description,
  icon,
  variant = 'default',
  className = '',
}: StatCardProps) {
  const classes = [
    'idunn-stat-card',
    `idunn-stat-card--${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Card
      variant="default"
      padding="md"
      className={classes}
    >
      {icon && (
        <div
          className="idunn-stat-card__icon"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}

      <dl className="idunn-stat-card__content">
        <dt className="idunn-stat-card__title">
          {title}
        </dt>

        <dd className="idunn-stat-card__value">
          {value}
        </dd>

        {description && (
          <dd className="idunn-stat-card__description">
            {description}
          </dd>
        )}
      </dl>
    </Card>
  )
}
