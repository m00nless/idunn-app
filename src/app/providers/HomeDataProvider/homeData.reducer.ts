
import type {
  HomeDataAction,
  HomeDataState,
  HomeLifecycleAction,
  HomeMutationResult,
} from './homeData.types'

import {
  mutationError,
  mutationSuccess,
} from './reducers/homeData.utils'

import {
  inventoryReducer,
} from './reducers/inventory.reducer'

import {
  shoppingReducer,
} from './reducers/shopping.reducer'

import {
  purchaseReducer,
} from './reducers/purchase.reducer'

/* ========================================
   IDUNN - HOME DATA REDUCER
   ======================================== */

/* ========================================
   CLONE HOME DATA STATE

   Creates an independent copy of the
   household state and its entities.
   ======================================== */

export function cloneHomeDataState(
  state: HomeDataState,
): HomeDataState {
  return {
    homeId: state.homeId,

    catalog: state.catalog.map(
      (entry) => ({
        ...entry,

        product: {
          ...entry.product,
        },
      }),
    ),

    categories: state.categories.map(
      (category) => ({
        ...category,
      }),
    ),

    homeProducts: state.homeProducts.map(
      (item) => ({
        ...item,
      }),
    ),

    stockMovements: state.stockMovements.map(
      (movement) => ({
        ...movement,
      }),
    ),

    shoppingItems: state.shoppingItems.map(
      (item) => ({
        ...item,
      }),
    ),

    purchaseApplications:
      state.purchaseApplications.map(
        (application) => ({
          ...application,
        }),
      ),

    demoVersion: state.demoVersion,
  }
}

/* ========================================
   RESET HOME DATA

   Restores the initial demonstration
   state without changing the active home.
   ======================================== */

function resetHomeData(
  state: HomeDataState,
  action: HomeLifecycleAction,
): HomeMutationResult {
  const { initialState } = action.payload

  /* VALIDATE ACTIVE HOME */

  if (
    initialState.homeId !== state.homeId
  ) {
    return mutationError(
      'INVALID_HOME',
      'No se puede reiniciar el estado de otro hogar.',
    )
  }

  /* VALIDATE INVENTORY OWNERSHIP */

  const hasInvalidInventory =
    initialState.homeProducts.some(
      (item) =>
        item.homeId !== state.homeId,
    )

  if (hasInvalidInventory) {
    return mutationError(
      'INVALID_HOME',
      'El inventario inicial contiene productos de otro hogar.',
    )
  }

  /* VALIDATE CATALOG OWNERSHIP */

  const hasInvalidCatalog =
    initialState.catalog.some(
      ({ product }) =>
        product.homeId !== null &&
        product.homeId !== state.homeId,
    )

  if (hasInvalidCatalog) {
    return mutationError(
      'INVALID_HOME',
      'El catálogo inicial contiene productos privados de otro hogar.',
    )
  }

  /* VALIDATE PURCHASE OWNERSHIP */

  const hasInvalidApplications =
    initialState.purchaseApplications.some(
      (application) =>
        application.homeId !== state.homeId,
    )

  if (hasInvalidApplications) {
    return mutationError(
      'INVALID_HOME',
      'El estado inicial contiene compras de otro hogar.',
    )
  }

  /* VALIDATE MOVEMENT OWNERSHIP */

  const homeProductIds = new Set(
    initialState.homeProducts.map(
      (item) => item.id,
    ),
  )

  const hasInvalidMovements =
    initialState.stockMovements.some(
      (movement) =>
        !homeProductIds.has(
          movement.homeProductId,
        ),
    )

  if (hasInvalidMovements) {
    return mutationError(
      'INVALID_HOME',
      'El historial inicial contiene movimientos no vinculados al hogar.',
    )
  }

  /* RESTORE INITIAL STATE */

  const restoredState =
    cloneHomeDataState(initialState)

  return mutationSuccess({
    ...restoredState,

    demoVersion: state.demoVersion + 1,
  })
}

/* ========================================
   APPLY HOME DATA ACTION

   Pure transition function.

   Returns the complete operation result
   without mutating the received state.
   ======================================== */

export function applyHomeDataAction(
  state: HomeDataState,
  action: HomeDataAction,
): HomeMutationResult {
  switch (action.type) {
    /* ====================================
       INVENTORY ACTIONS
       ==================================== */

    case 'inventory/add':
    case 'inventory/edit':
    case 'inventory/adjust-stock':
      return inventoryReducer(
        state,
        action,
      )

    /* ====================================
       SHOPPING ACTIONS
       ==================================== */

    case 'shopping/add':
    case 'shopping/toggle':
    case 'shopping/update-quantity':
    case 'shopping/edit':
    case 'shopping/remove':
      return shoppingReducer(
        state,
        action,
      )

    /* ====================================
       PURCHASE APPLICATION ACTIONS
       ==================================== */

    case 'purchase/apply':
      return purchaseReducer(
        state,
        action,
      )

    /* ====================================
       HOME LIFECYCLE ACTIONS
       ==================================== */

    case 'home/reset':
      return resetHomeData(
        state,
        action,
      )
  }
}

/* ========================================
   REACT REDUCER ADAPTER

   Successful operations return the next
   state. Rejected operations preserve
   the original state reference.
   ======================================== */

export function homeDataReducer(
  state: HomeDataState,
  action: HomeDataAction,
): HomeDataState {
  const result = applyHomeDataAction(
    state,
    action,
  )

  if (result.status === 'success') {
    return result.state
  }

  return state
}
