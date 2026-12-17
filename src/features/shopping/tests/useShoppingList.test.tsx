// @vitest-environment jsdom

import type { ReactNode } from 'react'

import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  act,
  renderHook,
} from '@testing-library/react'

import {
  HomeDataProvider,
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import {
  createHomeDataFixture,
  createTestMetadata,
  requireMutationSuccess,
  TEST_PRODUCT_IDS,
  TEST_INVENTORY_IDS,
  TEST_SHOPPING_IDS,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  useShoppingList,
} from '../hooks/useShoppingList'

import type {
  NewShoppingItem,
  ShoppingItemData,
} from '../types/shopping.types'

import {
  DEFAULT_SHOPPING_FILTERS,
} from '../utils/shopping.utils'

import {
  getProductRestock,
} from '../utils/restock.utils'

/* ========================================
   TEST HELPERS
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

function renderShoppingList(
  initialState = createHomeDataFixture(),
) {
  return renderHook(
    () => ({
      shopping: useShoppingList(),
      home: useHomeData(),
    }),
    {
      wrapper: createWrapper(initialState),
    },
  )
}

function findItem(
  items: readonly ShoppingItemData[],
  itemId: string,
): ShoppingItemData {
  const item = items.find(
    (entry) => entry.id === itemId,
  )

  if (!item) {
    throw new Error(
      `Shopping item not found: ${itemId}`,
    )
  }

  return item
}

function createCustomItem(
  overrides: Partial<NewShoppingItem> = {},
): NewShoppingItem {
  return {
    name: 'Papel de cocina',
    quantity: 2,
    unit: 'paquetes',
    category: 'Otros',
    icon: 'package',
    ...overrides,
  }
}

function createMilkItem(
  quantity = 2,
): NewShoppingItem {
  return {
    productId: TEST_PRODUCT_IDS.milk,
    homeProductId: TEST_INVENTORY_IDS.milk,
    name: 'Leche entera',
    quantity,
    unit: 'litros',
    category: 'Lácteos',
    icon: 'milk',
  }
}

function createYogurtItem():
  NewShoppingItem {
  return {
    productId: TEST_PRODUCT_IDS.yogurt,
    homeProductId: TEST_INVENTORY_IDS.yogurt,
    name: 'Yogur natural',
    quantity: 4,
    unit: 'unidades',
    category: 'Lácteos',
    icon: 'milk',
  }
}

/* ========================================
   USE SHOPPING LIST INTEGRATION
   ======================================== */

describe('useShoppingList integration', () => {

  /* ========================================
     INITIAL STATE
     ======================================== */

  it('SH01 - should load shopping items from the shared provider', () => {
    const initialState =
      createHomeDataFixture()

    const { result } =
      renderShoppingList(initialState)

    expect(
      result.current.shopping.items,
    ).toEqual(
      initialState.shoppingItems,
    )

    expect(
      result.current.shopping.items,
    ).toHaveLength(6)

    expect(
      result.current.shopping.visibleItems,
    ).toEqual(
      result.current.shopping.items,
    )

    expect(
      result.current.shopping.isEmpty,
    ).toBe(false)

    expect(
      result.current.shopping.isCompleted,
    ).toBe(false)
  })

  it('SH02 - should expose the shared catalog and inventory data', () => {
    const { result } =
      renderShoppingList()

    const products =
      result.current.shopping.products

    expect(products).toHaveLength(12)

    expect(
      products.filter(
        (product) => product.inventory,
      ),
    ).toHaveLength(7)

    const milk = products.find(
      (product) =>
        product.id === TEST_PRODUCT_IDS.milk,
    )

    expect(milk).toMatchObject({
      name: 'Leche entera',
      unit: 'litros',
      inventory: {
        id: TEST_INVENTORY_IDS.milk,
        currentStock: 1,
        minimumStock: 3,
      },
    })

    const coffee = products.find(
      (product) =>
        product.id === TEST_PRODUCT_IDS.coffee,
    )

    expect(coffee).toBeDefined()

    expect(
      coffee?.inventory,
    ).toBeUndefined()
  })

  it('SH03 - should derive the initial shopping counters', () => {
    const { result } =
      renderShoppingList()

    expect(
      result.current.shopping.counts,
    ).toEqual({
      total: 6,
      pending: 4,
      completed: 2,
    })

    expect(
      result.current.shopping.filters,
    ).toEqual(
      DEFAULT_SHOPPING_FILTERS,
    )

    expect(
      result.current.shopping.activeFilterCount,
    ).toBe(0)

    expect(
      result.current.shopping.hasActiveFilters,
    ).toBe(false)
  })

  /* ========================================
     ADD ITEMS
     ======================================== */

  it('SH04 - should add a linked product to the shared shopping list', () => {
    const { result } =
      renderShoppingList()

    const item = createYogurtItem()

    act(() => {
      expect(
        result.current.shopping.addItem(item),
      ).toEqual({
        status: 'added',
      })
    })

    const addedItem =
      result.current.shopping.items.find(
        (entry) =>
          entry.productId === TEST_PRODUCT_IDS.yogurt,
      )

    expect(addedItem).toMatchObject({
      ...item,
      purchased: false,
    })

    expect(
      addedItem?.id,
    ).toBeTruthy()

    expect(
      result.current.home.state.shoppingItems,
    ).toContainEqual(addedItem)

    expect(
      result.current.shopping.counts,
    ).toEqual({
      total: 7,
      pending: 5,
      completed: 2,
    })
  })

  it('SH05 - should add a custom shopping item without inventory links', () => {
    const { result } =
      renderShoppingList()

    const item = createCustomItem()

    act(() => {
      expect(
        result.current.shopping.addItem(item),
      ).toEqual({
        status: 'added',
      })
    })

    const addedItem =
      result.current.shopping.items.find(
        (entry) => entry.name === item.name,
      )

    expect(addedItem).toMatchObject({
      ...item,
      purchased: false,
    })

    expect(
      addedItem?.productId,
    ).toBeUndefined()

    expect(
      addedItem?.homeProductId,
    ).toBeUndefined()

    expect(
      result.current.shopping.items,
    ).toHaveLength(7)
  })

  /* ========================================
     DUPLICATE HANDLING
     ======================================== */

  it('SH06 - should detect a pending duplicate without modifying the list', () => {
    const { result } =
      renderShoppingList()

    const before =
      result.current.home.state

    act(() => {
      const response =
        result.current.shopping.addItem(
          createMilkItem(),
        )

      expect(response).toMatchObject({
        status: 'duplicate',
        item: {
          id: TEST_SHOPPING_IDS.milk,
          quantity: 3,
        },
      })
    })

    expect(
      result.current.home.state,
    ).toBe(before)

    expect(
      result.current.shopping.items,
    ).toHaveLength(6)
  })

  it('SH07 - should merge quantities after explicit duplicate confirmation', () => {
    const { result } =
      renderShoppingList()

    const item = createMilkItem(2)

    act(() => {
      const response =
        result.current.shopping.addItem(item)

      expect(
        response.status,
      ).toBe('duplicate')

      if (response.status !== 'duplicate') {
        throw new Error(
          'Expected a duplicate shopping item.',
        )
      }

      expect(
        result.current.shopping.addItem(
          item,
          response.item.id,
        ),
      ).toEqual({
        status: 'merged',
      })
    })

    const milk = findItem(
      result.current.shopping.items,
      TEST_SHOPPING_IDS.milk,
    )

    expect(
      milk.quantity,
    ).toBe(5)

    expect(
      result.current.shopping.items,
    ).toHaveLength(6)

    expect(
      result.current.shopping.counts.total,
    ).toBe(6)
  })

  /* ========================================
     QUANTITY MANAGEMENT
     ======================================== */

  it('SH08 - should update the quantity in the shared state', () => {
    const { result } =
      renderShoppingList()

    act(() => {
      result.current.shopping.updateQuantity(
        TEST_SHOPPING_IDS.milk,
        8,
      )
    })

    expect(
      findItem(
        result.current.shopping.items,
        TEST_SHOPPING_IDS.milk,
      ).quantity,
    ).toBe(8)

    expect(
      findItem(
        result.current.home.state.shoppingItems,
        TEST_SHOPPING_IDS.milk,
      ).quantity,
    ).toBe(8)

    expect(
      result.current.shopping.actionMessage,
    ).toBe('')
  })

  it('SH09 - should reject an invalid quantity and expose feedback', () => {
    const { result } =
      renderShoppingList()

    const before =
      result.current.home.state

    act(() => {
      result.current.shopping.updateQuantity(
        TEST_SHOPPING_IDS.milk,
        0,
      )
    })

    expect(
      result.current.home.state,
    ).toBe(before)

    expect(
      findItem(
        result.current.shopping.items,
        TEST_SHOPPING_IDS.milk,
      ).quantity,
    ).toBe(3)

    expect(
      result.current.shopping.actionMessage,
    ).not.toBe('')

    act(() => {
      result.current.shopping.clearActionMessage()
    })

    expect(
      result.current.shopping.actionMessage,
    ).toBe('')
  })

  /* ========================================
     EDIT AND REMOVE
     ======================================== */

  it('SH10 - should edit a custom item through the shared reducer', () => {
    const { result } =
      renderShoppingList()

    act(() => {
      expect(
        result.current.shopping.addItem(
          createCustomItem(),
        ),
      ).toEqual({
        status: 'added',
      })
    })

    const item =
      result.current.shopping.items.find(
        (entry) =>
          entry.name === 'Papel de cocina',
      )

    if (!item) {
      throw new Error(
        'Expected the custom shopping item.',
      )
    }

    act(() => {
      expect(
        result.current.shopping.editItem(
          item.id,
          {
            name: 'Papel absorbente',
            quantity: 5,
            unit: 'unidades',
          },
        ),
      ).toBeUndefined()
    })

    expect(
      findItem(
        result.current.shopping.items,
        item.id,
      ),
    ).toMatchObject({
      name: 'Papel absorbente',
      quantity: 5,
      unit: 'unidades',
      purchased: false,
    })
  })

  it('SH11 - should remove an item from the shared shopping list', () => {
    const { result } =
      renderShoppingList()

    act(() => {
      result.current.shopping.removeItem(
        TEST_SHOPPING_IDS.apples,
      )
    })

    expect(
      result.current.shopping.items.some(
        (item) =>
          item.id === TEST_SHOPPING_IDS.apples,
      ),
    ).toBe(false)

    expect(
      result.current.home.state.shoppingItems,
    ).toHaveLength(5)

    expect(
      result.current.shopping.counts,
    ).toEqual({
      total: 5,
      pending: 3,
      completed: 2,
    })
  })

  /* ========================================
     PURCHASE STATUS
     ======================================== */

  it('SH12 - should mark a pending item as purchased', () => {
    const { result } =
      renderShoppingList()

    act(() => {
      result.current.shopping.toggleItem(
        TEST_SHOPPING_IDS.milk,
        true,
      )
    })

    expect(
      findItem(
        result.current.shopping.items,
        TEST_SHOPPING_IDS.milk,
      ).purchased,
    ).toBe(true)

    expect(
      result.current.shopping.counts,
    ).toEqual({
      total: 6,
      pending: 3,
      completed: 3,
    })
  })

  it('SH13 - should restore an unapplied purchase to pending status', () => {
    const { result } =
      renderShoppingList()

    act(() => {
      result.current.shopping.toggleItem(
        TEST_SHOPPING_IDS.rice,
        false,
      )
    })

    expect(
      findItem(
        result.current.shopping.items,
        TEST_SHOPPING_IDS.rice,
      ).purchased,
    ).toBe(false)

    expect(
      result.current.shopping.counts,
    ).toEqual({
      total: 6,
      pending: 5,
      completed: 1,
    })
  })

  it('SH14 - should not automatically increase inventory when purchasing an item', () => {
    const { result } =
      renderShoppingList()

    const initialInventory =
      result.current.home.state.homeProducts

    const initialMovements =
      result.current.home.state.stockMovements

    act(() => {
      result.current.shopping.toggleItem(
        TEST_SHOPPING_IDS.milk,
        true,
      )
    })

    expect(
      findItem(
        result.current.shopping.items,
        TEST_SHOPPING_IDS.milk,
      ).purchased,
    ).toBe(true)

    expect(
      result.current.home.state.homeProducts,
    ).toEqual(initialInventory)

    expect(
      result.current.home.state.stockMovements,
    ).toEqual(initialMovements)

    expect(
      result.current.home.state.purchaseApplications,
    ).toHaveLength(0)
  })

  /* ========================================
     INVENTORY SYNCHRONIZATION
     ======================================== */

  it('SH15 - should synchronize inventory stock changes with the shopping catalog', () => {
    const { result } =
      renderShoppingList()

    act(() => {
      requireMutationSuccess(
        result.current.home.executeAction({
          type: 'inventory/adjust-stock',
          payload: {
            adjustment: {
              homeProductId:
                TEST_INVENTORY_IDS.milk,
              delta: 5,
              reason: 'manual',
            },
            movementId: 'test-movement-sh15',
            metadata: createTestMetadata(),
          },
        }),
      )
    })

    const milk =
      result.current.shopping.products.find(
        (product) =>
          product.id === TEST_PRODUCT_IDS.milk,
      )

    expect(
      milk?.inventory?.currentStock,
    ).toBe(6)

    expect(
      milk?.inventory?.minimumStock,
    ).toBe(3)

    if (!milk) {
      throw new Error(
        'Expected milk in the shopping catalog.',
      )
    }

    expect(
      getProductRestock(
        milk,
        result.current.shopping.restockItems,
      )?.status,
    ).toBe('sufficient')
  })

  it('SH16 - should synchronize minimum stock changes with the shopping catalog', () => {
    const { result } =
      renderShoppingList()

    act(() => {
      requireMutationSuccess(
        result.current.home.executeAction({
          type: 'inventory/edit',
          payload: {
            homeProductId:
              TEST_INVENTORY_IDS.milk,
            changes: {
              minStock: 10,
              location: 'fridge',
            },
            metadata: createTestMetadata(),
          },
        }),
      )
    })

    const milk =
      result.current.shopping.products.find(
        (product) =>
          product.id === TEST_PRODUCT_IDS.milk,
      )

    expect(
      milk?.inventory,
    ).toMatchObject({
      currentStock: 1,
      minimumStock: 10,
    })

    if (!milk) {
      throw new Error(
        'Expected milk in the shopping catalog.',
      )
    }

    expect(
      getProductRestock(
        milk,
        result.current.shopping.restockItems,
      ),
    ).toMatchObject({
      shortage: 9,
      pendingQuantity: 3,
      missingQuantity: 6,
      status: 'needed',
    })
  })

  /* ========================================
     APPLIED PURCHASES
     ======================================== */

  it('SH17 - should exclude applied purchases from restock calculations', () => {
    const { result } =
      renderShoppingList()

    expect(
      result.current.shopping.restockItems,
    ).toHaveLength(6)

    act(() => {
      requireMutationSuccess(
        result.current.home.executeAction({
          type: 'purchase/apply',
          payload: {
            shoppingItemId:
              TEST_SHOPPING_IDS.rice,
            applicationId:
              'test-application-sh17',
            movementId:
              'test-purchase-movement-sh17',
            metadata: createTestMetadata(),
          },
        }),
      )
    })

    expect(
      result.current.shopping.appliedItemIds.has(
        TEST_SHOPPING_IDS.rice,
      ),
    ).toBe(true)

    expect(
      result.current.shopping.items,
    ).toHaveLength(6)

    expect(
      result.current.shopping.restockItems,
    ).toHaveLength(5)

    expect(
      result.current.shopping.restockItems.some(
        (item) =>
          item.id === TEST_SHOPPING_IDS.rice,
      ),
    ).toBe(false)

    expect(
      findItem(
        result.current.shopping.items,
        TEST_SHOPPING_IDS.rice,
      ).purchased,
    ).toBe(true)

    const rice =
      result.current.shopping.products.find(
        (product) =>
          product.id === TEST_PRODUCT_IDS.rice,
      )

    expect(
      rice?.inventory?.currentStock,
    ).toBe(2)

    act(() => {
      requireMutationSuccess(
        result.current.home.executeAction({
          type: 'inventory/adjust-stock',
          payload: {
            adjustment: {
              homeProductId:
                TEST_INVENTORY_IDS.rice,
              delta: -2,
              reason: 'consumption',
            },
            movementId:
              'test-consumption-movement-sh17',
            metadata: createTestMetadata(),
          },
        }),
      )
    })

    const updatedRice =
      result.current.shopping.products.find(
        (product) =>
          product.id === TEST_PRODUCT_IDS.rice,
      )

    if (!updatedRice) {
      throw new Error(
        'Expected rice in the shopping catalog.',
      )
    }

    expect(
      getProductRestock(
        updatedRice,
        result.current.shopping.restockItems,
      ),
    ).toMatchObject({
      currentStock: 0,
      minimumStock: 2,
      purchasedQuantity: 0,
      missingQuantity: 2,
      status: 'needed',
    })
  })

  /* ========================================
     LOCAL FILTERS
     ======================================== */

  it('SH18 - should filter visible items without modifying shared data', () => {
    const { result } =
      renderShoppingList()

    const before =
      result.current.home.state

    act(() => {
      result.current.shopping.setFilters({
        query: 'leche',
        status: 'pending',
        category: '',
      })
    })

    expect(
      result.current.shopping.visibleItems,
    ).toHaveLength(1)

    expect(
      result.current.shopping.visibleItems[0]?.id,
    ).toBe(TEST_SHOPPING_IDS.milk)

    expect(
      result.current.shopping.activeFilterCount,
    ).toBe(2)

    expect(
      result.current.shopping.hasActiveFilters,
    ).toBe(true)

    expect(
      result.current.home.state,
    ).toBe(before)

    act(() => {
      result.current.shopping.clearFilters()
    })

    expect(
      result.current.shopping.filters,
    ).toEqual(DEFAULT_SHOPPING_FILTERS)

    expect(
      result.current.shopping.visibleItems,
    ).toHaveLength(6)

    expect(
      result.current.shopping.hasActiveFilters,
    ).toBe(false)
  })

  /* ========================================
     MULTIPLE CONSUMERS
     ======================================== */

  it('SH19 - should synchronize multiple consumers while keeping their filters independent', () => {
    const { result } = renderHook(
      () => ({
        first: useShoppingList(),
        second: useShoppingList(),
      }),
      {
        wrapper: createWrapper(
          createHomeDataFixture(),
        ),
      },
    )

    act(() => {
      result.current.first.setFilters({
        query: 'leche',
        status: 'all',
        category: '',
      })
    })

    expect(
      result.current.first.visibleItems,
    ).toHaveLength(1)

    expect(
      result.current.second.visibleItems,
    ).toHaveLength(6)

    act(() => {
      result.current.second.updateQuantity(
        TEST_SHOPPING_IDS.milk,
        9,
      )
    })

    expect(
      findItem(
        result.current.first.items,
        TEST_SHOPPING_IDS.milk,
      ).quantity,
    ).toBe(9)

    expect(
      findItem(
        result.current.second.items,
        TEST_SHOPPING_IDS.milk,
      ).quantity,
    ).toBe(9)

    expect(
      result.current.first.filters.query,
    ).toBe('leche')

    expect(
      result.current.second.filters.query,
    ).toBe('')
  })

  /* ========================================
     SHARED DEMO RESET
     ======================================== */

  it('SH20 - should reset shared data, filters and feedback', () => {
    const initialState =
      createHomeDataFixture()

    const { result } =
      renderShoppingList(initialState)

    act(() => {
      result.current.shopping.addItem(
        createCustomItem(),
      )

      result.current.shopping.updateQuantity(
        TEST_SHOPPING_IDS.milk,
        10,
      )

      requireMutationSuccess(
        result.current.home.executeAction({
          type: 'inventory/adjust-stock',
          payload: {
            adjustment: {
              homeProductId:
                TEST_INVENTORY_IDS.milk,
              delta: 4,
              reason: 'manual',
            },
            movementId: 'test-movement-sh20',
            metadata: createTestMetadata(),
          },
        }),
      )

      result.current.shopping.setFilters({
        query: 'leche',
        status: 'pending',
        category: '',
      })

      result.current.shopping.updateQuantity(
        TEST_SHOPPING_IDS.milk,
        0,
      )
    })

    expect(
      result.current.shopping.items,
    ).toHaveLength(7)

    expect(
      result.current.shopping.hasActiveFilters,
    ).toBe(true)

    expect(
      result.current.shopping.actionMessage,
    ).not.toBe('')

    expect(
      result.current.shopping.demoVersion,
    ).toBe(0)

    act(() => {
      result.current.shopping.resetDemo()
    })

    expect(
      result.current.shopping.items,
    ).toEqual(initialState.shoppingItems)

    expect(
      result.current.home.state.homeProducts,
    ).toEqual(initialState.homeProducts)

    expect(
      result.current.home.state.stockMovements,
    ).toEqual(initialState.stockMovements)

    expect(
      result.current.shopping.filters,
    ).toEqual(DEFAULT_SHOPPING_FILTERS)

    expect(
      result.current.shopping.actionMessage,
    ).toBe('')

    expect(
      result.current.shopping.hasActiveFilters,
    ).toBe(false)

    expect(
      result.current.shopping.visibleItems,
    ).toHaveLength(6)

    expect(
      result.current.shopping.appliedItemIds.size,
    ).toBe(0)

    expect(
      result.current.shopping.demoVersion,
    ).toBe(1)
  })
})