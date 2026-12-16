
import type {
  InventoryItemData,
} from '../types/inventory.types'

import {
  isInventoryLowStock,
} from './inventory.utils'

export type InventorySortMode =
  | 'priority'
  | 'name'
  | 'name-desc'
  | 'stock'
  | 'stock-desc'
  | 'updated'

const nameCollator = new Intl.Collator('es', {
  sensitivity: 'base',
  numeric: true,
})

function compareNames(
  first: InventoryItemData,
  second: InventoryItemData,
): number {
  return (
    nameCollator.compare(
      first.product.name,
      second.product.name,
    ) ||
    first.id.localeCompare(second.id)
  )
}

function getRestockPriority(
  item: InventoryItemData,
): number {
  if (!isInventoryLowStock(item)) {
    return 2
  }

  return item.stock === 0 ? 0 : 1
}

function getUpdatedTimestamp(
  item: InventoryItemData,
): number {
  const timestamp = Date.parse(item.updatedAt)

  return Number.isFinite(timestamp)
    ? timestamp
    : 0
}

export function sortInventoryItems(
  items: readonly InventoryItemData[],
  mode: InventorySortMode,
): InventoryItemData[] {
  return [...items].sort((first, second) => {
    switch (mode) {
      case 'name':
        return compareNames(first, second)

      case 'name-desc':
        return compareNames(second, first)

      case 'stock':
        return (
          first.stock - second.stock ||
          compareNames(first, second)
        )

      case 'stock-desc':
        return (
          second.stock - first.stock ||
          compareNames(first, second)
        )

      case 'updated':
        return (
          getUpdatedTimestamp(second) -
            getUpdatedTimestamp(first) ||
          compareNames(first, second)
        )

      case 'priority':
      default:
        return (
          getRestockPriority(first) -
            getRestockPriority(second) ||
          compareNames(first, second)
        )
    }
  })
}
