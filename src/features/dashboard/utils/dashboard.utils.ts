
import type {
  DashboardProduct,
} from '../types/dashboard.types'

type StockValues = Pick<
  DashboardProduct,
  'currentStock' | 'minimumStock'
>

export function isLowStock(
  product: StockValues,
): boolean {
  return (
    product.currentStock <
    product.minimumStock
  )
}

export function getStockPercentage(
  product: StockValues,
): number {
  if (product.minimumStock <= 0) {
    return 100
  }

  return Math.min(
    100,
    Math.max(
      0,
      (product.currentStock /
        product.minimumStock) *
        100,
    ),
  )
}

export function getLowStockCount(
  products: readonly StockValues[],
): number {
  return products.filter(isLowStock).length
}
