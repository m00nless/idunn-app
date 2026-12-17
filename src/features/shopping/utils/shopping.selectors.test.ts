import {
  describe,
  expect,
  it,
} from 'vitest'

import type {
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import {
  createHomeDataFixture,
  deepFreeze,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  selectShoppingItems,
  selectShoppingCatalog,
  selectAppliedShoppingItemIds,
  selectShoppingRestockItems,
} from './shopping.selectors'

import {
  getProductRestock,
} from './restock.utils'

/* ========================================
   TEST CONSTANTS
   ======================================== */

const MILK_PRODUCT_ID = 'product-1'
const RICE_PRODUCT_ID = 'product-5'
const COFFEE_PRODUCT_ID = 'product-8'

const TEST_DATE =
  '2026-12-17T10:00:00.000Z'

/* ========================================
   TEST HELPERS
   ======================================== */

function getCatalogProduct(
  state: HomeDataState,
  productId: string,
) {
  const product =
    selectShoppingCatalog(state).find(
      (entry) => entry.id === productId,
    )

  if (!product) {
    throw new Error(
      `Shopping catalog product not found: ${productId}`,
    )
  }

  return product
}

function createAppliedPurchaseState():
  HomeDataState {
  const state =
    createHomeDataFixture()

  const shoppingItem =
    state.shoppingItems.find(
      (item) =>
        item.productId === RICE_PRODUCT_ID &&
        item.purchased,
    )

  const inventory =
    state.homeProducts.find(
      (item) =>
        item.productId === RICE_PRODUCT_ID,
    )

  if (!shoppingItem || !inventory) {
    throw new Error(
      'Invalid rice purchase test fixture.',
    )
  }

  const stockAfter =
    inventory.stock +
    shoppingItem.quantity

  return {
    ...state,

    homeProducts:
      state.homeProducts.map((item) =>
        item.id === inventory.id
          ? {
              ...item,
              stock: stockAfter,
              updatedAt: TEST_DATE,
            }
          : item,
      ),

    stockMovements: [
      ...state.stockMovements,
      {
        id: 'test-purchase-movement',
        homeProductId: inventory.id,
        delta: shoppingItem.quantity,
        stockAfter,
        reason: 'purchase',
        userId: null,
        createdAt: TEST_DATE,
      },
    ],

    purchaseApplications: [
      ...state.purchaseApplications,
      {
        id: 'test-purchase-application',

        homeId: state.homeId,

        shoppingItemId:
          shoppingItem.id,

        homeProductId:
          inventory.id,

        productId:
          inventory.productId,

        stockMovementId:
          'test-purchase-movement',

        quantity:
          shoppingItem.quantity,

        appliedAt: TEST_DATE,

        appliedBy: null,
      },
    ],
  }
}

/* ========================================
   SHOPPING ITEM SELECTORS
   ======================================== */

describe('selectShoppingItems', () => {
  /* SS01 */

  it('should return all pending and purchased shopping items', () => {
    const state =
      createHomeDataFixture()

    const items =
      selectShoppingItems(state)

    expect(items).toEqual(
      state.shoppingItems,
    )

    expect(items).toHaveLength(6)

    expect(
      items.filter(
        (item) => !item.purchased,
      ),
    ).toHaveLength(4)

    expect(
      items.filter(
        (item) => item.purchased,
      ),
    ).toHaveLength(2)
  })

  /* SS02 */

  it('should return independent item copies without mutating shared state', () => {
    const state =
      createHomeDataFixture()

    deepFreeze(state)

    const items =
      selectShoppingItems(state)

    expect(items).not.toBe(
      state.shoppingItems,
    )

    for (const [index, item] of items.entries()) {
      expect(item).not.toBe(
        state.shoppingItems[index],
      )
    }

    const firstItem = items[0]

    if (!firstItem) {
      throw new Error(
        'Shopping fixture is empty.',
      )
    }

    const originalQuantity =
      firstItem.quantity

    firstItem.quantity += 10

    expect(
      state.shoppingItems[0]?.quantity,
    ).toBe(originalQuantity)
  })
})

/* ========================================
   SHOPPING CATALOG SELECTORS
   ======================================== */

describe('selectShoppingCatalog', () => {
  /* SS03 */

  it('should build the initial shopping catalog from shared home data', () => {
    const state =
      createHomeDataFixture()

    deepFreeze(state)

    const catalog =
      selectShoppingCatalog(state)

    expect(catalog).toHaveLength(12)

    expect(
      catalog.filter(
        (product) => product.inventory,
      ),
    ).toHaveLength(7)

    const milk =
      getCatalogProduct(
        state,
        MILK_PRODUCT_ID,
      )

    expect(milk).toMatchObject({
      id: MILK_PRODUCT_ID,
      name: 'Leche entera',
      category: 'Lácteos',
      unit: 'litros',
      icon: 'milk',

      inventory: {
        id: 'inventory-1',
        currentStock: 1,
        minimumStock: 3,
      },
    })
  })

  /* SS04 */

  it('should reflect updated stock and minimum stock without modifying previous projections', () => {
    const state =
      createHomeDataFixture()

    const originalMilk =
      getCatalogProduct(
        state,
        MILK_PRODUCT_ID,
      )

    const updatedState: HomeDataState = {
      ...state,

      homeProducts:
        state.homeProducts.map(
          (item) =>
            item.productId === MILK_PRODUCT_ID
              ? {
                  ...item,
                  stock: 5,
                  minStock: 8,
                }
              : item,
        ),
    }

    const updatedMilk =
      getCatalogProduct(
        updatedState,
        MILK_PRODUCT_ID,
      )

    expect(
      updatedMilk.inventory,
    ).toMatchObject({
      currentStock: 5,
      minimumStock: 8,
    })

    expect(
      originalMilk.inventory,
    ).toMatchObject({
      currentStock: 1,
      minimumStock: 3,
    })

    expect(
      updatedMilk.inventory,
    ).not.toBe(
      originalMilk.inventory,
    )
  })

  /* SS05 */

  it('should include catalog products that do not belong to the current inventory', () => {
    const state =
      createHomeDataFixture()

    const coffee =
      getCatalogProduct(
        state,
        COFFEE_PRODUCT_ID,
      )

    expect(coffee).toMatchObject({
      id: COFFEE_PRODUCT_ID,
      name: 'Café molido',
      category: 'Despensa',
      unit: 'paquetes',
    })

    expect(
      coffee.inventory,
    ).toBeUndefined()
  })

  /* SS06 */

  it('should exclude archived and foreign products while including private products of the current home', () => {
    const state =
      createHomeDataFixture()

    const baseEntry =
      state.catalog[0]

    if (!baseEntry) {
      throw new Error(
        'Catalog fixture is empty.',
      )
    }

    const updatedState: HomeDataState = {
      ...state,

      catalog: [
        ...state.catalog,

        {
          ...baseEntry,
          product: {
            ...baseEntry.product,
            id: 'archived-product',
            archivedAt: TEST_DATE,
          },
        },

        {
          ...baseEntry,
          product: {
            ...baseEntry.product,
            id: 'foreign-product',
            homeId: 'another-home',
          },
        },

        {
          ...baseEntry,
          product: {
            ...baseEntry.product,
            id: 'private-product',
            homeId: state.homeId,
          },
        },
      ],
    }

    const ids =
      selectShoppingCatalog(
        updatedState,
      ).map(
        (product) => product.id,
      )

    expect(ids).not.toContain(
      'archived-product',
    )

    expect(ids).not.toContain(
      'foreign-product',
    )

    expect(ids).toContain(
      'private-product',
    )

    expect(ids).toContain(
      MILK_PRODUCT_ID,
    )

    expect(ids).toHaveLength(13)
  })

  /* SS07 */

  it('should resolve current categories and units with a fallback for missing categories', () => {
    const state =
      createHomeDataFixture()

    const updatedState: HomeDataState = {
      ...state,

      catalog:
        state.catalog.map((entry) => {
          if (
            entry.product.id ===
            MILK_PRODUCT_ID
          ) {
            return {
              ...entry,

              product: {
                ...entry.product,
                categoryId: null,
                unit: 'ml',
              },
            }
          }

          if (
            entry.product.id ===
            COFFEE_PRODUCT_ID
          ) {
            return {
              ...entry,

              product: {
                ...entry.product,
                categoryId:
                  'missing-category',
                unit: 'kg',
              },
            }
          }

          return entry
        }),
    }

    expect(
      getCatalogProduct(
        updatedState,
        MILK_PRODUCT_ID,
      ),
    ).toMatchObject({
      category: 'Sin categoría',
      unit: 'mililitros',
    })

    expect(
      getCatalogProduct(
        updatedState,
        COFFEE_PRODUCT_ID,
      ),
    ).toMatchObject({
      category: 'Sin categoría',
      unit: 'kilogramos',
    })

    expect(
      getCatalogProduct(
        updatedState,
        RICE_PRODUCT_ID,
      ),
    ).toMatchObject({
      category: 'Despensa',
      unit: 'paquetes',
    })
  })
})

/* ========================================
   PURCHASE APPLICATION SELECTORS
   ======================================== */

describe('selectAppliedShoppingItemIds', () => {
  /* SS08 */

  it('should identify applied purchases belonging only to the current home', () => {
    const initialState =
      createHomeDataFixture()

    expect(
      selectAppliedShoppingItemIds(
        initialState,
      ).size,
    ).toBe(0)

    const state =
      createAppliedPurchaseState()

    const application =
      state.purchaseApplications[0]

    if (!application) {
      throw new Error(
        'Purchase application fixture is empty.',
      )
    }

    const updatedState: HomeDataState = {
      ...state,

      purchaseApplications: [
        ...state.purchaseApplications,

        {
          ...application,
          id: 'foreign-application',
          homeId: 'another-home',
          shoppingItemId:
            'foreign-shopping-item',
        },
      ],
    }

    const appliedIds =
      selectAppliedShoppingItemIds(
        updatedState,
      )

    expect(appliedIds.size).toBe(1)

    expect(
      appliedIds.has(
        application.shoppingItemId,
      ),
    ).toBe(true)

    expect(
      appliedIds.has(
        'foreign-shopping-item',
      ),
    ).toBe(false)
  })
})

/* ========================================
   RESTOCK SELECTORS
   ======================================== */

describe('selectShoppingRestockItems', () => {
  /* SS09 */

  it('should exclude applied purchases from restock calculations without removing them from the shopping list', () => {
    const initialState =
      createHomeDataFixture()

    expect(
      selectShoppingRestockItems(
        initialState,
      ),
    ).toEqual(
      initialState.shoppingItems,
    )

    const state =
      createAppliedPurchaseState()

    deepFreeze(state)

    const allItems =
      selectShoppingItems(state)

    const restockItems =
      selectShoppingRestockItems(
        state,
      )

    const appliedIds =
      selectAppliedShoppingItemIds(
        state,
      )

    expect(allItems).toHaveLength(6)

    expect(restockItems).toHaveLength(5)

    expect(
      allItems.some(
        (item) =>
          item.productId === RICE_PRODUCT_ID &&
          item.purchased,
      ),
    ).toBe(true)

    expect(
      restockItems.some(
        (item) =>
          appliedIds.has(item.id),
      ),
    ).toBe(false)

    expect(
      restockItems.filter(
        (item) => !item.purchased,
      ),
    ).toHaveLength(4)

    expect(
      restockItems.filter(
        (item) => item.purchased,
      ),
    ).toHaveLength(1)

    for (const item of restockItems) {
      const original =
        state.shoppingItems.find(
          (entry) =>
            entry.id === item.id,
        )

      expect(item).not.toBe(original)
    }
  })

  /* SS10 */

  it('should not count an applied purchase again when calculating future restock needs', () => {
    const initialState =
      createHomeDataFixture()

    const initialRice =
      getCatalogProduct(
        initialState,
        RICE_PRODUCT_ID,
      )

    const beforeApplication =
      getProductRestock(
        initialRice,
        selectShoppingRestockItems(
          initialState,
        ),
      )

    expect(
      beforeApplication,
    ).toMatchObject({
      currentStock: 0,
      minimumStock: 2,
      shortage: 2,
      purchasedQuantity: 2,
      status: 'review',
    })

    const appliedState =
      createAppliedPurchaseState()

    const appliedRice =
      getCatalogProduct(
        appliedState,
        RICE_PRODUCT_ID,
      )

    const afterApplication =
      getProductRestock(
        appliedRice,
        selectShoppingRestockItems(
          appliedState,
        ),
      )

    expect(
      afterApplication,
    ).toMatchObject({
      currentStock: 2,
      minimumStock: 2,
      shortage: 0,
      purchasedQuantity: 0,
      status: 'sufficient',
    })

    const consumedState: HomeDataState = {
      ...appliedState,

      homeProducts:
        appliedState.homeProducts.map(
          (item) =>
            item.productId === RICE_PRODUCT_ID
              ? {
                  ...item,
                  stock: 0,
                }
              : item,
        ),
    }

    const consumedRice =
      getCatalogProduct(
        consumedState,
        RICE_PRODUCT_ID,
      )

    const afterConsumption =
      getProductRestock(
        consumedRice,
        selectShoppingRestockItems(
          consumedState,
        ),
      )

    expect(
      afterConsumption,
    ).toMatchObject({
      currentStock: 0,
      minimumStock: 2,
      shortage: 2,
      pendingQuantity: 0,
      purchasedQuantity: 0,
      missingQuantity: 2,
      status: 'needed',
    })
  })
})