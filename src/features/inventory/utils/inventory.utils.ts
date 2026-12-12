
import type {
  HomeProduct,
  InventoryItemData,
  InventoryCounts,
  InventoryStockStatus,
  InventoryFilterValues,
  StorageLocation,
  StockAdjustment,
} from '../types/inventory.types'

import {
  MAX_INVENTORY_STOCK,
  MIN_INVENTORY_STOCK,
  STORAGE_LOCATIONS,
  UNASSIGNED_LOCATION_LABEL,
} from '../constants/inventory.constants'

/* ========================================
   STOCK VALUE TYPES
   ======================================== */

type StockValues = Pick<
  HomeProduct,
  'stock' | 'minStock'
>

/* ========================================
   VALIDATE STOCK
   ======================================== */

export function isValidInventoryStock(
  value: number,
): boolean {
  return (
    Number.isInteger(value) &&
    value >= MIN_INVENTORY_STOCK &&
    value <= MAX_INVENTORY_STOCK
  )
}

/* ========================================
   VALIDATE STOCK DELTA
   ======================================== */

export function isValidStockDelta(
  delta: number,
): boolean {
  return (
    Number.isInteger(delta) &&
    delta !== 0 &&
    delta >= -MAX_INVENTORY_STOCK &&
    delta <= MAX_INVENTORY_STOCK
  )
}

/* ========================================
   LOW STOCK
   ======================================== */

export function isInventoryLowStock(
  item: StockValues,
): boolean {
  return item.stock < item.minStock
}

/* ========================================
   EMPTY STOCK
   ======================================== */

export function isInventoryEmptyStock(
  item: Pick<HomeProduct, 'stock'>,
): boolean {
  return item.stock === 0
}

/* ========================================
   STOCK PRESENTATION STATUS
   ======================================== */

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

/* ========================================
   STOCK PERCENTAGE

   Represents fulfillment of minimum stock,
   not storage capacity.
   ======================================== */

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
    item.stock / item.minStock * 100,
  )
}

/* ========================================
   LOCATION LABEL
   ======================================== */

export function getStorageLocationLabel(
  location: StorageLocation | null,
): string {
  return location === null
    ? UNASSIGNED_LOCATION_LABEL
    : STORAGE_LOCATIONS[location].label
}

/* ========================================
   INVENTORY COUNTS
   ======================================== */

export function getInventoryCounts(
  items: readonly InventoryItemData[],
): InventoryCounts {
  const lowStock = items.filter(
    isInventoryLowStock,
  ).length

  const empty = items.filter(
    isInventoryEmptyStock,
  ).length

  return {
    total: items.length,
    lowStock,
    empty,
    sufficient: items.length - lowStock,
  }
}

/* ========================================
   NORMALIZE INVENTORY SEARCH
   ======================================== */

function normalizeSearch(
  value: string,
): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/* ========================================
   FILTER INVENTORY
   ======================================== */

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

    const matchesQuery =
      searchTerms.every(
        (term) =>
          searchableText.includes(term),
      )

    const matchesLocation =
      filters.location === 'all' ||
      (
        filters.location === 'unassigned'
          ? item.location === null
          : item.location === filters.location
      )

    const matchesStock =
      filters.stock === 'all' ||
      (
        filters.stock === 'low' &&
        isInventoryLowStock(item)
      ) ||
      (
        filters.stock === 'empty' &&
        isInventoryEmptyStock(item)
      ) ||
      (
        filters.stock === 'sufficient' &&
        !isInventoryLowStock(item)
      )

    const matchesCategory =
      filters.category.kind === 'all' ||
      (
        filters.category.kind === 'unassigned'
          ? item.product.categoryId === null
          : item.product.categoryId ===
            filters.category.categoryId
      )

    return (
      matchesQuery &&
      matchesLocation &&
      matchesStock &&
      matchesCategory
    )
  })
}

/* ========================================
   ACTIVE FILTER COUNT
   ======================================== */

export function getInventoryActiveFilterCount(
  filters: InventoryFilterValues,
): number {
  return (
    Number(Boolean(filters.query.trim())) +
    Number(filters.location !== 'all') +
    Number(filters.stock !== 'all') +
    Number(filters.category.kind !== 'all')
  )
}

/* ========================================
   FIND EXISTING HOME PRODUCT
   ======================================== */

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

/* ========================================
   STOCK ADJUSTMENT RESULT
   ======================================== */

export type StockAdjustmentResult =
  | {
      status: 'valid'
      stockAfter: number
    }
  | {
      status: 'error'
      message: string
    }

/* ========================================
   CALCULATE STOCK ADJUSTMENT

   Pure validation: does not modify stock.
   ======================================== */

export function calculateStockAdjustment(
  item: Pick<HomeProduct, 'id' | 'stock'>,
  adjustment: StockAdjustment,
): StockAdjustmentResult {
  if (
    adjustment.homeProductId !== item.id
  ) {
    return {
      status: 'error',
      message:
        'El movimiento no corresponde al producto.',
    }
  }

  if (!isValidInventoryStock(item.stock)) {
    return {
      status: 'error',
      message:
        'El stock actual no es válido.',
    }
  }

  if (!isValidStockDelta(adjustment.delta)) {
    return {
      status: 'error',
      message:
        'Introduce una cantidad entera distinta de cero.',
    }
  }

  const stockAfter =
    item.stock + adjustment.delta

  if (stockAfter < 0) {
    return {
      status: 'error',
      message:
        'No hay existencias suficientes.',
    }
  }

  if (!isValidInventoryStock(stockAfter)) {
    return {
      status: 'error',
      message:
        'El stock supera el máximo permitido.',
    }
  }

  return {
    status: 'valid',
    stockAfter,
  }
}
