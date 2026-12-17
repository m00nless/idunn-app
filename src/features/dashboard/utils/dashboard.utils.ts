import type {
  DashboardProduct,
} from '../types/dashboard.types'

import {
  isInventoryLowStock,
  getInventoryStockPercentage,
} from '../../inventory/utils/inventory.utils'

/* ========================================
   STOCK VALUES
   ======================================== */

type StockValues = Pick<
  DashboardProduct,
  'currentStock' | 'minimumStock'
>

/* ========================================
   LOW STOCK
   ======================================== */

export function isLowStock(
  product: StockValues,
): boolean {
  return isInventoryLowStock({
    stock: product.currentStock,
    minStock: product.minimumStock,
  })
}

/* ========================================
   STOCK PERCENTAGE
   ======================================== */

export function getStockPercentage(
  product: StockValues,
): number {
  return getInventoryStockPercentage({
    stock: product.currentStock,
    minStock: product.minimumStock,
  })
}