
import type {
  HomeProduct,
  StockMovement,
} from '../../../../features/inventory/types/inventory.types'

import {
  calculateStockAdjustment,
  isValidInventoryStock,
} from '../../../../features/inventory/utils/inventory.utils'

import type {
  HomeDataState,
  HomeInventoryAction,
  HomeMutationResult,
} from '../homeData.types'

import {
  findCatalogProduct,
  findHomeProduct,
  findHomeProductByProductId,
  isCatalogProductAvailable,
  isValidStorageLocation,
  mutationError,
  mutationSuccess,
} from './homeData.utils'

/* ========================================
   IDUNN - INVENTORY REDUCER
   ======================================== */

/* ========================================
   INVENTORY ACTION TYPES
   ======================================== */

type AddInventoryAction = Extract<
  HomeInventoryAction,
  { type: 'inventory/add' }
>

type EditInventoryAction = Extract<
  HomeInventoryAction,
  { type: 'inventory/edit' }
>

type AdjustStockAction = Extract<
  HomeInventoryAction,
  { type: 'inventory/adjust-stock' }
>

/* ========================================
   ADD INVENTORY PRODUCT
   ======================================== */

function addInventoryProduct(
  state: HomeDataState,
  action: AddInventoryAction,
): HomeMutationResult {
  const {
    values,
    homeProductId,
    movementId,
    metadata,
  } = action.payload

  /* VALIDATE CATALOG PRODUCT */

  const entry = findCatalogProduct(
    state,
    values.productId,
  )

  if (!entry) {
    return mutationError(
      'PRODUCT_NOT_FOUND',
      'El producto no está disponible en el catálogo del hogar.',
    )
  }

  if (
    !isCatalogProductAvailable(
      entry,
      state.homeId,
    )
  ) {
    return mutationError(
      'PRODUCT_ARCHIVED',
      'No se puede incorporar un producto archivado.',
    )
  }

  /* PREVENT DUPLICATE INVENTORY */

  const existingProduct =
    findHomeProductByProductId(
      state,
      values.productId,
    )

  if (existingProduct) {
    return mutationError(
      'INVENTORY_DUPLICATE',
      'Este producto ya existe en tu despensa.',
    )
  }

  if (
    !homeProductId.trim() ||
    state.homeProducts.some(
      (item) => item.id === homeProductId,
    )
  ) {
    return mutationError(
      'INVALID_PRODUCT',
      'El identificador de inventario no es válido.',
    )
  }

  /* VALIDATE INITIAL STOCK */

  if (!isValidInventoryStock(values.stock)) {
    return mutationError(
      'INVALID_STOCK',
      'El stock inicial no es válido.',
    )
  }

  /* VALIDATE MINIMUM STOCK */

  if (!isValidInventoryStock(values.minStock)) {
    return mutationError(
      'INVALID_MINIMUM_STOCK',
      'El stock mínimo no es válido.',
    )
  }

  /* VALIDATE LOCATION */

  if (!isValidStorageLocation(values.location)) {
    return mutationError(
      'INVALID_LOCATION',
      'Selecciona una ubicación válida.',
    )
  }

  /* VALIDATE MOVEMENT IDENTIFIER */

  if (
    values.stock > 0 &&
    (
      !movementId.trim() ||
      state.stockMovements.some(
        (movement) => movement.id === movementId,
      )
    )
  ) {
    return mutationError(
      'INVALID_MOVEMENT',
      'El identificador del movimiento no es válido.',
    )
  }

  /* CREATE INVENTORY PRODUCT */

  const newItem: HomeProduct = {
    id: homeProductId,

    homeId: state.homeId,

    productId: entry.product.id,

    stock: values.stock,

    minStock: values.minStock,

    location: values.location,

    createdBy: metadata.userId,

    updatedAt: metadata.timestamp,
  }

  /* CREATE INITIAL MOVEMENT */

  const initialMovement: StockMovement | null =
    values.stock > 0
      ? {
          id: movementId,

          homeProductId: newItem.id,

          delta: values.stock,

          stockAfter: values.stock,

          reason: 'initial',

          userId: metadata.userId,

          createdAt: metadata.timestamp,
        }
      : null

  /* RETURN UPDATED STATE */

  return mutationSuccess({
    ...state,

    homeProducts: [
      newItem,
      ...state.homeProducts,
    ],

    stockMovements: initialMovement
      ? [
          initialMovement,
          ...state.stockMovements,
        ]
      : state.stockMovements,
  })
}

/* ========================================
   EDIT INVENTORY PRODUCT
   ======================================== */

function editInventoryProduct(
  state: HomeDataState,
  action: EditInventoryAction,
): HomeMutationResult {
  const {
    homeProductId,
    changes,
    metadata,
  } = action.payload

  /* FIND INVENTORY PRODUCT */

  const item = findHomeProduct(
    state,
    homeProductId,
  )

  if (!item) {
    return mutationError(
      'INVENTORY_NOT_FOUND',
      'El producto ya no está disponible.',
    )
  }

  /* VALIDATE CATALOG PRODUCT */

  const entry = findCatalogProduct(
    state,
    item.productId,
  )

  if (!entry) {
    return mutationError(
      'PRODUCT_NOT_FOUND',
      'El producto no está disponible en el catálogo.',
    )
  }

  if (
    !isCatalogProductAvailable(
      entry,
      state.homeId,
    )
  ) {
    return mutationError(
      'PRODUCT_ARCHIVED',
      'No se puede modificar un producto archivado.',
    )
  }

  /* VALIDATE MINIMUM STOCK */

  if (!isValidInventoryStock(changes.minStock)) {
    return mutationError(
      'INVALID_MINIMUM_STOCK',
      'El stock mínimo no es válido.',
    )
  }

  /* VALIDATE LOCATION */

  if (!isValidStorageLocation(changes.location)) {
    return mutationError(
      'INVALID_LOCATION',
      'La ubicación seleccionada no es válida.',
    )
  }

  /* DETECT CHANGES */

  const hasChanges =
    item.minStock !== changes.minStock ||
    item.location !== changes.location

  if (!hasChanges) {
    return mutationSuccess(state)
  }

  /* UPDATE INVENTORY SETTINGS */

  return mutationSuccess({
    ...state,

    homeProducts: state.homeProducts.map(
      (current) =>
        current.id === item.id &&
        current.homeId === state.homeId
          ? {
              ...current,

              minStock: changes.minStock,

              location: changes.location,

              updatedAt: metadata.timestamp,
            }
          : current,
    ),
  })
}

/* ========================================
   ADJUST INVENTORY STOCK
   ======================================== */

function adjustInventoryStock(
  state: HomeDataState,
  action: AdjustStockAction,
): HomeMutationResult {
  const {
    adjustment,
    movementId,
    metadata,
  } = action.payload

  /* FIND INVENTORY PRODUCT */

  const item = findHomeProduct(
    state,
    adjustment.homeProductId,
  )

  if (!item) {
    return mutationError(
      'INVENTORY_NOT_FOUND',
      'El producto ya no está disponible.',
    )
  }

  /* VALIDATE CATALOG PRODUCT */

  const entry = findCatalogProduct(
    state,
    item.productId,
  )

  if (!entry) {
    return mutationError(
      'PRODUCT_NOT_FOUND',
      'El producto no está disponible en el catálogo.',
    )
  }

  if (
    !isCatalogProductAvailable(
      entry,
      state.homeId,
    )
  ) {
    return mutationError(
      'PRODUCT_ARCHIVED',
      'No se puede modificar un producto archivado.',
    )
  }

  /* VALIDATE MOVEMENT REASON */

  switch (adjustment.reason) {
    case 'manual':
    case 'adjustment':
      break

    case 'purchase':
      if (adjustment.delta <= 0) {
        return mutationError(
          'INVALID_MOVEMENT',
          'Una compra debe aumentar las existencias.',
        )
      }

      break

    case 'consumption':
      if (adjustment.delta >= 0) {
        return mutationError(
          'INVALID_MOVEMENT',
          'Un consumo debe reducir las existencias.',
        )
      }

      break

    default:
      return mutationError(
        'INVALID_MOVEMENT',
        'El motivo del movimiento no es válido.',
      )
  }

  /* VALIDATE MOVEMENT IDENTIFIER */

  if (
    !movementId.trim() ||
    state.stockMovements.some(
      (movement) => movement.id === movementId,
    )
  ) {
    return mutationError(
      'INVALID_MOVEMENT',
      'El identificador del movimiento no es válido.',
    )
  }

  /* CALCULATE RESULTING STOCK */

  const result = calculateStockAdjustment(
    item,
    adjustment,
  )

  if (result.status === 'error') {
    return mutationError(
      'INVALID_STOCK',
      result.message,
    )
  }

  /* CREATE STOCK MOVEMENT */

  const movement: StockMovement = {
    id: movementId,

    homeProductId: item.id,

    delta: adjustment.delta,

    stockAfter: result.stockAfter,

    reason: adjustment.reason,

    userId: metadata.userId,

    createdAt: metadata.timestamp,
  }

  /* UPDATE STOCK AND HISTORY ATOMICALLY */

  return mutationSuccess({
    ...state,

    homeProducts: state.homeProducts.map(
      (current) =>
        current.id === item.id &&
        current.homeId === state.homeId
          ? {
              ...current,

              stock: result.stockAfter,

              updatedAt: metadata.timestamp,
            }
          : current,
    ),

    stockMovements: [
      movement,
      ...state.stockMovements,
    ],
  })
}

/* ========================================
   INVENTORY REDUCER
   ======================================== */

export function inventoryReducer(
  state: HomeDataState,
  action: HomeInventoryAction,
): HomeMutationResult {
  switch (action.type) {
    case 'inventory/add':
      return addInventoryProduct(
        state,
        action,
      )

    case 'inventory/edit':
      return editInventoryProduct(
        state,
        action,
      )

    case 'inventory/adjust-stock':
      return adjustInventoryStock(
        state,
        action,
      )
  }
}
