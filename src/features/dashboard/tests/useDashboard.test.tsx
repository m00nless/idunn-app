// @vitest-environment jsdom

import type {
  ReactNode,
} from 'react'

import {
  act,
  renderHook,
} from '@testing-library/react'

import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  HomeDataProvider,
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  HomeDataAction,
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import {
  createHomeDataFixture,
  createTestMetadata,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  useDashboard,
} from '../hooks'

/* ========================================
   TEST CONSTANTS
   ======================================== */

const MILK_INVENTORY_ID = 'inventory-1'

const MILK_SHOPPING_ID = 'demo-1'

const COFFEE_PRODUCT_ID = 'product-8'

const COFFEE_INVENTORY_ID =
  'test-inventory-coffee'

const COFFEE_MOVEMENT_ID =
  'test-movement-coffee'

const CUSTOM_SHOPPING_ID =
  'test-shopping-napkins'

/* ========================================
   TEST WRAPPER
   ======================================== */

function createWrapper(
  initialState: HomeDataState,
) {
  return function Wrapper({
    children,
  }: {
    children: ReactNode
  }) {
    return (
      <HomeDataProvider
        initialState={initialState}
      >
        {children}
      </HomeDataProvider>
    )
  }
}

/* ========================================
   RENDER DASHBOARD HOOK
   ======================================== */

function renderDashboardHook(
  initialState = createHomeDataFixture(),
) {
  const wrapper = createWrapper(initialState)

  const rendered = renderHook(
    () => ({
      dashboard: useDashboard(),
      homeData: useHomeData(),
    }),
    { wrapper },
  )

  function executeAction(
    action: HomeDataAction,
  ) {
    act(() => {
      const result =
        rendered.result.current.homeData
          .executeAction(action)

      expect(result.status).toBe('success')
    })
  }

  function resetDemo() {
    act(() => {
      const result =
        rendered.result.current.homeData
          .resetDemo()

      expect(result.status).toBe('success')
    })
  }

  return {
    ...rendered,
    executeAction,
    resetDemo,
  }
}

/* ========================================
   DASHBOARD HOOK TESTS
   ======================================== */

describe('useDashboard', () => {

  /* ========================================
     DH01 - INITIAL DASHBOARD
     ======================================== */

  it('DH01 - should expose the initial shared dashboard data', () => {
    const { result } = renderDashboardHook()

    const {
      dashboard,
      lowStockCount,
    } = result.current.dashboard

    expect(
      dashboard.inventoryProducts,
    ).toBe(7)

    expect(
      dashboard.homeMembers,
    ).toBe(2)

    expect(dashboard.shopping).toEqual({
      totalItems: 6,
      completedItems: 2,
    })

    expect(lowStockCount).toBe(5)

    expect(
      dashboard.lowStockProducts,
    ).toHaveLength(5)
  })

  /* ========================================
     DH02 - STOCK SYNCHRONIZATION
     ======================================== */

  it('DH02 - should update low stock alerts after inventory movements', () => {
    const {
      result,
      executeAction,
    } = renderDashboardHook()

    executeAction({
      type: 'inventory/adjust-stock',

      payload: {
        adjustment: {
          homeProductId: MILK_INVENTORY_ID,
          delta: 2,
          reason: 'manual',
        },

        movementId: 'test-movement-milk-1',

        metadata: createTestMetadata(),
      },
    })

    expect(
      result.current.dashboard.lowStockCount,
    ).toBe(4)

    expect(
      result.current.dashboard.dashboard
        .lowStockProducts.some(
          (product) =>
            product.id === MILK_INVENTORY_ID,
        ),
    ).toBe(false)

    executeAction({
      type: 'inventory/adjust-stock',

      payload: {
        adjustment: {
          homeProductId: MILK_INVENTORY_ID,
          delta: -1,
          reason: 'consumption',
        },

        movementId: 'test-movement-milk-2',

        metadata: createTestMetadata(),
      },
    })

    expect(
      result.current.dashboard.lowStockCount,
    ).toBe(5)

    const milk =
      result.current.dashboard.dashboard
        .lowStockProducts.find(
          (product) =>
            product.id === MILK_INVENTORY_ID,
        )

    expect(milk).toMatchObject({
      currentStock: 2,
      minimumStock: 3,
    })
  })

  /* ========================================
     DH03 - MINIMUM STOCK
     ======================================== */

  it('DH03 - should update alerts when minimum stock changes', () => {
    const {
      result,
      executeAction,
    } = renderDashboardHook()

    executeAction({
      type: 'inventory/edit',

      payload: {
        homeProductId: MILK_INVENTORY_ID,

        changes: {
          minStock: 1,
          location: 'fridge',
        },

        metadata: createTestMetadata(),
      },
    })

    expect(
      result.current.dashboard.lowStockCount,
    ).toBe(4)

    expect(
      result.current.dashboard.dashboard
        .lowStockProducts.some(
          (product) =>
            product.id === MILK_INVENTORY_ID,
        ),
    ).toBe(false)

    const milk =
      result.current.homeData.state
        .homeProducts.find(
          (item) =>
            item.id === MILK_INVENTORY_ID,
        )

    expect(milk?.stock).toBe(1)

    expect(milk?.minStock).toBe(1)

    expect(
      result.current.dashboard.dashboard
        .inventoryProducts,
    ).toBe(7)
  })

  /* ========================================
     DH04 - INVENTORY PRODUCT ADDITION
     ======================================== */

  it('DH04 - should update inventory count when a product is registered', () => {
    const {
      result,
      executeAction,
    } = renderDashboardHook()

    executeAction({
      type: 'inventory/add',

      payload: {
        values: {
          productId: COFFEE_PRODUCT_ID,
          stock: 2,
          minStock: 1,
          location: 'pantry',
        },

        homeProductId: COFFEE_INVENTORY_ID,

        movementId: COFFEE_MOVEMENT_ID,

        metadata: createTestMetadata(),
      },
    })

    expect(
      result.current.dashboard.dashboard
        .inventoryProducts,
    ).toBe(8)

    expect(
      result.current.dashboard.lowStockCount,
    ).toBe(5)

    expect(
      result.current.dashboard.dashboard
        .lowStockProducts.some(
          (product) =>
            product.id === COFFEE_INVENTORY_ID,
        ),
    ).toBe(false)
  })

  /* ========================================
     DH05 - SHOPPING COMPLETION
     ======================================== */

  it('DH05 - should update shopping completion without changing inventory', () => {
    const {
      result,
      executeAction,
    } = renderDashboardHook()

    const initialInventory =
      result.current.homeData.state.homeProducts

    executeAction({
      type: 'shopping/toggle',

      payload: {
        itemId: MILK_SHOPPING_ID,
        purchased: true,
      },
    })

    expect(
      result.current.dashboard.dashboard.shopping,
    ).toEqual({
      totalItems: 6,
      completedItems: 3,
    })

    expect(
      result.current.homeData.state.homeProducts,
    ).toEqual(initialInventory)

    expect(
      result.current.dashboard.lowStockCount,
    ).toBe(5)

    executeAction({
      type: 'shopping/toggle',

      payload: {
        itemId: MILK_SHOPPING_ID,
        purchased: false,
      },
    })

    expect(
      result.current.dashboard.dashboard.shopping,
    ).toEqual({
      totalItems: 6,
      completedItems: 2,
    })
  })

  /* ========================================
     DH06 - SHOPPING ITEM ADDITION
     ======================================== */

  it('DH06 - should update shopping totals when an item is added or removed', () => {
    const {
      result,
      executeAction,
    } = renderDashboardHook()

    executeAction({
      type: 'shopping/add',

      payload: {
        itemId: CUSTOM_SHOPPING_ID,

        item: {
          name: 'Servilletas',
          quantity: 2,
          unit: 'paquetes',
          category: 'Otros',
          icon: 'package',
        },
      },
    })

    expect(
      result.current.dashboard.dashboard.shopping,
    ).toEqual({
      totalItems: 7,
      completedItems: 2,
    })

    expect(
      result.current.dashboard.dashboard
        .inventoryProducts,
    ).toBe(7)

    executeAction({
      type: 'shopping/remove',

      payload: {
        itemId: CUSTOM_SHOPPING_ID,
      },
    })

    expect(
      result.current.dashboard.dashboard.shopping,
    ).toEqual({
      totalItems: 6,
      completedItems: 2,
    })
  })

  /* ========================================
     DH07 - SHARED PROVIDER CONSUMERS
     ======================================== */

  it('DH07 - should synchronize multiple dashboard consumers', () => {
    const wrapper = createWrapper(
      createHomeDataFixture(),
    )

    const { result } = renderHook(
      () => ({
        first: useDashboard(),
        second: useDashboard(),
        homeData: useHomeData(),
      }),
      { wrapper },
    )

    expect(
      result.current.first,
    ).toEqual(result.current.second)

    act(() => {
      const mutation =
        result.current.homeData.executeAction({
          type: 'inventory/adjust-stock',

          payload: {
            adjustment: {
              homeProductId: MILK_INVENTORY_ID,
              delta: 2,
              reason: 'manual',
            },

            movementId:
              'test-shared-consumer-movement',

            metadata: createTestMetadata(),
          },
        })

      expect(mutation.status).toBe('success')
    })

    expect(
      result.current.first.lowStockCount,
    ).toBe(4)

    expect(
      result.current.second.lowStockCount,
    ).toBe(4)

    expect(
      result.current.first,
    ).toEqual(result.current.second)

    act(() => {
      const mutation =
        result.current.homeData.executeAction({
          type: 'shopping/toggle',

          payload: {
            itemId: MILK_SHOPPING_ID,
            purchased: true,
          },
        })

      expect(mutation.status).toBe('success')
    })

    expect(
      result.current.first.dashboard
        .shopping.completedItems,
    ).toBe(3)

    expect(
      result.current.second.dashboard
        .shopping.completedItems,
    ).toBe(3)

    expect(
      result.current.first,
    ).toEqual(result.current.second)
  })

  /* ========================================
     DH08 - GLOBAL DEMO RESET
     ======================================== */

  it('DH08 - should restore all dashboard indicators after a global reset', () => {
    const {
      result,
      executeAction,
      resetDemo,
    } = renderDashboardHook()

    const initialDashboard = structuredClone(
      result.current.dashboard,
    )

    const initialDemoVersion =
      result.current.homeData.state.demoVersion

    executeAction({
      type: 'inventory/adjust-stock',

      payload: {
        adjustment: {
          homeProductId: MILK_INVENTORY_ID,
          delta: 2,
          reason: 'manual',
        },

        movementId: 'test-reset-movement',

        metadata: createTestMetadata(),
      },
    })

    executeAction({
      type: 'shopping/toggle',

      payload: {
        itemId: MILK_SHOPPING_ID,
        purchased: true,
      },
    })

    executeAction({
      type: 'inventory/add',

      payload: {
        values: {
          productId: COFFEE_PRODUCT_ID,
          stock: 2,
          minStock: 1,
          location: 'pantry',
        },

        homeProductId: COFFEE_INVENTORY_ID,

        movementId: COFFEE_MOVEMENT_ID,

        metadata: createTestMetadata(),
      },
    })

    expect(
      result.current.dashboard.lowStockCount,
    ).toBe(4)

    expect(
      result.current.dashboard.dashboard
        .inventoryProducts,
    ).toBe(8)

    expect(
      result.current.dashboard.dashboard
        .shopping.completedItems,
    ).toBe(3)

    resetDemo()

    expect(
      result.current.dashboard,
    ).toEqual(initialDashboard)

    expect(
      result.current.homeData.state.demoVersion,
    ).toBe(initialDemoVersion + 1)

    expect(
      result.current.dashboard.dashboard
        .inventoryProducts,
    ).toBe(7)

    expect(
      result.current.dashboard.lowStockCount,
    ).toBe(5)

    expect(
      result.current.dashboard.dashboard.shopping,
    ).toEqual({
      totalItems: 6,
      completedItems: 2,
    })
  })
})