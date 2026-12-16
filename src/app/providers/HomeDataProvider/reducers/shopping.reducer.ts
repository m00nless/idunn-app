
import type {
  NewShoppingItem,
  ShoppingItemData,
} from '../../../../features/shopping/types/shopping.types'

import {
  findShoppingDuplicate,
  isValidShoppingQuantity,
} from '../../../../features/shopping/utils/shopping.utils'

import {
  getProductUnitLabel,
} from '../../../../shared/constants/product.constants'

import type {
  HomeDataState,
  HomeShoppingAction,
  HomeMutationResult,
} from '../homeData.types'

import {
  findCatalogProduct,
  findHomeProductByProductId,
  findShoppingItem,
  isCatalogProductAvailable,
  isPurchaseApplied,
  mutationSuccess,
  mutationError,
  mutationDuplicate,
} from './homeData.utils'

/* ========================================
   IDUNN - SHOPPING REDUCER
   ======================================== */

/* ========================================
   SHOPPING ACTION TYPES
   ======================================== */

type AddShoppingAction = Extract<
  HomeShoppingAction,
  { type: 'shopping/add' }
>

type ToggleShoppingAction = Extract<
  HomeShoppingAction,
  { type: 'shopping/toggle' }
>

type UpdateQuantityAction = Extract<
  HomeShoppingAction,
  { type: 'shopping/update-quantity' }
>

type EditShoppingAction = Extract<
  HomeShoppingAction,
  { type: 'shopping/edit' }
>

type RemoveShoppingAction = Extract<
  HomeShoppingAction,
  { type: 'shopping/remove' }
>

/* ========================================
   NORMALIZED SHOPPING ITEM RESULT
   ======================================== */

type NormalizeShoppingItemResult =
  | {
      status: 'valid'
      item: NewShoppingItem
    }
  | Extract<
      HomeMutationResult,
      { status: 'error' }
    >

/* ========================================
   NORMALIZE SHOPPING ITEM

   Linked products use canonical catalog
   information instead of form values.
   ======================================== */

function normalizeShoppingItem(
  state: HomeDataState,
  draft: NewShoppingItem,
): NormalizeShoppingItemResult {
  /* VALIDATE QUANTITY */

  if (!isValidShoppingQuantity(draft.quantity)) {
    return {
      status: 'error',
      code: 'INVALID_QUANTITY',
      message: 'Introduce una cantidad entera positiva.',
    }
  }

  /* LINKED CATALOG PRODUCT */

  if (draft.productId !== undefined) {
    const entry = findCatalogProduct(
      state,
      draft.productId,
    )

    if (!entry) {
      return {
        status: 'error',
        code: 'PRODUCT_NOT_FOUND',
        message:
          'El producto ya no está disponible en el catálogo.',
      }
    }

    if (
      !isCatalogProductAvailable(
        entry,
        state.homeId,
      )
    ) {
      return {
        status: 'error',
        code: 'PRODUCT_ARCHIVED',
        message:
          'No se puede añadir un producto archivado.',
      }
    }

    const { product } = entry

    const inventory =
      findHomeProductByProductId(
        state,
        product.id,
      )

    const category = state.categories.find(
      (candidate) =>
        candidate.id === product.categoryId,
    )

    return {
      status: 'valid',

      item: {
        productId: product.id,

        name: product.name,

        quantity: draft.quantity,

        unit: getProductUnitLabel(
          product.unit,
          2,
        ),

        category:
          category?.name ?? 'Sin categoría',

        icon: entry.icon,

        ...(inventory
          ? {
              homeProductId: inventory.id,
            }
          : {}),
      },
    }
  }

  /* PREVENT INVALID INVENTORY LINKS */

  if (draft.homeProductId !== undefined) {
    return {
      status: 'error',
      code: 'INVALID_SHOPPING_ITEM',
      message:
        'La vinculación con el inventario no es válida.',
    }
  }

  /* CUSTOM SHOPPING ITEM */

  const name = draft.name.trim()
  const unit = draft.unit.trim()

  if (!name || !unit) {
    return {
      status: 'error',
      code: 'INVALID_SHOPPING_ITEM',
      message:
        'Introduce un nombre y una unidad válidos.',
    }
  }

  return {
    status: 'valid',

    item: {
      name,

      quantity: draft.quantity,

      unit,

      category:
        draft.category.trim() || 'Sin categoría',

      icon: draft.icon,
    },
  }
}

/* ========================================
   ADD SHOPPING ITEM
   ======================================== */

function addShoppingItem(
  state: HomeDataState,
  action: AddShoppingAction,
): HomeMutationResult {
  const {
    item,
    itemId,
    mergeId,
  } = action.payload

  /* NORMALIZE ITEM */

  const normalized = normalizeShoppingItem(
    state,
    item,
  )

  if (normalized.status === 'error') {
    return normalized
  }

  const candidate = normalized.item

  /* FIND PENDING DUPLICATE */

  const duplicate = findShoppingDuplicate(
    state.shoppingItems,
    candidate,
  )

  /* MERGE EXISTING ITEM */

  if (duplicate) {
    if (
      mergeId !== undefined &&
      mergeId !== duplicate.id
    ) {
      return mutationError(
        'STALE_CONFIRMATION',
        'El artículo ha cambiado. Revisa la selección.',
      )
    }

    if (mergeId === undefined) {
      return mutationDuplicate(duplicate)
    }

    /* PROTECT APPLIED PURCHASES */

    if (isPurchaseApplied(state, duplicate.id)) {
      return mutationError(
        'PURCHASE_ALREADY_APPLIED',
        'La compra ya se ha incorporado a la despensa.',
      )
    }

    /* VALIDATE MERGED QUANTITY */

    const nextQuantity =
      duplicate.quantity +
      candidate.quantity

    if (!isValidShoppingQuantity(nextQuantity)) {
      return mutationError(
        'INVALID_QUANTITY',
        'La cantidad total supera el máximo permitido.',
      )
    }

    return mutationSuccess({
      ...state,

      shoppingItems: state.shoppingItems.map(
        (current) =>
          current.id === duplicate.id
            ? {
                ...candidate,

                id: current.id,

                quantity: nextQuantity,

                purchased: false,
              }
            : current,
      ),
    })
  }

  /* REJECT STALE CONFIRMATION */

  if (mergeId !== undefined) {
    return mutationError(
      'STALE_CONFIRMATION',
      'El artículo ha cambiado. Revisa la selección.',
    )
  }

  /* VALIDATE NEW ITEM IDENTIFIER */

  if (
    !itemId.trim() ||
    state.shoppingItems.some(
      (current) => current.id === itemId,
    ) ||
    isPurchaseApplied(state, itemId)
  ) {
    return mutationError(
      'INVALID_SHOPPING_ITEM',
      'El identificador del artículo no es válido.',
    )
  }

  /* CREATE SHOPPING ITEM */

  const newItem: ShoppingItemData = {
    ...candidate,

    id: itemId,

    purchased: false,
  }

  return mutationSuccess({
    ...state,

    shoppingItems: [
      newItem,
      ...state.shoppingItems,
    ],
  })
}

/* ========================================
   TOGGLE PURCHASED STATUS
   ======================================== */

function toggleShoppingItem(
  state: HomeDataState,
  action: ToggleShoppingAction,
): HomeMutationResult {
  const {
    itemId,
    purchased,
  } = action.payload

  const target = findShoppingItem(
    state,
    itemId,
  )

  if (!target) {
    return mutationError(
      'SHOPPING_ITEM_NOT_FOUND',
      'El artículo ya no está disponible.',
    )
  }

  /* PROTECT INCORPORATED PURCHASE */

  if (
    !purchased &&
    isPurchaseApplied(state, itemId)
  ) {
    return mutationError(
      'PURCHASE_ALREADY_APPLIED',
      'No se puede desmarcar una compra incorporada a la despensa.',
    )
  }

  /* NO CHANGES */

  if (target.purchased === purchased) {
    return mutationSuccess(state)
  }

  /* PREVENT DUPLICATE PENDING ITEMS */

  if (!purchased) {
    const duplicate = findShoppingDuplicate(
      state.shoppingItems,
      target,
      itemId,
    )

    if (duplicate) {
      return mutationError(
        'SHOPPING_ITEM_DUPLICATE',
        `Ya tienes ${target.name} pendiente. ` +
          'No se ha cambiado el artículo comprado.',
      )
    }
  }

  /* UPDATE PURCHASED STATUS ONLY */

  return mutationSuccess({
    ...state,

    shoppingItems: state.shoppingItems.map(
      (current) =>
        current.id === itemId
          ? {
              ...current,

              purchased,
            }
          : current,
    ),
  })
}

/* ========================================
   UPDATE SHOPPING QUANTITY
   ======================================== */

function updateShoppingQuantity(
  state: HomeDataState,
  action: UpdateQuantityAction,
): HomeMutationResult {
  const {
    itemId,
    quantity,
  } = action.payload

  const target = findShoppingItem(
    state,
    itemId,
  )

  if (!target) {
    return mutationError(
      'SHOPPING_ITEM_NOT_FOUND',
      'El artículo ya no está disponible.',
    )
  }

  /* PROTECT INCORPORATED PURCHASE */

  if (isPurchaseApplied(state, itemId)) {
    return mutationError(
      'PURCHASE_ALREADY_APPLIED',
      'No se puede modificar una compra incorporada.',
    )
  }

  /* PROTECT PURCHASED ITEM */

  if (target.purchased) {
    return mutationError(
      'SHOPPING_ITEM_PURCHASED',
      'Desmarca el artículo antes de modificar su cantidad.',
    )
  }

  /* VALIDATE QUANTITY */

  if (!isValidShoppingQuantity(quantity)) {
    return mutationError(
      'INVALID_QUANTITY',
      'Introduce una cantidad entera positiva.',
    )
  }

  /* NO CHANGES */

  if (target.quantity === quantity) {
    return mutationSuccess(state)
  }

  return mutationSuccess({
    ...state,

    shoppingItems: state.shoppingItems.map(
      (current) =>
        current.id === itemId
          ? {
              ...current,

              quantity,
            }
          : current,
    ),
  })
}

/* ========================================
   EDIT SHOPPING ITEM
   ======================================== */

function editShoppingItem(
  state: HomeDataState,
  action: EditShoppingAction,
): HomeMutationResult {
  const {
    itemId,
    changes,
  } = action.payload

  const target = findShoppingItem(
    state,
    itemId,
  )

  if (!target) {
    return mutationError(
      'SHOPPING_ITEM_NOT_FOUND',
      'El artículo ya no está disponible.',
    )
  }

  /* PROTECT INCORPORATED PURCHASE */

  if (isPurchaseApplied(state, itemId)) {
    return mutationError(
      'PURCHASE_ALREADY_APPLIED',
      'No se puede editar una compra incorporada.',
    )
  }

  /* PROTECT PURCHASED ITEM */

  if (target.purchased) {
    return mutationError(
      'SHOPPING_ITEM_PURCHASED',
      'Desmarca el artículo antes de editarlo.',
    )
  }

  /* PRESERVE LINKED PRODUCT IDENTITY */

  const isLinked =
    target.productId !== undefined ||
    target.homeProductId !== undefined

  const draft: NewShoppingItem = {
    ...target,

    name: isLinked
      ? target.name
      : changes.name,

    unit: isLinked
      ? target.unit
      : changes.unit,

    quantity: changes.quantity,
  }

  /* NORMALIZE EDITED ITEM */

  const normalized = normalizeShoppingItem(
    state,
    draft,
  )

  if (normalized.status === 'error') {
    return normalized
  }

  const candidate = normalized.item

  /* PREVENT DUPLICATES */

  const duplicate = findShoppingDuplicate(
    state.shoppingItems,
    candidate,
    itemId,
  )

  if (duplicate) {
    return mutationError(
      'SHOPPING_ITEM_DUPLICATE',
      'Ya existe un artículo pendiente con ese producto o nombre y unidad.',
    )
  }

  /* DETECT CHANGES */

  const hasChanges =
    target.name !== candidate.name ||
    target.unit !== candidate.unit ||
    target.quantity !== candidate.quantity ||
    target.category !== candidate.category ||
    target.icon !== candidate.icon ||
    target.productId !== candidate.productId ||
    target.homeProductId !== candidate.homeProductId

  if (!hasChanges) {
    return mutationSuccess(state)
  }

  /* APPLY EDITED ITEM */

  return mutationSuccess({
    ...state,

    shoppingItems: state.shoppingItems.map(
      (current) =>
        current.id === itemId
          ? {
              ...candidate,

              id: current.id,

              purchased: false,
            }
          : current,
    ),
  })
}

/* ========================================
   REMOVE SHOPPING ITEM
   ======================================== */

function removeShoppingItem(
  state: HomeDataState,
  action: RemoveShoppingAction,
): HomeMutationResult {
  const { itemId } = action.payload

  const target = findShoppingItem(
    state,
    itemId,
  )

  if (!target) {
    return mutationError(
      'SHOPPING_ITEM_NOT_FOUND',
      'El artículo ya no está disponible.',
    )
  }

  /* PROTECT INCORPORATED PURCHASE */

  if (isPurchaseApplied(state, itemId)) {
    return mutationError(
      'PURCHASE_ALREADY_APPLIED',
      'No se puede eliminar una compra incorporada a la despensa.',
    )
  }

  return mutationSuccess({
    ...state,

    shoppingItems: state.shoppingItems.filter(
      (current) =>
        current.id !== itemId,
    ),
  })
}

/* ========================================
   SHOPPING REDUCER
   ======================================== */

export function shoppingReducer(
  state: HomeDataState,
  action: HomeShoppingAction,
): HomeMutationResult {
  switch (action.type) {
    case 'shopping/add':
      return addShoppingItem(
        state,
        action,
      )

    case 'shopping/toggle':
      return toggleShoppingItem(
        state,
        action,
      )

    case 'shopping/update-quantity':
      return updateShoppingQuantity(
        state,
        action,
      )

    case 'shopping/edit':
      return editShoppingItem(
        state,
        action,
      )

    case 'shopping/remove':
      return removeShoppingItem(
        state,
        action,
      )
  }
}
