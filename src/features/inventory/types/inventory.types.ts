
import type {
  CatalogProduct,
  ProductIcon,
} from '../../../shared/types/product.types'

/* ========================================
   STORAGE LOCATION

   PostgreSQL ENUM: storage_location
   ======================================== */

export type StorageLocation =
  | 'fridge'
  | 'freezer'
  | 'pantry'
  | 'other'

/* ========================================
   STOCK MOVEMENT REASON

   PostgreSQL ENUM: stock_movement_reason
   ======================================== */

export type StockMovementReason =
  | 'initial'
  | 'manual'
  | 'purchase'
  | 'consumption'
  | 'adjustment'

/* ========================================
   HOME PRODUCT

   Represents home_products.
   ======================================== */

export interface HomeProduct {
  id: string

  homeId: string
  productId: string

  stock: number
  minStock: number

  location: StorageLocation | null

  createdBy: string | null
  updatedAt: string
}

/* ========================================
   INVENTORY ITEM

   Frontend read model.
   ======================================== */

export interface InventoryItemData
  extends HomeProduct {
  product: CatalogProduct

  categoryName: string | null

  icon: ProductIcon
}

/* ========================================
   STOCK STATUS

   Frontend presentation state.
   ======================================== */

export type InventoryStockStatus =
  | 'empty'
  | 'low'
  | 'sufficient'

/* ========================================
   STOCK MOVEMENT

   Represents stock_movements.
   ======================================== */

export interface StockMovement {
  id: string

  homeProductId: string

  delta: number
  stockAfter: number

  reason: StockMovementReason

  userId: string | null
  createdAt: string
}

/* ========================================
   CREATE INVENTORY PRODUCT
   ======================================== */

export interface NewInventoryProduct {
  productId: string

  stock: number
  minStock: number

  location: StorageLocation | null
}

/* ========================================
   UPDATE INVENTORY SETTINGS
   ======================================== */

export type InventoryItemChanges = Pick<
  HomeProduct,
  'minStock' | 'location'
>

/* ========================================
   STOCK ADJUSTMENT
   ======================================== */

export interface StockAdjustment {
  homeProductId: string

  delta: number

  reason: Exclude<
    StockMovementReason,
    'initial'
  >
}

/* ========================================
   INVENTORY FILTERS
   ======================================== */

export type InventoryStockFilter =
  | 'all'
  | 'low'
  | 'empty'
  | 'sufficient'

export type InventoryLocationFilter =
  | 'all'
  | 'unassigned'
  | StorageLocation

export type InventoryCategoryFilter =
  | { kind: 'all' }
  | { kind: 'unassigned' }
  | { kind: 'category'; categoryId: string }

export interface InventoryFilterValues {
  query: string

  location: InventoryLocationFilter

  stock: InventoryStockFilter

  category: InventoryCategoryFilter
}

/* ========================================
   INVENTORY COUNTS
   ======================================== */

export interface InventoryCounts {
  total: number
  lowStock: number
  empty: number
  sufficient: number
}

/* ========================================
   INVENTORY VIEW
   ======================================== */

export type InventoryViewMode =
  | 'grid'
  | 'list'
