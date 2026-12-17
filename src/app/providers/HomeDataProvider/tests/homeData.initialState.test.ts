
import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  createDemoHomeDataState,
} from '../homeData.initialState'

import {
  createHomeDataFixture,
  TEST_HOME_ID,
  TEST_INVENTORY_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - INITIAL STATE TESTS
   ======================================== */

describe('createDemoHomeDataState', () => {
  it('should initialize the demo household', () => {
    const state = createDemoHomeDataState()

    expect(state.homeId).toBe(TEST_HOME_ID)

    expect(state.demoVersion).toBe(0)
  })

  it('should initialize all shared collections', () => {
    const state = createDemoHomeDataState()

    expect(state.catalog).toHaveLength(12)

    expect(state.categories).toHaveLength(7)

    expect(state.homeProducts).toHaveLength(7)

    expect(state.stockMovements).toHaveLength(5)

    expect(state.shoppingItems).toHaveLength(6)

    expect(state.purchaseApplications).toHaveLength(0)
  })

  it('should match the current test fixture', () => {
    const state = createDemoHomeDataState()

    expect(state).toEqual(
      createHomeDataFixture(),
    )
  })

  it('should create independent state instances', () => {
    const first = createDemoHomeDataState()

    const second = createDemoHomeDataState()

    expect(first).toEqual(second)

    expect(first).not.toBe(second)

    expect(first.catalog).not.toBe(second.catalog)

    expect(first.categories).not.toBe(second.categories)

    expect(first.homeProducts).not.toBe(
      second.homeProducts,
    )

    expect(first.stockMovements).not.toBe(
      second.stockMovements,
    )

    expect(first.shoppingItems).not.toBe(
      second.shoppingItems,
    )

    expect(first.purchaseApplications).not.toBe(
      second.purchaseApplications,
    )
  })

  it('should clone nested catalog products', () => {
    const first = createDemoHomeDataState()

    const second = createDemoHomeDataState()

    expect(first.catalog[0]).not.toBe(
      second.catalog[0],
    )

    expect(first.catalog[0]?.product).not.toBe(
      second.catalog[0]?.product,
    )
  })

  it('should initialize all inventory for the active home', () => {
    const state = createDemoHomeDataState()

    expect(
      state.homeProducts.every(
        (item) => item.homeId === state.homeId,
      ),
    ).toBe(true)
  })

  it('should initialize valid inventory product references', () => {
    const state = createDemoHomeDataState()

    const productIds = new Set(
      state.catalog.map(
        (entry) => entry.product.id,
      ),
    )

    expect(
      state.homeProducts.every(
        (item) => productIds.has(item.productId),
      ),
    ).toBe(true)
  })

  it('should initialize valid stock movement references', () => {
    const state = createDemoHomeDataState()

    const inventoryIds = new Set(
      state.homeProducts.map(
        (item) => item.id,
      ),
    )

    expect(
      state.stockMovements.every(
        (movement) =>
          inventoryIds.has(movement.homeProductId),
      ),
    ).toBe(true)
  })

  it('should initialize valid shopping product references', () => {
    const state = createDemoHomeDataState()

    const productIds = new Set(
      state.catalog.map(
        (entry) => entry.product.id,
      ),
    )

    expect(
      state.shoppingItems.every(
        (item) =>
          item.productId === undefined ||
          productIds.has(item.productId),
      ),
    ).toBe(true)
  })

  it('should initialize consistent shopping inventory references', () => {
    const state = createDemoHomeDataState()

    expect(
      state.shoppingItems.every((item) => {
        if (item.homeProductId === undefined) {
          return true
        }

        return state.homeProducts.some(
          (inventory) =>
            inventory.id === item.homeProductId &&
            inventory.productId === item.productId &&
            inventory.homeId === state.homeId,
        )
      }),
    ).toBe(true)
  })

  it('should preserve unapplied purchase quantities', () => {
    const state = createDemoHomeDataState()

    const rice = state.homeProducts.find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.rice,
    )

    expect(rice?.stock).toBe(0)

    expect(
      state.shoppingItems.filter(
        (item) => item.purchased,
      ),
    ).toHaveLength(2)

    expect(state.purchaseApplications).toHaveLength(0)
  })

  it('should initialize the expected low stock products', () => {
    const state = createDemoHomeDataState()

    const lowStock = state.homeProducts.filter(
      (item) => item.stock < item.minStock,
    )

    const empty = state.homeProducts.filter(
      (item) => item.stock === 0,
    )

    expect(lowStock).toHaveLength(5)

    expect(empty).toHaveLength(2)
  })
})
