import type {
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import type {
  DashboardData,
  DashboardProduct,
  DashboardShoppingSummary,
} from '../types/dashboard.types'

import {
  selectInventoryItems,
} from '../../inventory/utils/inventory.selectors'

import {
  isInventoryLowStock,
} from '../../inventory/utils/inventory.utils'

import {
  selectShoppingItems,
} from '../../shopping/utils/shopping.selectors'

import {
  getShoppingCounts,
} from '../../shopping/utils/shopping.utils'

import {
  getProductUnitLabel,
} from '../../../shared/constants/product.constants'

/* ========================================
   TEMPORARY DEMO DATA
   ======================================== */

/**
 * Temporary member count until household
 * membership management is implemented.
 *
 * This value is not derived from HomeDataState.
 */
const DEMO_HOME_MEMBER_COUNT = 2

/* ========================================
   INVENTORY PRODUCT COUNT
   ======================================== */

export function selectDashboardInventoryCount(
  state: HomeDataState,
): number {
  return selectInventoryItems(state).length
}

/* ========================================
   SHOPPING SUMMARY
   ======================================== */

export function selectDashboardShoppingSummary(
  state: HomeDataState,
): DashboardShoppingSummary {
  const items = selectShoppingItems(state)

  const counts = getShoppingCounts(items)

  return {
    totalItems: counts.total,
    completedItems: counts.completed,
  }
}

/* ========================================
   LOW STOCK PRODUCTS
   ======================================== */

export function selectDashboardLowStockProducts(
  state: HomeDataState,
): DashboardProduct[] {
  return selectInventoryItems(state)
    .filter(isInventoryLowStock)
    .map((item) => ({
      id: item.id,

      name: item.product.name,

      currentStock: item.stock,

      minimumStock: item.minStock,

      unit: getProductUnitLabel(
        item.product.unit,
        2,
      ),

      icon: item.icon,
    }))
}

/* ========================================
   COMPLETE DASHBOARD DATA
   ======================================== */

export function selectDashboardData(
  state: HomeDataState,
): DashboardData {
  return {
    inventoryProducts:
      selectDashboardInventoryCount(state),

    homeMembers:
      DEMO_HOME_MEMBER_COUNT,

    shopping:
      selectDashboardShoppingSummary(state),

    lowStockProducts:
      selectDashboardLowStockProducts(state),
  }
}