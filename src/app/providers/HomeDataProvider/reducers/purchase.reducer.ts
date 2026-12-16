
import {
  isValidShoppingQuantity,
  normalizeIdentity,
} from '../../../../features/shopping/utils/shopping.utils'

import {
  getProductUnitLabel,
} from '../../../../shared/constants/product.constants'

import type {
  HomeDataState,
  HomePurchaseAction,
  HomeMutationResult,
  PurchaseApplication,
} from '../homeData.types'

import {
  findShoppingItem,
  findCatalogProduct,
  findHomeProductByProductId,
  isCatalogProductAvailable,
  isPurchaseApplied,
  mutationError,
  mutationSuccess,
} from './homeData.utils'

import {
  inventoryReducer,
} from './inventory.reducer'

/* ========================================
   IDUNN - PURCHASE REDUCER
   ======================================== */

/* ========================================
   APPLY PURCHASE TO INVENTORY
   ======================================== */

function applyPurchase(
  state: HomeDataState,
  action: HomePurchaseAction,
): HomeMutationResult {
  const {
    shoppingItemId,
    applicationId,
    movementId,
    metadata,
  } = action.payload

  /* ========================================
     FIND SHOPPING ITEM
     ======================================== */

  const shoppingItem = findShoppingItem(
    state,
    shoppingItemId,
  )

  if (!shoppingItem) {
    return mutationError(
      'SHOPPING_ITEM_NOT_FOUND',
      'El artículo de compra ya no está disponible.',
    )
  }

  /* ========================================
     PREVENT DUPLICATE APPLICATION
     ======================================== */

  if (
    isPurchaseApplied(
      state,
      shoppingItemId,
    )
  ) {
    return mutationError(
      'PURCHASE_ALREADY_APPLIED',
      'Esta compra ya se ha incorporado a la despensa.',
    )
  }

  /* ========================================
     VALIDATE PURCHASED STATUS
     ======================================== */

  if (!shoppingItem.purchased) {
    return mutationError(
      'SHOPPING_ITEM_NOT_PURCHASED',
      'Marca el artículo como comprado antes de incorporarlo.',
    )
  }

  /* ========================================
     VALIDATE PURCHASE QUANTITY
     ======================================== */

  if (
    !isValidShoppingQuantity(
      shoppingItem.quantity,
    )
  ) {
    return mutationError(
      'INVALID_QUANTITY',
      'La cantidad comprada no es válida.',
    )
  }

  /* ========================================
     VALIDATE LINKED PRODUCT
     ======================================== */

  if (!shoppingItem.productId) {
    return mutationError(
      'PURCHASE_NOT_LINKED',
      'Vincula el artículo a un producto del catálogo antes de incorporarlo.',
    )
  }

  /* ========================================
     FIND CATALOG PRODUCT
     ======================================== */

  const entry = findCatalogProduct(
    state,
    shoppingItem.productId,
  )

  if (!entry) {
    return mutationError(
      'PRODUCT_NOT_FOUND',
      'El producto no está disponible en el catálogo del hogar.',
    )
  }

  /* ========================================
     VALIDATE PRODUCT AVAILABILITY
     ======================================== */

  if (
    !isCatalogProductAvailable(
      entry,
      state.homeId,
    )
  ) {
    return mutationError(
      'PRODUCT_ARCHIVED',
      'No se puede incorporar una compra de un producto archivado.',
    )
  }

  /* ========================================
     FIND CURRENT INVENTORY PRODUCT
     ======================================== */

  const homeProduct =
    findHomeProductByProductId(
      state,
      entry.product.id,
    )

  if (!homeProduct) {
    return mutationError(
      'PURCHASE_REQUIRES_INVENTORY',
      'Añade primero el producto a tu despensa.',
    )
  }

  /* ========================================
     VALIDATE EXISTING INVENTORY LINK
     ======================================== */

  if (
    shoppingItem.homeProductId !== undefined &&
    shoppingItem.homeProductId !== homeProduct.id
  ) {
    return mutationError(
      'INVALID_SHOPPING_ITEM',
      'La vinculación del artículo con la despensa no es válida.',
    )
  }

  /* ========================================
     VALIDATE PRODUCT UNIT
     ======================================== */

  const expectedUnit = getProductUnitLabel(
    entry.product.unit,
    2,
  )

  const singularUnit = getProductUnitLabel(
    entry.product.unit,
    1,
  )

  const normalizedUnit =
    normalizeIdentity(shoppingItem.unit)

  const hasCompatibleUnit =
    normalizedUnit ===
      normalizeIdentity(expectedUnit) ||
    normalizedUnit ===
      normalizeIdentity(singularUnit)

  if (!hasCompatibleUnit) {
    return mutationError(
      'INVALID_SHOPPING_ITEM',
      'La unidad de compra no coincide con la unidad del producto.',
    )
  }

  /* ========================================
     VALIDATE APPLICATION IDENTIFIER
     ======================================== */

  if (
    !applicationId.trim() ||
    state.purchaseApplications.some(
      (application) =>
        application.id === applicationId,
    )
  ) {
    return mutationError(
      'INVALID_SHOPPING_ITEM',
      'El identificador de incorporación no es válido.',
    )
  }

  /* ========================================
     VALIDATE MOVEMENT APPLICATION LINK
     ======================================== */

  if (
    state.purchaseApplications.some(
      (application) =>
        application.stockMovementId === movementId,
    )
  ) {
    return mutationError(
      'INVALID_MOVEMENT',
      'El movimiento ya está asociado a otra incorporación.',
    )
  }

  /* ========================================
     APPLY INVENTORY ADJUSTMENT

     Reuse the inventory reducer to validate
     stock limits and register the movement.
     ======================================== */

  const inventoryResult = inventoryReducer(
    state,
    {
      type: 'inventory/adjust-stock',

      payload: {
        adjustment: {
          homeProductId: homeProduct.id,

          delta: shoppingItem.quantity,

          reason: 'purchase',
        },

        movementId,

        metadata,
      },
    },
  )

  /* ========================================
     PROPAGATE INVENTORY ERROR
     ======================================== */

  if (inventoryResult.status === 'error') {
    return inventoryResult
  }

  if (inventoryResult.status !== 'success') {
    return mutationError(
      'INVALID_MOVEMENT',
      'No se ha podido registrar la entrada de existencias.',
    )
  }

  /* ========================================
     CREATE PURCHASE APPLICATION
     ======================================== */

  const application: PurchaseApplication = {
    id: applicationId,

    homeId: state.homeId,

    shoppingItemId: shoppingItem.id,

    homeProductId: homeProduct.id,

    productId: entry.product.id,

    stockMovementId: movementId,

    quantity: shoppingItem.quantity,

    appliedAt: metadata.timestamp,

    appliedBy: metadata.userId,
  }

  /* ========================================
     RETURN ATOMIC STATE TRANSITION

     Inventory, stock history and purchase
     application are committed together.
     ======================================== */

  return mutationSuccess({
    ...inventoryResult.state,

    shoppingItems:
      inventoryResult.state.shoppingItems.map(
        (current) =>
          current.id === shoppingItem.id
            ? {
                ...current,

                homeProductId: homeProduct.id,
              }
            : current,
      ),

    purchaseApplications: [
      application,

      ...inventoryResult.state.purchaseApplications,
    ],
  })
}

/* ========================================
   PURCHASE REDUCER
   ======================================== */

export function purchaseReducer(
  state: HomeDataState,
  action: HomePurchaseAction,
): HomeMutationResult {
  switch (action.type) {
    case 'purchase/apply':
      return applyPurchase(
        state,
        action,
      )
  }
}
