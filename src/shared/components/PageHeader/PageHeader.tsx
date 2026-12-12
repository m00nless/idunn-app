
import type { ReactNode } from 'react'

import './PageHeader.css'

export interface PageHeaderProps {
  title: string
  description?: string
  eyebrow?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className = '',
}: PageHeaderProps) {
  const classes = [
    'idunn-page-header',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <header className={classes}>
      <div className="idunn-page-header__content">

        {eyebrow && (
          <span className="idunn-page-header__eyebrow">
            {eyebrow}
          </span>
        )}

        <h1 className="idunn-page-header__title">
          {title}
        </h1>

        {description && (
          <p className="idunn-page-header__description">
            {description}
          </p>
        )}

      </div>

      {actions && (
        <div className="idunn-page-header__actions">
          {actions}
        </div>
      )}
    </header>
  )
}
