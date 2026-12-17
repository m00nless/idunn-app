import type {
  ProductIcon,
} from '../../../shared/types/product.types'

/* ========================================
   PRODUCT ICON
   ======================================== */

export type DashboardProductIcon = ProductIcon

/* ========================================
   DASHBOARD PRODUCT
   ======================================== */

export interface DashboardProduct {
  id: string
  name: string
  currentStock: number
  minimumStock: number
  unit: string
  icon?: DashboardProductIcon
}

/* ========================================
   SHOPPING SUMMARY
   ======================================== */

export interface DashboardShoppingSummary {
  totalItems: number
  completedItems: number
}

/* ========================================
   DASHBOARD DATA
   ======================================== */

export interface DashboardData {
  inventoryProducts: number
  homeMembers: number
  shopping: DashboardShoppingSummary
  lowStockProducts: DashboardProduct[]
}