import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  createHomeDataStore,
} from '../../../app/providers/HomeDataProvider/homeData.store'

import {
  createHomeDataFixture,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import type {
  NewShoppingItem,
} from '../types/shopping.types'

import {
  addShoppingItem,
} from './addShoppingItem'

/* ========================================
   TEST DATA
   ======================================== */

function createMilkItem(
  quantity = 2,
): NewShoppingItem {
  return {
    productId: 'product-1',
    homeProductId: 'inventory-1',
    name: 'Leche entera',
    quantity,
    unit: 'litros',
    category: 'Lácteos',
    icon: 'milk',
  }
}

function createYogurtItem(
  quantity = 4,
): NewShoppingItem {
  return {
    productId: 'product-12',
    homeProductId: 'inventory-12',
    name: 'Yogur natural',
    quantity,
    unit: 'unidades',
    category: 'Lácteos',
    icon: 'milk',
  }
}

/* ========================================
   SHARED SHOPPING ACTION
   ======================================== */

describe('addShoppingItem', () => {
  it('SA01 - should add a new linked shopping item', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const result = addShoppingItem(
      store.executeAction,
      createYogurtItem(),
    )

    expect(result).toEqual({
      status: 'added',
    })

    const state = store.getSnapshot()

    expect(state.shoppingItems).toHaveLength(7)

    const addedItem = state.shoppingItems.find(
      (item) => item.productId === 'product-12',
    )

    expect(addedItem).toMatchObject({
      productId: 'product-12',
      homeProductId: 'inventory-12',
      name: 'Yogur natural',
      quantity: 4,
      unit: 'unidades',
      purchased: false,
    })

    expect(addedItem?.id).toBeTruthy()
  })

  it('SA02 - should return a duplicate without changing state', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initialState = store.getSnapshot()

    const result = addShoppingItem(
      store.executeAction,
      createMilkItem(),
    )

    expect(result).toMatchObject({
      status: 'duplicate',
      item: {
        id: 'demo-1',
        productId: 'product-1',
        quantity: 3,
        purchased: false,
      },
    })

    expect(store.getSnapshot()).toBe(
      initialState,
    )
  })

  it('SA03 - should merge quantities after confirmation', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const result = addShoppingItem(
      store.executeAction,
      createMilkItem(2),
      'demo-1',
    )

    expect(result).toEqual({
      status: 'merged',
    })

    const state = store.getSnapshot()

    expect(state.shoppingItems).toHaveLength(6)

    const milk = state.shoppingItems.find(
      (item) => item.id === 'demo-1',
    )

    expect(milk?.quantity).toBe(5)
  })

  it('SA04 - should preserve validation errors without changing state', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initialState = store.getSnapshot()

    const result = addShoppingItem(
      store.executeAction,
      createYogurtItem(0),
    )

    expect(result).toMatchObject({
      status: 'error',
      message: expect.any(String),
    })

    expect(store.getSnapshot()).toBe(
      initialState,
    )
  })

  it('SA05 - should not modify inventory or stock movements', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initialState = store.getSnapshot()

    const result = addShoppingItem(
      store.executeAction,
      createYogurtItem(),
    )

    expect(result.status).toBe('added')

    const state = store.getSnapshot()

    expect(state.homeProducts).toEqual(
      initialState.homeProducts,
    )

    expect(state.stockMovements).toEqual(
      initialState.stockMovements,
    )

    expect(state.purchaseApplications).toEqual(
      initialState.purchaseApplications,
    )
  })
})