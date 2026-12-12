
export type DashboardProductIcon =
  | 'milk'
  | 'egg'
  | 'wheat'
  | 'package'

export interface DashboardProduct {
  id: string
  name: string
  currentStock: number
  minimumStock: number
  unit: string
  icon?: DashboardProductIcon
}

export interface DashboardShoppingSummary {
  totalItems: number
  completedItems: number
}

export interface DashboardData {
  inventoryProducts: number
  homeMembers: number
  shopping: DashboardShoppingSummary
  lowStockProducts: DashboardProduct[]
}
