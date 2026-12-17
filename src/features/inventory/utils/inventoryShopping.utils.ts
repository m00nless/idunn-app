import type {
  InventoryItemData,
} from '../types/inventory.types'

import type {
  NewShoppingItem,
  ShoppingItemData,
  ShoppingCatalogProduct,
} from '../../shopping/types/shopping.types'

import type {
  ProductRestock,
} from '../../shopping/utils/restock.utils'

import {
  getProductUnitLabel,
} from '../../../shared/constants/product.constants'

import {
  isValidShoppingQuantity,
  findShoppingDuplicate,
} from '../../shopping/utils/shopping.utils'

import {
  getProductRestock,
  getDefaultPurchaseQuantity,
} from '../../shopping/utils/restock.utils'

/* =========================================
   INVENTORY SHOPPING RESULT
   ========================================= */

export type InventoryShoppingItemResult =
  | {
      status: 'valid'
      item: NewShoppingItem
    }
  | {
      status: 'error'
      message: string
    }

/* =========================================
   INVENTORY SHOPPING INFORMATION
   ========================================= */

export interface InventoryShoppingInformation {
  product: ShoppingCatalogProduct

  restock: ProductRestock

  recommendedQuantity: number

  duplicate: ShoppingItemData | null
}

export type InventoryShoppingInformationResult =
  | {
      status: 'valid'
      information: InventoryShoppingInformation
    }
  | {
      status: 'error'
      message: string
    }

/* =========================================
   MERGE CONFIRMATION
   ========================================= */

export interface InventoryShoppingConfirmation {
  itemId: string

  currentQuantity: number

  additionalQuantity: number

  resultingQuantity: number
}

/* =========================================
   CREATE SHOPPING ITEM FROM INVENTORY
   ========================================= */

export function createShoppingItemFromInventory(
  item: InventoryItemData,
  quantity: number,
  homeId: string,
): InventoryShoppingItemResult {

  /* HOME VALIDATION */

  if (item.homeId !== homeId) {
    return {
      status: 'error',
      message:
        'El producto no pertenece al hogar actual.',
    }
  }

  /* PRODUCT AVAILABILITY */

  if (item.product.archivedAt !== null) {
    return {
      status: 'error',
      message:
        'No puedes añadir un producto archivado a la compra.',
    }
  }

  if (
    item.product.homeId !== null &&
    item.product.homeId !== homeId
  ) {
    return {
      status: 'error',
      message:
        'El producto no está disponible para este hogar.',
    }
  }

  /* PRODUCT IDENTITY */

  if (
    !item.id.trim() ||
    !item.productId.trim() ||
    item.productId !== item.product.id
  ) {
    return {
      status: 'error',
      message:
        'No se ha podido identificar correctamente el producto.',
    }
  }

  /* QUANTITY VALIDATION */

  if (!isValidShoppingQuantity(quantity)) {
    return {
      status: 'error',
      message:
        'Introduce una cantidad entera mayor que cero.',
    }
  }

  /* SHOPPING ITEM ADAPTER */

  const shoppingItem: NewShoppingItem = {
    productId: item.productId,

    homeProductId: item.id,

    name: item.product.name,

    quantity,

    unit: getProductUnitLabel(
      item.product.unit,
      2,
    ),

    category:
      item.categoryName ?? 'Sin categoría',

    icon: item.icon,
  }

  return {
    status: 'valid',
    item: shoppingItem,
  }
}

/* =========================================
   CREATE SHOPPING CATALOG PRODUCT

   Adapts inventory data to the existing
   shopping restock calculation model.
   ========================================= */

function createShoppingCatalogProduct(
  item: InventoryItemData,
  shoppingItem: NewShoppingItem,
): ShoppingCatalogProduct {
  return {
    id: item.productId,

    name: shoppingItem.name,

    category: shoppingItem.category,

    unit: shoppingItem.unit,

    icon: shoppingItem.icon,

    inventory: {
      id: item.id,

      currentStock: item.stock,

      minimumStock: item.minStock,
    },
  }
}

/* =========================================
   GET INVENTORY SHOPPING INFORMATION

   Reuses the existing shopping rules.

   shoppingItems:
   Complete shopping list.

   restockItems:
   Shopping items excluding purchases
   already applied to inventory.
   ========================================= */

export function getInventoryShoppingInformation(
  item: InventoryItemData,
  shoppingItems: readonly ShoppingItemData[],
  restockItems: readonly ShoppingItemData[],
  homeId: string,
): InventoryShoppingInformationResult {
  const candidate =
    createShoppingItemFromInventory(
      item,
      1,
      homeId,
    )

  if (candidate.status === 'error') {
    return candidate
  }

  /* SHOPPING CATALOG ADAPTER */

  const product =
    createShoppingCatalogProduct(
      item,
      candidate.item,
    )

  /* RESTOCK INFORMATION */

  const restock = getProductRestock(
    product,
    restockItems,
  )

  if (!restock) {
    return {
      status: 'error',

      message:
        'No se ha podido calcular la información de reposición.',
    }
  }

  /* RECOMMENDED QUANTITY */

  const recommendedQuantity =
    getDefaultPurchaseQuantity(restock)

  /* EXISTING PENDING ITEM */

  const duplicate =
    findShoppingDuplicate(
      shoppingItems,
      candidate.item,
    ) ?? null

  return {
    status: 'valid',

    information: {
      product,

      restock,

      recommendedQuantity,

      duplicate: duplicate
        ? { ...duplicate }
        : null,
    },
  }
}

/* =========================================
   CREATE MERGE CONFIRMATION

   Captures the quantities explicitly
   accepted by the user.
   ========================================= */

export function createInventoryShoppingConfirmation(
  duplicate: ShoppingItemData,
  additionalQuantity: number,
): InventoryShoppingConfirmation | null {
  if (
    duplicate.purchased ||
    !isValidShoppingQuantity(
      duplicate.quantity,
    ) ||
    !isValidShoppingQuantity(
      additionalQuantity,
    )
  ) {
    return null
  }

  const resultingQuantity =
    duplicate.quantity + additionalQuantity

  if (
    !isValidShoppingQuantity(
      resultingQuantity,
    )
  ) {
    return null
  }

  return {
    itemId: duplicate.id,

    currentQuantity: duplicate.quantity,

    additionalQuantity,

    resultingQuantity,
  }
}

/* =========================================
   VALIDATE MERGE CONFIRMATION

   Prevents reuse of a confirmation when
   the duplicate or its quantities change.
   ========================================= */

export function isInventoryShoppingConfirmationValid(
  confirmation: InventoryShoppingConfirmation | null,
  duplicate: ShoppingItemData | null,
  additionalQuantity: number,
): boolean {
  if (!confirmation || !duplicate) {
    return false
  }

  const currentConfirmation =
    createInventoryShoppingConfirmation(
      duplicate,
      additionalQuantity,
    )

  if (!currentConfirmation) {
    return false
  }

  return (
    confirmation.itemId ===
      currentConfirmation.itemId &&

    confirmation.currentQuantity ===
      currentConfirmation.currentQuantity &&

    confirmation.additionalQuantity ===
      currentConfirmation.additionalQuantity &&

    confirmation.resultingQuantity ===
      currentConfirmation.resultingQuantity
  )
}