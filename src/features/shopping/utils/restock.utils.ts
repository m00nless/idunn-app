
import type {
  ShoppingCatalogProduct,
  ShoppingItemData,
  NewShoppingItem,
} from '../types/shopping.types'

import {
  isValidShoppingQuantity,
  normalizeIdentity,
} from './shopping.utils'

/* ========================================
   RESTOCK STATUS
   ======================================== */

export type ProductRestockStatus =
  | 'sufficient'
  | 'needed'
  | 'covered'
  | 'review'

export type RestockStatus = Exclude<
  ProductRestockStatus,
  'sufficient'
>

/* ========================================
   RESTOCK DATA
   ======================================== */

export interface ProductRestock {
  product: ShoppingCatalogProduct

  currentStock: number
  minimumStock: number

  shortage: number
  pendingQuantity: number
  purchasedQuantity: number
  missingQuantity: number

  status: ProductRestockStatus
}

export interface RestockSuggestion
  extends ProductRestock {
  status: RestockStatus
}

/* ========================================
   SAFE QUANTITY SUM
   ======================================== */

function sumQuantities(
  items: readonly ShoppingItemData[],
): number {
  return items.reduce(
    (total, item) =>
      Math.min(
        Number.MAX_SAFE_INTEGER,
        total + item.quantity,
      ),
    0,
  )
}

/* ========================================
   GET INDIVIDUAL PRODUCT RESTOCK

   Single source of truth for restock.
   ======================================== */

export function getProductRestock(
  product: ShoppingCatalogProduct,
  items: readonly ShoppingItemData[],
): ProductRestock | null {
  const inventory = product.inventory

  if (!inventory) {
    return null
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
    return null
  }

  /* Match product identity and unit */

  const matchingItems = items.filter(
    (item) =>
      item.productId === product.id &&
      (
        !item.homeProductId ||
        item.homeProductId === inventory.id
      ) &&
      normalizeIdentity(item.unit) ===
        normalizeIdentity(product.unit) &&
      isValidShoppingQuantity(item.quantity),
  )

  /* Calculate pending quantities */

  const pendingQuantity = sumQuantities(
    matchingItems.filter(
      (item) => !item.purchased,
    ),
  )

  /* Calculate purchased quantities */

  const purchasedQuantity = sumQuantities(
    matchingItems.filter(
      (item) => item.purchased,
    ),
  )

  /* Calculate missing quantities */

  const shortage = Math.max(
    0,
    minimumStock - currentStock,
  )

  const missingQuantity = Math.max(
    0,
    shortage - pendingQuantity,
  )

  /* Determine restock status */

  const status: ProductRestockStatus =
    shortage === 0
      ? 'sufficient'
      : missingQuantity === 0
        ? 'covered'
        : purchasedQuantity > 0
          ? 'review'
          : 'needed'

  return {
    product,
    currentStock,
    minimumStock,
    shortage,
    pendingQuantity,
    purchasedQuantity,
    missingQuantity,
    status,
  }
}

/* ========================================
   GET GLOBAL RESTOCK SUGGESTIONS
   ======================================== */

export function getRestockSuggestions(
  products: readonly ShoppingCatalogProduct[],
  items: readonly ShoppingItemData[],
): RestockSuggestion[] {
  const suggestions: RestockSuggestion[] = []

  for (const product of products) {
    const restock = getProductRestock(
      product,
      items,
    )

    if (
      !restock ||
      restock.status === 'sufficient'
    ) {
      continue
    }

    suggestions.push({
      ...restock,
      status: restock.status,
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
   GET DEFAULT PURCHASE QUANTITY

   Use restock recommendation only when
   additional replenishment is needed.
   ======================================== */

export function getDefaultPurchaseQuantity(
  restock: ProductRestock | null,
): number {
  if (
    restock?.status === 'needed' &&
    isValidShoppingQuantity(
      restock.missingQuantity,
    )
  ) {
    return restock.missingQuantity
  }

  return 1
}

/* ========================================
   CREATE RESTOCK ITEM
   ======================================== */

export function createRestockItem(
  suggestion: ProductRestock,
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
