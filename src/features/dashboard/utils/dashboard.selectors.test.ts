import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  createHomeDataFixture,
  deepFreeze,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  selectDashboardData,
  selectDashboardInventoryCount,
  selectDashboardLowStockProducts,
  selectDashboardShoppingSummary,
} from './dashboard.selectors'

/* ========================================
   TEST CONSTANTS
   ======================================== */

const MILK_INVENTORY_ID = 'inventory-1'

const MILK_SHOPPING_ID = 'demo-1'

/* ========================================
   DASHBOARD SELECTORS
   ======================================== */

describe('dashboard selectors', () => {

  /* ========================================
     DS01 - INITIAL DASHBOARD DATA
     ======================================== */

  it('DS01 - should return the complete initial dashboard data', () => {
    const state = createHomeDataFixture()

    const dashboard = selectDashboardData(state)

    expect(dashboard.inventoryProducts).toBe(7)

    expect(dashboard.homeMembers).toBe(2)

    expect(dashboard.shopping).toEqual({
      totalItems: 6,
      completedItems: 2,
    })

    expect(
      dashboard.lowStockProducts,
    ).toHaveLength(5)
  })

  /* ========================================
     DS02 - INVENTORY COUNT
     ======================================== */

  it('DS02 - should count registered inventory products', () => {
    const state = createHomeDataFixture()

    expect(
      selectDashboardInventoryCount(state),
    ).toBe(7)

    const updatedState = {
      ...state,

      homeProducts: state.homeProducts.filter(
        (item) => item.id !== MILK_INVENTORY_ID,
      ),
    }

    expect(
      selectDashboardInventoryCount(updatedState),
    ).toBe(6)
  })

  /* ========================================
     DS03 - HOUSEHOLD ISOLATION
     ======================================== */

  it('DS03 - should exclude inventory products from other homes', () => {
    const state = createHomeDataFixture()

    const source = state.homeProducts.find(
      (item) => item.id === MILK_INVENTORY_ID,
    )

    if (!source) {
      throw new Error(
        'Expected milk inventory fixture',
      )
    }

    const updatedState = {
      ...state,

      homeProducts: [
        ...state.homeProducts,
        {
          ...source,
          id: 'foreign-inventory-1',
          homeId: 'another-home',
          stock: 0,
          minStock: 10,
        },
      ],
    }

    expect(
      selectDashboardInventoryCount(updatedState),
    ).toBe(7)

    const lowStockProducts =
      selectDashboardLowStockProducts(updatedState)

    expect(lowStockProducts).toHaveLength(5)

    expect(
      lowStockProducts.some(
        (product) =>
          product.id === 'foreign-inventory-1',
      ),
    ).toBe(false)
  })

  /* ========================================
     DS04 - INITIAL SHOPPING SUMMARY
     ======================================== */

  it('DS04 - should derive the initial shopping summary', () => {
    const state = createHomeDataFixture()

    expect(
      selectDashboardShoppingSummary(state),
    ).toEqual({
      totalItems: 6,
      completedItems: 2,
    })
  })

  /* ========================================
     DS05 - UPDATED SHOPPING SUMMARY
     ======================================== */

  it('DS05 - should reflect changes in purchased items', () => {
    const state = createHomeDataFixture()

    const updatedState = {
      ...state,

      shoppingItems: state.shoppingItems.map(
        (item) =>
          item.id === MILK_SHOPPING_ID
            ? {
                ...item,
                purchased: true,
              }
            : item,
      ),
    }

    expect(
      selectDashboardShoppingSummary(updatedState),
    ).toEqual({
      totalItems: 6,
      completedItems: 3,
    })

    expect(
      selectDashboardShoppingSummary(state),
    ).toEqual({
      totalItems: 6,
      completedItems: 2,
    })
  })

  /* ========================================
     DS06 - LOW STOCK PRODUCTS
     ======================================== */

  it('DS06 - should select all products below minimum stock', () => {
    const state = createHomeDataFixture()

    const products =
      selectDashboardLowStockProducts(state)

    expect(products).toHaveLength(5)

    expect(
      products.map((product) => product.name),
    ).toEqual(
      expect.arrayContaining([
        'Leche entera',
        'Huevos',
        'Arroz',
        'Tomates',
        'Yogur natural',
      ]),
    )

    expect(
      products.every(
        (product) =>
          product.currentStock <
          product.minimumStock,
      ),
    ).toBe(true)
  })

  /* ========================================
     DS07 - PRODUCT TRANSFORMATION
     ======================================== */

  it('DS07 - should transform inventory data into dashboard products', () => {
    const state = createHomeDataFixture()

    const products =
      selectDashboardLowStockProducts(state)

    const milk = products.find(
      (product) =>
        product.id === MILK_INVENTORY_ID,
    )

    expect(milk).toEqual({
      id: MILK_INVENTORY_ID,
      name: 'Leche entera',
      currentStock: 1,
      minimumStock: 3,
      unit: 'litros',
      icon: 'milk',
    })

    const tomatoes = products.find(
      (product) => product.name === 'Tomates',
    )

    expect(tomatoes).toEqual({
      id: 'inventory-9',
      name: 'Tomates',
      currentStock: 3,
      minimumStock: 5,
      unit: 'unidades',
      icon: 'carrot',
    })
  })

  /* ========================================
     DS08 - SUFFICIENT STOCK
     ======================================== */

  it('DS08 - should exclude products that reach minimum stock', () => {
    const state = createHomeDataFixture()

    const updatedState = {
      ...state,

      homeProducts: state.homeProducts.map(
        (item) =>
          item.id === MILK_INVENTORY_ID
            ? {
                ...item,
                stock: item.minStock,
              }
            : item,
      ),
    }

    const products =
      selectDashboardLowStockProducts(updatedState)

    expect(products).toHaveLength(4)

    expect(
      products.some(
        (product) =>
          product.id === MILK_INVENTORY_ID,
      ),
    ).toBe(false)

    expect(
      selectDashboardInventoryCount(updatedState),
    ).toBe(7)
  })

  /* ========================================
     DS09 - EMPTY HOME DATA
     ======================================== */

  it('DS09 - should return valid indicators for empty inventory and shopping data', () => {
    const state = createHomeDataFixture({
      homeProducts: [],
      stockMovements: [],
      shoppingItems: [],
      purchaseApplications: [],
    })

    expect(
      selectDashboardData(state),
    ).toEqual({
      inventoryProducts: 0,

      homeMembers: 2,

      shopping: {
        totalItems: 0,
        completedItems: 0,
      },

      lowStockProducts: [],
    })
  })

  /* ========================================
     DS10 - IMMUTABILITY
     ======================================== */

  it('DS10 - should derive independent dashboard data without mutating shared state', () => {
    const state = createHomeDataFixture()

    const originalState = structuredClone(state)

    deepFreeze(state)

    const first = selectDashboardData(state)

    const second = selectDashboardData(state)

    expect(first).toEqual(second)

    expect(first).not.toBe(second)

    expect(first.shopping).not.toBe(
      second.shopping,
    )

    expect(first.lowStockProducts).not.toBe(
      second.lowStockProducts,
    )

    first.shopping.completedItems = 99

    const firstProduct =
      first.lowStockProducts[0]

    if (!firstProduct) {
      throw new Error(
        'Expected a low stock product',
      )
    }

    firstProduct.currentStock = 99

    first.lowStockProducts.length = 0

    expect(state).toEqual(originalState)

    expect(second).toEqual(
      selectDashboardData(state),
    )

    expect(
      second.shopping.completedItems,
    ).toBe(2)

    expect(
      second.lowStockProducts,
    ).toHaveLength(5)
  })
})