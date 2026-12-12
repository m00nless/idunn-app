
export type ShoppingCategoryIcon =
  | 'milk'
  | 'egg'
  | 'apple'
  | 'carrot'
  | 'wheat'
  | 'bread'
  | 'package'

export interface ShoppingItemData {
  id: string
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
