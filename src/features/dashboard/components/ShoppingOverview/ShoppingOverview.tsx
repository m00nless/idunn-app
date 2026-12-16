
import {
  ArrowUpRight,
  CircleCheck,
  ShoppingBasket,
} from 'lucide-react'

import { Link } from 'react-router'

import {
  FeaturedSummary,
} from '../../../../shared/components/FeaturedSummary'

import './ShoppingOverview.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface ShoppingOverviewProps {
  totalItems: number
  completedItems: number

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
   SHOPPING OVERVIEW
   FOREST PREMIUM COMPACT
   ======================================== */

export function ShoppingOverview({
  totalItems,
  completedItems,
  className = '',
}: ShoppingOverviewProps) {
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
    ? 'Tu próxima compra.'
    : isCompleted
      ? '¡Todo listo!'
      : `${pending} ${
          pending === 1
            ? 'pendiente'
            : 'pendientes'
        }`

  const description = isEmpty
    ? 'Organiza tu próxima compra y cuida de tu hogar.'
    : isCompleted
      ? 'Has completado todos los artículos de tu lista.'
      : 'Una compra organizada, un hogar en equilibrio.'

  const progressDescription = isEmpty
    ? 'Todavía no hay artículos en tu lista.'
    : `${completed} de ${total} productos comprados.`

  const classes = [
    'shopping-overview',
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

      eyebrow="Próxima compra"

      eyebrowIcon={
        <ShoppingBasket strokeWidth={1.8} />
      }

      title={title}

      description={description}

      illustration="brand"

      showIllustrationProgress={false}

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

      actions={
        <Link
          to="shopping"
          className="shopping-overview__cta"
        >
          <span>
            Ver lista de la compra
          </span>

          <ArrowUpRight
            size={18}
            strokeWidth={2}
            aria-hidden="true"
          />
        </Link>
      }

    />
  )
}
