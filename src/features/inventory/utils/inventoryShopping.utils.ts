import type {
  InventoryItemData,
} from '../types/inventory.types'

import type {
  NewShoppingItem,
} from '../../shopping/types/shopping.types'

import {
  getProductUnitLabel,
} from '../../../shared/constants/product.constants'

import {
  isValidShoppingQuantity,
} from '../../shopping/utils/shopping.utils'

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
   CREATE SHOPPING ITEM FROM INVENTORY

   Converts an inventory product into
   a linked shopping item.

   This operation does not mutate inventory
   or shopping state.
   ========================================= */

export function createShoppingItemFromInventory(
  item: InventoryItemData,
  quantity: number,
  homeId: string,
): InventoryShoppingItemResult {

  /* =======================================
     HOME VALIDATION
     ======================================= */

  if (item.homeId !== homeId) {
    return {
      status: 'error',
      message:
        'El producto no pertenece al hogar actual.',
    }
  }

  /* =======================================
     PRODUCT AVAILABILITY
     ======================================= */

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

  /* =======================================
     PRODUCT IDENTITY
     ======================================= */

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

  /* =======================================
     QUANTITY VALIDATION
     ======================================= */

  if (!isValidShoppingQuantity(quantity)) {
    return {
      status: 'error',
      message:
        'Introduce una cantidad entera mayor que cero.',
    }
  }

  /* =======================================
     SHOPPING ITEM ADAPTER
     ======================================= */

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