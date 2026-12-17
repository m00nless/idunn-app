import { useMemo } from 'react'

import {
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  DashboardData,
} from '../types/dashboard.types'

import {
  selectDashboardData,
} from '../utils/dashboard.selectors'

/* ========================================
   HOOK RESULT
   ======================================== */

export interface UseDashboardResult {
  readonly dashboard: DashboardData

  readonly lowStockCount: number
}

/* ========================================
   USE DASHBOARD
   ======================================== */

export function useDashboard(): UseDashboardResult {
  const { state } = useHomeData()

  /* ========================================
     DERIVED DASHBOARD DATA
     ======================================== */

  const dashboard = useMemo(
    () => selectDashboardData(state),
    [state],
  )

  /* ========================================
     DERIVED INDICATORS
     ======================================== */

  const lowStockCount =
    dashboard.lowStockProducts.length

  /* ========================================
     PUBLIC HOOK API
     ======================================== */

  return {
    dashboard,
    lowStockCount,
  }
}