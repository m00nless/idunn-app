
import {
  House,
  Leaf,
  Package,
  PackageX,
  Sprout,
  TriangleAlert,
} from 'lucide-react'

import {
  FeaturedSummary,
} from '../../../../shared/components/FeaturedSummary'

import type {
  FeaturedSummaryMetric,
} from '../../../../shared/components/FeaturedSummary'

import type {
  InventoryCounts,
} from '../../types/inventory.types'

import './InventorySummary.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface InventorySummaryProps {
  counts: InventoryCounts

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
   INVENTORY SUMMARY
   FOREST PREMIUM COMPACT
   ======================================== */

export function InventorySummary({
  counts,

  homeName = 'Mi hogar',

  className = '',
}: InventorySummaryProps) {
  const total = normalizeCount(
    counts.total,
  )

  const lowStock = Math.min(
    total,
    normalizeCount(counts.lowStock),
  )

  const empty = Math.min(
    total,
    normalizeCount(counts.empty),
  )

  const sufficient =
    total - lowStock

  /* ========================================
     INVENTORY STATES
     ======================================== */

  const isEmpty = total === 0

  const isBalanced =
    total > 0 &&
    lowStock === 0

  const isCritical =
    total > 0 &&
    lowStock === total

  /* ========================================
     PRESENTATION
     ======================================== */

  const title = isEmpty
    ? 'Un hogar por llenar.'
    : isBalanced
      ? empty > 0
        ? 'Tu hogar, a tu ritmo.'
        : 'Todo en equilibrio.'
      : isCritical
        ? 'Es momento de reponer.'
        : 'Cuida lo que tienes.'

  const description = isEmpty
    ? 'Añade tus primeros productos y organiza tu despensa.'
    : isBalanced
      ? empty > 0
        ? 'Todos alcanzan el mínimo establecido, aunque hay productos agotados.'
        : 'Todos tus productos alcanzan el stock mínimo.'
      : `${lowStock} ${
          lowStock === 1
            ? 'producto necesita'
            : 'productos necesitan'
        } reposición en tu despensa.`

  const progressDescription = isEmpty
    ? 'Todavía no hay productos que evaluar.'
    : `${sufficient} de ${total} productos alcanzan su stock mínimo.`

  /* ========================================
     INVENTORY METRICS
     ======================================== */

  const metrics: FeaturedSummaryMetric[] = [
    {
      id: 'total',
      label: 'Productos',
      value: total,
      icon: <Package strokeWidth={1.8} />,
      variant: 'neutral',
    },

    {
      id: 'low-stock',
      label: 'Stock bajo',
      value: lowStock,
      icon: <TriangleAlert strokeWidth={1.8} />,

      variant: isEmpty
        ? 'neutral'
        : lowStock === 0
          ? 'success'
          : 'warning',
    },

    {
      id: 'empty',
      label: 'Agotados',
      value: empty,
      icon: <PackageX strokeWidth={1.8} />,

      variant: isEmpty
        ? 'neutral'
        : empty === 0
          ? 'success'
          : 'danger',
    },
  ]

  const classes = [
    'inventory-summary',

    isEmpty &&
      'inventory-summary--empty',

    isBalanced &&
      empty === 0 &&
      'inventory-summary--balanced',

    isCritical &&
      'inventory-summary--critical',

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

      eyebrow="Tu hogar en equilibrio"

      eyebrowIcon={
        <Leaf strokeWidth={1.8} />
      }

      title={title}

      description={description}

      context={
        <>
          <House
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>{homeName}</span>
        </>
      }

      illustration="pantry"

      showIllustrationProgress

      metrics={metrics}

      progress={{
        value: sufficient,
        max: total,
        label: 'Equilibrio de existencias',
        valueText: progressDescription,
      }}

      footer={
        <>
          <Sprout
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <p>{progressDescription}</p>
        </>
      }

    />
  )
}
