
import type {
  ShoppingCatalogProduct,
  ShoppingItemData,
  NewShoppingItem,
} from '../types/shopping.types'

import {
  isValidShoppingQuantity,
} from './shopping.utils'

/* ========================================
   RESTOCK STATUS
   ======================================== */

export type RestockStatus =
  | 'needed'
  | 'covered'
  | 'review'

/* ========================================
   RESTOCK SUGGESTION
   ======================================== */

export interface RestockSuggestion {
  product: ShoppingCatalogProduct

  currentStock: number
  minimumStock: number

  shortage: number
  pendingQuantity: number
  purchasedQuantity: number
  missingQuantity: number

  status: RestockStatus
}

/* ========================================
   NORMALIZE UNIT
   ======================================== */

function normalizeUnit(unit: string): string {
  return unit
    .normalize('NFC')
    .trim()
    .toLowerCase()
}

/* ========================================
   GET RESTOCK SUGGESTIONS
   ======================================== */

export function getRestockSuggestions(
  products: readonly ShoppingCatalogProduct[],
  items: readonly ShoppingItemData[],
): RestockSuggestion[] {
  const suggestions: RestockSuggestion[] = []

  for (const product of products) {
    const inventory = product.inventory

    if (!inventory) {
      continue
    }

    const {
      currentStock,
      minimumStock,
    } = inventory

    /* Validate inventory quantities */

    if (
      !Number.isSafeInteger(currentStock) ||
      !Number.isSafeInteger(minimumStock) ||
      currentStock < 0 ||
      minimumStock < 0
    ) {
      continue
    }

    /* Only products below minimum stock */

    if (currentStock >= minimumStock) {
      continue
    }

    const shortage =
      minimumStock - currentStock

    /* Match linked products and units */

    const matchingItems = items.filter(
      (item) =>
        item.productId === product.id &&
        normalizeUnit(item.unit) ===
          normalizeUnit(product.unit) &&
        isValidShoppingQuantity(item.quantity),
    )

    const pendingQuantity = matchingItems
      .filter((item) => !item.purchased)
      .reduce(
        (total, item) =>
          total + item.quantity,
        0,
      )

    const purchasedQuantity = matchingItems
      .filter((item) => item.purchased)
      .reduce(
        (total, item) =>
          total + item.quantity,
        0,
      )

    const missingQuantity = Math.max(
      0,
      shortage - pendingQuantity,
    )

    /* A purchased item may not yet be
       reflected in the inventory. */

    const status: RestockStatus =
      missingQuantity === 0
        ? 'covered'
        : purchasedQuantity > 0
          ? 'review'
          : 'needed'

    suggestions.push({
      product,
      currentStock,
      minimumStock,
      shortage,
      pendingQuantity,
      purchasedQuantity,
      missingQuantity,
      status,
    })
  }

  /* Prioritize actionable suggestions */

  const statusPriority: Record<
    RestockStatus,
    number
  > = {
    needed: 0,
    review: 1,
    covered: 2,
  }

  return suggestions.sort(
    (first, second) => {
      const priorityDifference =
        statusPriority[first.status] -
        statusPriority[second.status]

      if (priorityDifference !== 0) {
        return priorityDifference
      }

      /* Prioritize proportionally lower stock */

      const firstRatio =
        first.currentStock /
        first.minimumStock

      const secondRatio =
        second.currentStock /
        second.minimumStock

      if (firstRatio !== secondRatio) {
        return firstRatio - secondRatio
      }

      return first.product.name.localeCompare(
        second.product.name,
        'es',
      )
    },
  )
}

/* ========================================
   CREATE RESTOCK ITEM
   ======================================== */

export function createRestockItem(
  suggestion: RestockSuggestion,
): NewShoppingItem | null {
  const {
    product,
    status,
    missingQuantity,
  } = suggestion

  if (
    status !== 'needed' ||
    !product.inventory ||
    !isValidShoppingQuantity(missingQuantity)
  ) {
    return null
  }

  return {
    productId: product.id,
    homeProductId: product.inventory.id,

    name: product.name,
    quantity: missingQuantity,
    unit: product.unit,
    category: product.category,
    icon: product.icon,
  }
}
