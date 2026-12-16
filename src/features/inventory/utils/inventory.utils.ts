
import type {
  HomeProduct,
  InventoryItemData,
  InventoryStockStatus,
  InventoryFilterValues,
  InventoryCounts,
  StorageLocation,
  StockAdjustment,
} from '../types/inventory.types'

import {
  MIN_INVENTORY_STOCK,
  MAX_INVENTORY_STOCK,
  STORAGE_LOCATIONS,
  UNASSIGNED_LOCATION_LABEL,
} from '../constants/inventory.constants'

type StockValues = Pick<
  HomeProduct,
  'stock' | 'minStock'
>

/* STOCK VALIDATION */

export function isValidInventoryStock(
  value: number,
): boolean {
  return (
    Number.isInteger(value) &&
    value >= MIN_INVENTORY_STOCK &&
    value <= MAX_INVENTORY_STOCK
  )
}

export function parseInventoryQuantity(
  value: string,
): number | null {
  const normalized = value.trim()

  if (!/^\d+$/.test(normalized)) {
    return null
  }

  const quantity = Number(normalized)

  return isValidInventoryStock(quantity)
    ? quantity
    : null
}

export function isValidStockDelta(
  value: number,
): boolean {
  return (
    Number.isInteger(value) &&
    value !== 0 &&
    value >= -MAX_INVENTORY_STOCK &&
    value <= MAX_INVENTORY_STOCK
  )
}

/* STOCK STATUS */

export function isInventoryLowStock(
  item: StockValues,
): boolean {
  return item.stock < item.minStock
}

export function isInventoryEmptyStock(
  item: StockValues,
): boolean {
  return item.stock === 0
}

export function getInventoryStockStatus(
  item: StockValues,
): InventoryStockStatus {
  if (isInventoryEmptyStock(item)) {
    return 'empty'
  }

  if (isInventoryLowStock(item)) {
    return 'low'
  }

  return 'sufficient'
}

export function getInventoryStockPercentage(
  item: StockValues,
): number {
  if (
    !isValidInventoryStock(item.stock) ||
    !isValidInventoryStock(item.minStock)
  ) {
    return 0
  }

  if (item.minStock === 0) {
    return 100
  }

  return Math.min(
    100,
    Math.max(
      0,
      (item.stock / item.minStock) * 100,
    ),
  )
}

/* STORAGE LOCATIONS */

export function getStorageLocationLabel(
  location: StorageLocation | null,
): string {
  return location === null
    ? UNASSIGNED_LOCATION_LABEL
    : STORAGE_LOCATIONS[location].label
}

/* INVENTORY COUNTS */

export function getInventoryCounts(
  items: readonly InventoryItemData[],
): InventoryCounts {
  const total = items.length

  const lowStock = items.filter(
    isInventoryLowStock,
  ).length

  const empty = items.filter(
    isInventoryEmptyStock,
  ).length

  return {
    total,
    lowStock,
    empty,
    sufficient: total - lowStock,
  }
}

/* SEARCH */

function normalizeSearch(
  value: string,
): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
}

/* INVENTORY FILTERS */

export function filterInventoryItems(
  items: readonly InventoryItemData[],
  filters: InventoryFilterValues,
): InventoryItemData[] {
  const searchTerms = normalizeSearch(
    filters.query,
  )
    .split(/\s+/)
    .filter(Boolean)

  return items.filter((item) => {
    const searchableText = normalizeSearch(
      [
        item.product.name,
        item.categoryName ?? '',
        item.product.barcode ?? '',
      ].join(' '),
    )

    const matchesSearch = searchTerms.every(
      (term) => searchableText.includes(term),
    )

    if (!matchesSearch) {
      return false
    }

    if (
      filters.location === 'unassigned' &&
      item.location !== null
    ) {
      return false
    }

    if (
      filters.location !== 'all' &&
      filters.location !== 'unassigned' &&
      item.location !== filters.location
    ) {
      return false
    }

    switch (filters.stock) {
      case 'low':
        if (!isInventoryLowStock(item)) {
          return false
        }
        break

      case 'empty':
        if (!isInventoryEmptyStock(item)) {
          return false
        }
        break

      case 'sufficient':
        if (isInventoryLowStock(item)) {
          return false
        }
        break
    }

    if (
      filters.category.kind === 'unassigned' &&
      item.product.categoryId !== null
    ) {
      return false
    }

    if (
      filters.category.kind === 'category' &&
      item.product.categoryId !==
        filters.category.categoryId
    ) {
      return false
    }

    return true
  })
}

export function getInventoryActiveFilterCount(
  filters: InventoryFilterValues,
): number {
  return (
    Number(filters.query.trim().length > 0) +
    Number(filters.location !== 'all') +
    Number(filters.stock !== 'all') +
    Number(filters.category.kind !== 'all')
  )
}

/* DUPLICATE PRODUCTS */

export function findExistingInventoryProduct(
  items: readonly HomeProduct[],
  homeId: string,
  productId: string,
): HomeProduct | undefined {
  return items.find(
    (item) =>
      item.homeId === homeId &&
      item.productId === productId,
  )
}

/* STOCK ADJUSTMENTS */

export type StockAdjustmentResult =
  | {
      status: 'valid'
      stockAfter: number
    }
  | {
      status: 'error'
      message: string
    }

export function calculateStockAdjustment(
  item: HomeProduct,
  adjustment: StockAdjustment,
): StockAdjustmentResult {
  if (item.id !== adjustment.homeProductId) {
    return {
      status: 'error',
      message: 'El producto no corresponde al movimiento.',
    }
  }

  if (!isValidInventoryStock(item.stock)) {
    return {
      status: 'error',
      message: 'El stock actual no es válido.',
    }
  }

  if (!isValidStockDelta(adjustment.delta)) {
    return {
      status: 'error',
      message: 'La cantidad del movimiento no es válida.',
    }
  }

  const stockAfter = item.stock + adjustment.delta

  if (stockAfter < MIN_INVENTORY_STOCK) {
    return {
      status: 'error',
      message: 'No hay existencias suficientes.',
    }
  }

  if (stockAfter > MAX_INVENTORY_STOCK) {
    return {
      status: 'error',
      message: 'Se supera el stock máximo permitido.',
    }
  }

  return {
    status: 'valid',
    stockAfter,
  }
}
