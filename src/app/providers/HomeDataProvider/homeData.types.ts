
import type {
  CatalogProduct,
  ProductCategory,
  ProductIcon,
} from '../../../shared/types/product.types'

import type {
  HomeProduct,
  InventoryItemChanges,
  NewInventoryProduct,
  StockAdjustment,
  StockMovement,
} from '../../../features/inventory/types/inventory.types'

import type {
  ShoppingItemData,
  ShoppingItemChanges,
  NewShoppingItem,
} from '../../../features/shopping/types/shopping.types'

/* ========================================
   IDUNN - HOME DATA TYPES
   ======================================== */

/* ========================================
   HOME CATALOG ENTRY

   Canonical product and presentation data.
   ======================================== */

export interface HomeCatalogEntry {
  product: CatalogProduct
  icon: ProductIcon
}

/* ========================================
   PURCHASE APPLICATION

   Records a shopping item incorporated
   into household inventory.
   ======================================== */

export interface PurchaseApplication {
  id: string

  homeId: string

  shoppingItemId: string

  homeProductId: string

  productId: string

  stockMovementId: string

  quantity: number

  appliedAt: string

  appliedBy: string | null
}

/* ========================================
   HOME DATA STATE
   ======================================== */

export interface HomeDataState {
  homeId: string

  catalog: readonly HomeCatalogEntry[]

  categories: readonly ProductCategory[]

  homeProducts: readonly HomeProduct[]

  stockMovements: readonly StockMovement[]

  shoppingItems: readonly ShoppingItemData[]

  purchaseApplications:
    readonly PurchaseApplication[]

  demoVersion: number
}

/* ========================================
   MUTATION METADATA

   Generated outside the reducer.
   ======================================== */

export interface HomeMutationMetadata {
  timestamp: string

  userId: string | null
}

/* ========================================
   INVENTORY ACTIONS
   ======================================== */

export type HomeInventoryAction =
  | {
      type: 'inventory/add'

      payload: {
        values: NewInventoryProduct

        homeProductId: string

        movementId: string

        metadata: HomeMutationMetadata
      }
    }

  | {
      type: 'inventory/edit'

      payload: {
        homeProductId: string

        changes: InventoryItemChanges

        metadata: HomeMutationMetadata
      }
    }

  | {
      type: 'inventory/adjust-stock'

      payload: {
        adjustment: StockAdjustment

        movementId: string

        metadata: HomeMutationMetadata
      }
    }

/* ========================================
   SHOPPING ACTIONS
   ======================================== */

export type HomeShoppingAction =
  | {
      type: 'shopping/add'

      payload: {
        item: NewShoppingItem

        itemId: string

        mergeId?: string
      }
    }

  | {
      type: 'shopping/toggle'

      payload: {
        itemId: string

        purchased: boolean
      }
    }

  | {
      type: 'shopping/update-quantity'

      payload: {
        itemId: string

        quantity: number
      }
    }

  | {
      type: 'shopping/edit'

      payload: {
        itemId: string

        changes: ShoppingItemChanges
      }
    }

  | {
      type: 'shopping/remove'

      payload: {
        itemId: string
      }
    }

/* ========================================
   PURCHASE APPLICATION ACTIONS
   ======================================== */

export type HomePurchaseAction = {
  type: 'purchase/apply'

  payload: {
    shoppingItemId: string

    applicationId: string

    movementId: string

    metadata: HomeMutationMetadata
  }
}

/* ========================================
   HOME LIFECYCLE ACTIONS
   ======================================== */

export type HomeLifecycleAction = {
  type: 'home/reset'

  payload: {
    initialState: HomeDataState
  }
}

/* ========================================
   HOME DATA ACTION
   ======================================== */

export type HomeDataAction =
  | HomeInventoryAction
  | HomeShoppingAction
  | HomePurchaseAction
  | HomeLifecycleAction

/* ========================================
   HOME MUTATION ERROR CODES
   ======================================== */

export type HomeMutationErrorCode =
  | 'INVALID_HOME'
  | 'INVALID_PRODUCT'
  | 'PRODUCT_NOT_FOUND'
  | 'PRODUCT_ARCHIVED'
  | 'INVENTORY_NOT_FOUND'
  | 'INVENTORY_DUPLICATE'
  | 'INVALID_STOCK'
  | 'INVALID_MINIMUM_STOCK'
  | 'INVALID_LOCATION'
  | 'INVALID_MOVEMENT'
  | 'INVALID_QUANTITY'
  | 'INVALID_SHOPPING_ITEM'
  | 'SHOPPING_ITEM_NOT_FOUND'
  | 'SHOPPING_ITEM_DUPLICATE'
  | 'SHOPPING_ITEM_PURCHASED'
  | 'SHOPPING_ITEM_NOT_PURCHASED'
  | 'STALE_CONFIRMATION'
  | 'PURCHASE_ALREADY_APPLIED'
  | 'PURCHASE_NOT_LINKED'
  | 'PURCHASE_REQUIRES_INVENTORY'

/* ========================================
   HOME MUTATION RESULT
   ======================================== */

export type HomeMutationResult =
  | {
      status: 'success'

      state: HomeDataState
    }

  | {
      status: 'duplicate'

      item: ShoppingItemData
    }

  | {
      status: 'error'

      code: HomeMutationErrorCode

      message: string
    }
