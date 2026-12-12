
import {
  ArrowUpRight,
  CircleCheck,
  ShoppingBasket,
  Sprout,
} from 'lucide-react'

import { Link } from 'react-router'

import { Card } from '../../../../shared/components/Card'

import './ShoppingOverview.css'

export interface ShoppingOverviewProps {
  totalItems: number
  completedItems: number
  className?: string
}

function normalizeCount(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }

  return Math.max(0, Math.trunc(value))
}

export function ShoppingOverview({
  totalItems,
  completedItems,
  className = '',
}: ShoppingOverviewProps) {
  const total = normalizeCount(totalItems)

  const completed = Math.min(
    normalizeCount(completedItems),
    total,
  )

  const pending = total - completed

  const progress =
    total > 0
      ? (completed / total) * 100
      : 0

  const progressLabel =
    pending > 0
      ? Math.min(99, Math.round(progress))
      : Math.round(progress)

  const isEmpty = total === 0
  const isCompleted = total > 0 && pending === 0

  const title = isEmpty
    ? 'Tu lista está vacía'
    : isCompleted
      ? 'Compra completada'
      : `${pending} ${
          pending === 1
            ? 'pendiente'
            : 'pendientes'
        }`

  const description = isEmpty
    ? 'Añade productos y prepara tu próxima compra.'
    : isCompleted
      ? 'Todo listo. Has completado tu lista de la compra.'
      : 'Una compra organizada, un hogar en equilibrio.'

  const classes = [
    'shopping-overview',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Card
      variant="featured"
      padding="lg"
      className={classes}
    >
      {/* MAIN CONTENT */}

      <div className="shopping-overview__body">

        <div className="shopping-overview__content">

          {/* EYEBROW */}

          <div className="shopping-overview__eyebrow">
            <ShoppingBasket
              size={17}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>Próxima compra</span>
          </div>

          {/* TITLE */}

          <h2 className="shopping-overview__title">
            {title}
          </h2>

          {/* DESCRIPTION */}

          <p className="shopping-overview__description">
            {description}
          </p>

          {/* ACTION */}

          <Link
            to="shopping"
            className="shopping-overview__action"
          >
            Ver lista de la compra

            <ArrowUpRight
              size={18}
              strokeWidth={2}
              aria-hidden="true"
            />
          </Link>

        </div>

        {/* IDUNN BRAND */}

        <div
          className="shopping-overview__brand"
          aria-hidden="true"
        >
          <div className="shopping-overview__brand-art">

            <div className="shopping-overview__ring shopping-overview__ring--outer" />

            <div className="shopping-overview__ring shopping-overview__ring--inner" />

            <span className="shopping-overview__brand-dot" />

            <div className="shopping-overview__brand-tile">
              <Sprout
                strokeWidth={1.7}
                className="shopping-overview__brand-icon"
              />
            </div>

          </div>

          <span className="shopping-overview__brand-name">
            Idunn
          </span>
        </div>

      </div>

      {/* SHOPPING PROGRESS */}

      <div className="shopping-overview__progress">

        <div className="shopping-overview__progress-header">

          <span className="shopping-overview__progress-label">
            Progreso de la compra
          </span>

          <span className="shopping-overview__progress-value">
            {progressLabel} %
          </span>

        </div>

        <div
          className="shopping-overview__progress-track"
          role="progressbar"
          aria-label="Progreso de la compra"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-valuetext={`${completed} de ${total} productos comprados`}
        >
          <span
            className="shopping-overview__progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>

        <div className="shopping-overview__progress-footer">

          <p className="shopping-overview__summary">
            {completed} de {total} productos comprados
          </p>

          <div className="shopping-overview__completed">
            <CircleCheck
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>{completed} completados</span>
          </div>

        </div>

      </div>

    </Card>
  )
}
