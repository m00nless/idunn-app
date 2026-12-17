
import {
  demoCatalog,
  demoCategories,
} from '../../../shared/mocks/catalog.mock'

import {
  INVENTORY_DEMO_HOME_ID,
  homeProductsMock,
  stockMovementsMock,
} from '../../../features/inventory/mocks/inventory.mock'

import {
  shoppingMock,
} from '../../../features/shopping/mocks/shopping.mock'

import type {
  HomeDataState,
} from './homeData.types'

import {
  cloneHomeDataState,
} from './homeData.reducer'

/* ========================================
   IDUNN - HOME DATA INITIAL STATE
   ======================================== */

/* ========================================
   DEMO STATE FACTORY
   ======================================== */

export function createDemoHomeDataState(): HomeDataState {
  const initialState: HomeDataState = {
    homeId: INVENTORY_DEMO_HOME_ID,

    catalog: demoCatalog.map((entry) => ({
      product: entry.product,

      icon: entry.icon,
    })),

    categories: demoCategories,

    homeProducts: homeProductsMock,

    stockMovements: stockMovementsMock,

    shoppingItems: shoppingMock,

    purchaseApplications: [],

    demoVersion: 0,
  }

  return cloneHomeDataState(initialState)
}
