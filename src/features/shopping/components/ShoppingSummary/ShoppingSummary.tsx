
import {
  CircleCheck,
  Clock,
  ShoppingBasket,
  Sprout,
  Users,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { ProgressBar } from '../../../../shared/components/ProgressBar'

import './ShoppingSummary.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface ShoppingSummaryProps {
  totalItems: number
  completedItems: number
  homeName?: string
  className?: string
}

/* ========================================
   PROGRESS RING CONFIGURATION
   ======================================== */

const RING_RADIUS = 89

const RING_CIRCUMFERENCE =
  2 * Math.PI * RING_RADIUS

/* ========================================
   COUNT NORMALIZATION
   ======================================== */

function normalizeCount(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }

  return Math.min(
    Number.MAX_SAFE_INTEGER,
    Math.max(0, Math.trunc(value)),
  )
}

/* ========================================
   SHOPPING SUMMARY
   ======================================== */

export function ShoppingSummary({
  totalItems,
  completedItems,
  homeName = 'Mi hogar',
  className = '',
}: ShoppingSummaryProps) {
  const total = normalizeCount(totalItems)

  const completed = Math.min(
    normalizeCount(completedItems),
    total,
  )

  const pending = total - completed

  const ratio =
    total > 0
      ? completed / total
      : 0

  const progress = ratio * 100

  const isEmpty = total === 0

  const isCompleted =
    total > 0 && pending === 0

  const roundedProgress =
    isCompleted
      ? 100
      : Math.min(
          99,
          Math.round(progress),
        )

  const ringOffset =
    RING_CIRCUMFERENCE * (1 - ratio)

  const title = isEmpty
    ? 'Empezamos de nuevo.'
    : isCompleted
      ? '¡Todo listo!'
      : `${pending} ${
          pending === 1
            ? 'pendiente'
            : 'pendientes'
        }`

  const description = isEmpty
    ? 'Añade lo que necesita tu hogar.'
    : isCompleted
      ? 'Has completado todos los artículos de tu lista.'
      : completed === 0
        ? 'Todo preparado para comenzar.'
        : ratio >= 0.75
          ? '¡Ya queda muy poco!'
          : 'Una compra organizada, un hogar en equilibrio.'

  const classes = [
    'shopping-summary',
    isEmpty && 'shopping-summary--empty',
    isCompleted && 'shopping-summary--completed',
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

      {/* SUMMARY HEADER */}

      <div className="shopping-summary__header">

        {/* TEXT CONTENT */}

        <div className="shopping-summary__content">

          <div className="shopping-summary__eyebrow">
            <ShoppingBasket
              size={17}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>Mi próxima compra</span>
          </div>

          <h2
            className="shopping-summary__title"
            aria-live="polite"
          >
            {title}
          </h2>

          <p className="shopping-summary__description">
            {description}
          </p>

          <div className="shopping-summary__context">

            {isCompleted ? (
              <CircleCheck
                size={17}
                aria-hidden="true"
              />
            ) : (
              <Users
                size={17}
                aria-hidden="true"
              />
            )}

            <span>
              {isCompleted
                ? 'Todos los artículos comprados'
                : `${homeName} · Lista de la compra`}
            </span>

          </div>

        </div>

        {/* IDUNN DYNAMIC BRAND */}

        <div
          className="shopping-summary__brand"
          aria-hidden="true"
        >
          <div className="shopping-summary__brand-art">

            {/* CIRCULAR PROGRESS */}

            <svg
              className="shopping-summary__ring"
              viewBox="0 0 220 220"
              fill="none"
              focusable="false"
            >
              <circle
                className="shopping-summary__ring-outer"
                cx="110"
                cy="110"
                r="101"
              />

              <circle
                className="shopping-summary__ring-track"
                cx="110"
                cy="110"
                r={RING_RADIUS}
                strokeWidth="7"
              />

              <circle
                className="shopping-summary__ring-inner"
                cx="110"
                cy="110"
                r="76"
              />

              <circle
                className="shopping-summary__ring-fill"
                cx="110"
                cy="110"
                r={RING_RADIUS}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={ringOffset}
                strokeOpacity={ratio > 0 ? 1 : 0}
                transform="rotate(-90 110 110)"
              />

              <circle
                className="shopping-summary__golden-dot"
                cx="182"
                cy="37"
                r="5"
              />
            </svg>

            {/* BRAND TILE */}

            <div className="shopping-summary__brand-center">

              <div className="shopping-summary__brand-tile">
                <Sprout
                  strokeWidth={1.7}
                  className="shopping-summary__brand-icon"
                />
              </div>

              <span className="shopping-summary__brand-percentage">
                {roundedProgress} %
              </span>

            </div>

          </div>

          <span className="shopping-summary__brand-name">
            Idunn
          </span>

        </div>

      </div>

      {/* PURCHASE STATISTICS */}

      <dl className="shopping-summary__metrics">

        <div className="shopping-summary__metric shopping-summary__metric--total">

          <ShoppingBasket
            size={21}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <dt className="shopping-summary__metric-label">
            Total
          </dt>

          <dd className="shopping-summary__metric-value">
            {total}
          </dd>

        </div>

        <div className="shopping-summary__metric shopping-summary__metric--pending">

          <Clock
            size={21}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <dt className="shopping-summary__metric-label">
            Pendientes
          </dt>

          <dd className="shopping-summary__metric-value">
            {pending}
          </dd>

        </div>

        <div className="shopping-summary__metric shopping-summary__metric--completed">

          <CircleCheck
            size={21}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <dt className="shopping-summary__metric-label">
            Comprados
          </dt>

          <dd className="shopping-summary__metric-value">
            {completed}
          </dd>

        </div>

      </dl>

      {/* LINEAR PROGRESS */}

      <div className="shopping-summary__progress">

        <ProgressBar
          value={completed}
          max={total}
          label="Progreso de la compra"
          description={`${completed} de ${total} artículos comprados`}
          valueText={`${completed} de ${total} artículos comprados`}
          variant="featured"
          size="md"
          showValue
        />

      </div>

    </Card>
  )
}
