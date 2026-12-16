
import type {
  StockMovement,
  StockMovementReason,
} from '../types/inventory.types'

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

/* PRODUCT MOVEMENTS */

export function getProductStockMovements(
  movements: readonly StockMovement[],
  homeProductId: string,
): StockMovement[] {
  return movements
    .filter(
      (movement) =>
        movement.homeProductId === homeProductId,
    )
    .sort(
      (first, second) =>
        Date.parse(second.createdAt) -
        Date.parse(first.createdAt),
    )
}

/* MOVEMENT FILTERS */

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

/* MOVEMENT SUMMARY */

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

/* DATE FORMATTING */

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
