
import {
  demoCatalog,
  demoCategories,
} from '../../../../shared/mocks/catalog.mock'

import {
  INVENTORY_DEMO_HOME_ID,
  homeProductsMock,
  stockMovementsMock,
} from '../../../../features/inventory/mocks/inventory.mock'

import {
  shoppingMock,
} from '../../../../features/shopping/mocks/shopping.mock'

import type {
  HomeDataState,
  HomeMutationMetadata,
  HomeMutationResult,
  HomeMutationErrorCode,
} from '../homeData.types'

import {
  cloneHomeDataState,
} from '../homeData.reducer'

/* ========================================
   IDUNN - HOME DATA TEST FIXTURE
   ======================================== */

/* ========================================
   TEST CONSTANTS
   ======================================== */

export const TEST_HOME_ID =
  INVENTORY_DEMO_HOME_ID

export const TEST_TIMESTAMP =
  '2026-12-16T10:00:00.000Z'

export const TEST_USER_ID =
  'test-user-1'

/* ========================================
   PRODUCT IDENTIFIERS
   ======================================== */

export const TEST_PRODUCT_IDS = {
  milk: 'product-1',

  semiSkimmedMilk: 'product-2',

  oatMilk: 'product-3',

  eggs: 'product-4',

  rice: 'product-5',

  bread: 'product-6',

  apples: 'product-7',

  coffee: 'product-8',

  tomatoes: 'product-9',

  carrots: 'product-10',

  pasta: 'product-11',

  yogurt: 'product-12',
} as const

/* ========================================
   INVENTORY IDENTIFIERS
   ======================================== */

export const TEST_INVENTORY_IDS = {
  milk: 'inventory-1',

  semiSkimmedMilk: 'inventory-2',

  eggs: 'inventory-4',

  rice: 'inventory-5',

  apples: 'inventory-7',

  tomatoes: 'inventory-9',

  yogurt: 'inventory-12',
} as const

/* ========================================
   SHOPPING ITEM IDENTIFIERS
   ======================================== */

export const TEST_SHOPPING_IDS = {
  milk: 'demo-1',

  eggs: 'demo-2',

  apples: 'demo-3',

  rice: 'demo-4',

  tomatoes: 'demo-5',

  bread: 'demo-6',
} as const

/* ========================================
   CREATE MUTATION METADATA
   ======================================== */

export function createTestMetadata(
  overrides: Partial<HomeMutationMetadata> = {},
): HomeMutationMetadata {
  return {
    timestamp: TEST_TIMESTAMP,

    userId: TEST_USER_ID,

    ...overrides,
  }
}

/* ========================================
   CREATE HOME DATA FIXTURE

   Each invocation returns an independent
   copy of the initial household state.
   ======================================== */

export function createHomeDataFixture(
  overrides: Partial<HomeDataState> = {},
): HomeDataState {
  const initialState: HomeDataState = {
    homeId: TEST_HOME_ID,

    catalog: demoCatalog.map(
      (entry) => ({
        product: entry.product,

        icon: entry.icon,
      }),
    ),

    categories: demoCategories,

    homeProducts: homeProductsMock,

    stockMovements: stockMovementsMock,

    shoppingItems: shoppingMock,

    purchaseApplications: [],

    demoVersion: 0,

    ...overrides,
  }

  return cloneHomeDataState(
    initialState,
  )
}

/* ========================================
   EXPECT SUCCESSFUL MUTATION
   ======================================== */

export function requireMutationSuccess(
  result: HomeMutationResult,
): HomeDataState {
  if (result.status !== 'success') {
    const details =
      result.status === 'error'
        ? `${result.code}: ${result.message}`
        : 'Unexpected duplicate result'

    throw new Error(
      `Expected successful mutation. ${details}`,
    )
  }

  return result.state
}

/* ========================================
   EXPECT MUTATION ERROR
   ======================================== */

export function requireMutationError(
  result: HomeMutationResult,
  expectedCode: HomeMutationErrorCode,
): Extract<
  HomeMutationResult,
  { status: 'error' }
> {
  if (result.status !== 'error') {
    throw new Error(
      `Expected error ${expectedCode}, received ${result.status}.`,
    )
  }

  if (result.code !== expectedCode) {
    throw new Error(
      `Expected error ${expectedCode}, received ${result.code}.`,
    )
  }

  return result
}

/* ========================================
   DEEP FREEZE

   Prevents accidental mutation of the
   original state during reducer tests.
   ======================================== */

export function deepFreeze<T>(
  value: T,
): T {
  if (
    value === null ||
    typeof value !== 'object'
  ) {
    return value
  }

  for (const child of Object.values(value)) {
    deepFreeze(child)
  }

  return Object.freeze(value)
}
