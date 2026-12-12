
import {
  CircleCheck,
  Clock,
  ShoppingBasket,
  Users,
} from 'lucide-react'

import {
  FeaturedSummary,
} from '../../../../shared/components/FeaturedSummary'

import type {
  FeaturedSummaryMetric,
} from '../../../../shared/components/FeaturedSummary'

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
   NORMALIZE COUNT
   ======================================== */

function normalizeCount(
  value: number,
): number {
  return Number.isFinite(value)
    ? Math.max(
        0,
        Math.min(
          Number.MAX_SAFE_INTEGER,
          Math.trunc(value),
        ),
      )
    : 0
}

/* ========================================
   SHOPPING SUMMARY
   FOREST PREMIUM COMPACT
   ======================================== */

export function ShoppingSummary({
  totalItems,
  completedItems,

  homeName = 'Mi hogar',

  className = '',
}: ShoppingSummaryProps) {
  const total = normalizeCount(totalItems)

  const completed = Math.min(
    total,
    normalizeCount(completedItems),
  )

  const pending = total - completed

  const isEmpty = total === 0

  const isCompleted =
    total > 0 && pending === 0

  /* ========================================
     PRESENTATION
     ======================================== */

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
    ? 'Añade lo que necesitas para tu próxima compra.'
    : isCompleted
      ? 'Has completado todos los artículos de tu lista.'
      : 'Una compra organizada, un hogar en equilibrio.'

  const progressDescription = isEmpty
    ? 'Todavía no hay artículos en tu lista.'
    : `${completed} de ${total} productos comprados.`

  /* ========================================
     SHOPPING METRICS
     ======================================== */

  const metrics: FeaturedSummaryMetric[] = [
    {
      id: 'total',
      label: 'Total',
      value: total,
      icon: <ShoppingBasket strokeWidth={1.8} />,
      variant: 'neutral',
    },

    {
      id: 'pending',
      label: 'Pendientes',
      value: pending,
      icon: <Clock strokeWidth={1.8} />,

      variant: isEmpty
        ? 'neutral'
        : pending === 0
          ? 'success'
          : 'warning',
    },

    {
      id: 'completed',
      label: 'Comprados',
      value: completed,
      icon: <CircleCheck strokeWidth={1.8} />,

      variant: completed > 0
        ? 'success'
        : 'neutral',
    },
  ]

  const classes = [
    'shopping-summary',

    isEmpty &&
      'shopping-summary--empty',

    isCompleted &&
      'shopping-summary--completed',

    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     RENDER COMPONENT
     ======================================== */

  return (
    <FeaturedSummary

      className={classes}

      eyebrow="Mi próxima compra"

      eyebrowIcon={
        <ShoppingBasket strokeWidth={1.8} />
      }

      title={title}

      description={description}

      context={
        <>
          <Users
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>
            {homeName} · Lista de la compra
          </span>
        </>
      }

      illustration="brand"

      showIllustrationProgress

      metrics={metrics}

      progress={{
        value: completed,
        max: total,
        label: 'Progreso de la compra',
        valueText: progressDescription,
      }}

      footer={
        <>
          <CircleCheck
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <p>{progressDescription}</p>
        </>
      }

    />
  )
}
