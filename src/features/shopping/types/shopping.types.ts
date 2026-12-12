
export type ShoppingCategoryIcon =
  | 'milk'
  | 'egg'
  | 'apple'
  | 'carrot'
  | 'wheat'
  | 'bread'
  | 'package'

/* ========================================
   SHOPPING ITEM
   ======================================== */

export interface ShoppingItemData {
  id: string

  productId?: string
  homeProductId?: string

  name: string
  quantity: number
  unit: string
  category: string

  icon: ShoppingCategoryIcon

  purchased: boolean
}

export type ShoppingItemChanges = Pick<
  ShoppingItemData,
  'name' | 'quantity' | 'unit'
>

/* ========================================
   PRODUCT SOURCE
   ======================================== */

export type ShoppingProductSource =
  | 'inventory'
  | 'catalog'
  | 'custom'

/* ========================================
   CATALOG PRODUCT
   ======================================== */

export interface ShoppingCatalogProduct {
  id: string
  name: string
  category: string
  unit: string
  icon: ShoppingCategoryIcon

  inventory?: {
    id: string
    currentStock: number
    minimumStock: number
  }
}

/* ========================================
   NEW SHOPPING ITEM
   ======================================== */

export type NewShoppingItem = Omit<
  ShoppingItemData,
  'id' | 'purchased'
>

/* ========================================
   ADD ITEM RESULT
   ======================================== */

export type AddShoppingItemResult =
  | {
      status: 'added' | 'merged'
    }
  | {
      status: 'duplicate'
      item: ShoppingItemData
    }
  | {
      status: 'error'
      message: string
    }

/* ========================================
   SHOPPING FILTERS
   ======================================== */

export type ShoppingStatusFilter =
  | 'all'
  | 'pending'
  | 'completed'

export interface ShoppingFilterValues {
  query: string
  status: ShoppingStatusFilter
  category: string
}

/* ========================================
   SHOPPING COUNTS
   ======================================== */

export interface ShoppingCounts {
  total: number
  pending: number
  completed: number
}
