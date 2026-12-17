
import type {
  StockMovement,
  StockMovementReason,
} from '../types/inventory.types'

/* =========================================
   STOCK HISTORY TYPES
   ========================================= */

export type StockHistoryFilter =
  | 'all'
  | 'in'
  | 'out'

export interface StockHistorySummary {
  totalMovements: number
  totalEntries: number
  totalExits: number
  netChange: number
}

/* =========================================
   CHRONOLOGICAL COMPARATOR
   ========================================= */

function compareStockMovementDates(
  first: StockMovement,
  second: StockMovement,
): number {
  const firstTimestamp =
    Date.parse(first.createdAt)

  const secondTimestamp =
    Date.parse(second.createdAt)

  const firstDateValid =
    Number.isFinite(firstTimestamp)

  const secondDateValid =
    Number.isFinite(secondTimestamp)

  // Preserve the original relative order
  // when both dates are invalid.

  if (!firstDateValid && !secondDateValid) {
    return 0
  }

  // Invalid dates must appear after
  // all movements with valid dates.

  if (!firstDateValid) {
    return 1
  }

  if (!secondDateValid) {
    return -1
  }

  // Most recent valid movement first.
  // Equal timestamps preserve source order.

  return secondTimestamp - firstTimestamp
}

/* =========================================
   PRODUCT MOVEMENTS
   ========================================= */

export function getProductStockMovements(
  movements: readonly StockMovement[],
  homeProductId: string,
): StockMovement[] {
  return movements
    .filter(
      (movement) =>
        movement.homeProductId === homeProductId,
    )
    .sort(compareStockMovementDates)
}

/* =========================================
   MOVEMENT FILTERS
   ========================================= */

export function filterStockMovements(
  movements: readonly StockMovement[],
  filter: StockHistoryFilter,
  reason: StockMovementReason | 'all' = 'all',
): StockMovement[] {
  return movements.filter((movement) => {
    const matchesDirection =
      filter === 'all' ||
      (filter === 'in' && movement.delta > 0) ||
      (filter === 'out' && movement.delta < 0)

    const matchesReason =
      reason === 'all' ||
      movement.reason === reason

    return matchesDirection && matchesReason
  })
}

/* =========================================
   MOVEMENT SUMMARY
   ========================================= */

export function getStockHistorySummary(
  movements: readonly StockMovement[],
): StockHistorySummary {
  let totalEntries = 0
  let totalExits = 0

  for (const movement of movements) {
    if (movement.delta > 0) {
      totalEntries += movement.delta
    }

    if (movement.delta < 0) {
      totalExits += Math.abs(movement.delta)
    }
  }

  return {
    totalMovements: movements.length,

    totalEntries,

    totalExits,

    netChange: totalEntries - totalExits,
  }
}

/* =========================================
   DATE FORMATTING
   ========================================= */

const movementDateFormatter =
  new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',

    month: 'short',

    year: 'numeric',

    hour: '2-digit',

    minute: '2-digit',
  })

export function formatStockMovementDate(
  value: string,
): string {
  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) {
    return 'Fecha no disponible'
  }

  return movementDateFormatter.format(date)
}
