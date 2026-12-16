
import type {
  HomeProduct,
  StorageLocation,
} from '../../../../features/inventory/types/inventory.types'

import type {
  ShoppingItemData,
} from '../../../../features/shopping/types/shopping.types'

import {
  STORAGE_LOCATION_OPTIONS,
} from '../../../../features/inventory/constants/inventory.constants'

import type {
  HomeCatalogEntry,
  HomeDataState,
  HomeMutationErrorCode,
  HomeMutationResult,
  PurchaseApplication,
} from '../homeData.types'

/* ========================================
   IDUNN - HOME DATA UTILITIES
   ======================================== */

/* ========================================
   MUTATION SUCCESS
   ======================================== */

export function mutationSuccess(
  state: HomeDataState,
): HomeMutationResult {
  return {
    status: 'success',
    state,
  }
}

/* ========================================
   MUTATION ERROR
   ======================================== */

export function mutationError(
  code: HomeMutationErrorCode,
  message: string,
): HomeMutationResult {
  return {
    status: 'error',
    code,
    message,
  }
}

/* ========================================
   MUTATION DUPLICATE
   ======================================== */

export function mutationDuplicate(
  item: ShoppingItemData,
): HomeMutationResult {
  return {
    status: 'duplicate',

    item: {
      ...item,
    },
  }
}

/* ========================================
   FIND CATALOG PRODUCT
   ======================================== */

export function findCatalogProduct(
  state: HomeDataState,
  productId: string,
): HomeCatalogEntry | undefined {
  return state.catalog.find(
    ({ product }) =>
      product.id === productId &&
      (
        product.homeId === null ||
        product.homeId === state.homeId
      ),
  )
}

/* ========================================
   AVAILABLE CATALOG PRODUCT
   ======================================== */

export function isCatalogProductAvailable(
  entry: HomeCatalogEntry,
  homeId: string,
): boolean {
  return (
    entry.product.archivedAt === null &&
    (
      entry.product.homeId === null ||
      entry.product.homeId === homeId
    )
  )
}

/* ========================================
   FIND HOME PRODUCT BY ID
   ======================================== */

export function findHomeProduct(
  state: HomeDataState,
  homeProductId: string,
): HomeProduct | undefined {
  return state.homeProducts.find(
    (item) =>
      item.id === homeProductId &&
      item.homeId === state.homeId,
  )
}

/* ========================================
   FIND HOME PRODUCT BY CATALOG ID
   ======================================== */

export function findHomeProductByProductId(
  state: HomeDataState,
  productId: string,
): HomeProduct | undefined {
  return state.homeProducts.find(
    (item) =>
      item.productId === productId &&
      item.homeId === state.homeId,
  )
}

/* ========================================
   FIND SHOPPING ITEM
   ======================================== */

export function findShoppingItem(
  state: HomeDataState,
  shoppingItemId: string,
): ShoppingItemData | undefined {
  return state.shoppingItems.find(
    (item) =>
      item.id === shoppingItemId,
  )
}

/* ========================================
   FIND PURCHASE APPLICATION
   ======================================== */

export function findPurchaseApplication(
  state: HomeDataState,
  shoppingItemId: string,
): PurchaseApplication | undefined {
  return state.purchaseApplications.find(
    (application) =>
      application.homeId === state.homeId &&
      application.shoppingItemId === shoppingItemId,
  )
}

/* ========================================
   PURCHASE APPLICATION STATUS
   ======================================== */

export function isPurchaseApplied(
  state: HomeDataState,
  shoppingItemId: string,
): boolean {
  return (
    findPurchaseApplication(
      state,
      shoppingItemId,
    ) !== undefined
  )
}

/* ========================================
   VALIDATE STORAGE LOCATION
   ======================================== */

export function isValidStorageLocation(
  location: StorageLocation | null,
): boolean {
  return (
    location === null ||
    STORAGE_LOCATION_OPTIONS.includes(
      location,
    )
  )
}
