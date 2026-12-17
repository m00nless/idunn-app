
// @vitest-environment jsdom

import type { ReactNode } from 'react'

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
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import {
  createHomeDataFixture,
  TEST_PRODUCT_IDS,
  TEST_INVENTORY_IDS,
  TEST_TIMESTAMP,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  useInventory,
} from '../hooks/useInventory'

import {
  DEFAULT_INVENTORY_FILTERS,
  MAX_INVENTORY_STOCK,
} from '../constants/inventory.constants'

import type {
  InventoryItemData,
} from '../types/inventory.types'

/* =========================================
   IDUNN - INVENTORY HOOK INTEGRATION TESTS
   ========================================= */

/* =========================================
   TEST HELPERS
   ========================================= */

function createWrapper(
  initialState: HomeDataState =
    createHomeDataFixture(),
) {
  return function Wrapper({
    children,
  }: {
    children: ReactNode
  }) {
    return (
      <HomeDataProvider initialState={initialState}>
        {children}
      </HomeDataProvider>
    )
  }
}

function renderInventory(
  initialState?: HomeDataState,
) {
  return renderHook(
    () => useInventory(),
    {
      wrapper: createWrapper(initialState),
    },
  )
}

function findItem(
  items: readonly InventoryItemData[],
  itemId: string = TEST_INVENTORY_IDS.milk,
): InventoryItemData {
  const item = items.find(
    (entry) => entry.id === itemId,
  )

  if (!item) {
    throw new Error(
      `Inventory item not found: ${itemId}`,
    )
  }

  return item
}

/* =========================================
   INITIALIZATION
   ========================================= */

describe('useInventory initialization', () => {
  it('should expose the current home identifier', () => {
    const { result } = renderInventory()

    expect(
      result.current.demoHomeId,
    ).toBe('demo')
  })

  it('should load the shared inventory', () => {
    const { result } = renderInventory()

    expect(
      result.current.items,
    ).toHaveLength(7)
  })

  it('should load shared stock movements', () => {
    const { result } = renderInventory()

    expect(
      result.current.movements,
    ).toHaveLength(5)
  })

  it('should expose catalog and categories', () => {
    const { result } = renderInventory()

    expect(
      result.current.catalog,
    ).toHaveLength(12)

    expect(
      result.current.categories,
    ).toHaveLength(7)
  })

  it('should calculate inventory counts', () => {
    const { result } = renderInventory()

    expect(
      result.current.counts,
    ).toEqual({
      total: 7,
      lowStock: 5,
      empty: 2,
      sufficient: 2,
    })
  })

  it('should initialize the local interface', () => {
    const { result } = renderInventory()

    expect(result.current.error).toBeNull()

    expect(result.current.dialog).toBeNull()

    expect(
      result.current.selectedItem,
    ).toBeUndefined()

    expect(
      result.current.demoVersion,
    ).toBe(0)

    expect(
      result.current.filters,
    ).toEqual(DEFAULT_INVENTORY_FILTERS)

    expect(
      result.current.hasActiveFilters,
    ).toBe(false)
  })
})

/* =========================================
   INVENTORY FILTERS
   ========================================= */

describe('useInventory filters', () => {
  it('should filter products by search query', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        query: 'Leche entera',
      })
    })

    expect(
      result.current.visibleItems,
    ).toHaveLength(1)

    expect(
      result.current.visibleItems[0]?.product.name,
    ).toBe('Leche entera')
  })

  it('should filter products by location', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleLocationChange('pantry')
    })

    expect(
      result.current.visibleItems,
    ).toHaveLength(2)

    expect(
      result.current.visibleItems.every(
        (item) => item.location === 'pantry',
      ),
    ).toBe(true)
  })

  it('should filter products with low stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        stock: 'low',
      })
    })

    expect(
      result.current.visibleItems,
    ).toHaveLength(5)
  })

  it('should calculate location items independently of search', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        location: 'fridge',
        query: 'Leche entera',
      })
    })

    expect(
      result.current.visibleItems,
    ).toHaveLength(1)

    expect(
      result.current.locationItems,
    ).toHaveLength(5)
  })

  it('should detect active filters', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleLocationChange('fridge')
    })

    expect(
      result.current.hasActiveFilters,
    ).toBe(true)
  })

  it('should restore default filters', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        query: 'Leche',
        location: 'fridge',
        stock: 'low',
      })
    })

    act(() => {
      result.current.clearFilters()
    })

    expect(
      result.current.filters,
    ).toEqual(DEFAULT_INVENTORY_FILTERS)

    expect(
      result.current.visibleItems,
    ).toHaveLength(7)

    expect(
      result.current.hasActiveFilters,
    ).toBe(false)
  })
})

/* =========================================
   INVENTORY DIALOGS
   ========================================= */

describe('useInventory dialogs', () => {
  it('should open the add product dialog', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openAddDialog()
    })

    expect(
      result.current.dialog,
    ).toEqual({
      kind: 'add',
    })
  })

  it('should open the stock movement dialog', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openMovementDialog(
        findItem(result.current.items),
      )
    })

    expect(
      result.current.dialog,
    ).toEqual({
      kind: 'movement',
      itemId: TEST_INVENTORY_IDS.milk,
    })

    expect(
      result.current.selectedItem?.id,
    ).toBe(TEST_INVENTORY_IDS.milk)
  })

  it('should open the edit product dialog', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openEditDialog(
        findItem(result.current.items),
      )
    })

    expect(
      result.current.dialog,
    ).toEqual({
      kind: 'edit',
      itemId: TEST_INVENTORY_IDS.milk,
    })
  })

  it('should open the stock history dialog', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openHistoryDialog(
        findItem(result.current.items),
      )
    })

    expect(
      result.current.dialog,
    ).toEqual({
      kind: 'history',
      itemId: TEST_INVENTORY_IDS.milk,
    })
  })

  it('should close the active dialog', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openAddDialog()
    })

    act(() => {
      result.current.closeDialog()
    })

    expect(result.current.dialog).toBeNull()

    expect(
      result.current.selectedItem,
    ).toBeUndefined()
  })

  it('should reject a dialog for an unknown product', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openEditDialog({
        ...findItem(result.current.items),
        id: 'unknown-inventory',
      })
    })

    expect(result.current.dialog).toBeNull()

    expect(
      result.current.error,
    ).not.toBeNull()
  })

  it('should reject editing archived products', () => {
    const initialState = createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.map(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk
            ? {
                ...entry,
                product: {
                  ...entry.product,
                  archivedAt: TEST_TIMESTAMP,
                },
              }
            : entry,
      ),
    })

    const { result } = renderInventory(state)

    act(() => {
      result.current.openEditDialog(
        findItem(result.current.items),
      )
    })

    expect(result.current.dialog).toBeNull()

    expect(
      result.current.error,
    ).not.toBeNull()
  })

  it('should allow viewing archived product history', () => {
    const initialState = createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.map(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk
            ? {
                ...entry,
                product: {
                  ...entry.product,
                  archivedAt: TEST_TIMESTAMP,
                },
              }
            : entry,
      ),
    })

    const { result } = renderInventory(state)

    act(() => {
      result.current.openHistoryDialog(
        findItem(result.current.items),
      )
    })

    expect(
      result.current.dialog?.kind,
    ).toBe('history')

    expect(result.current.error).toBeNull()
  })
})

/* =========================================
   ADD INVENTORY PRODUCTS
   ========================================= */

describe('useInventory add product', () => {
  it('should add a catalog product to inventory', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openAddDialog()
    })

    act(() => {
      result.current.handleAddProduct({
        productId: TEST_PRODUCT_IDS.coffee,
        stock: 3,
        minStock: 1,
        location: 'pantry',
      })
    })

    expect(
      result.current.items,
    ).toHaveLength(8)

    const coffee = result.current.items.find(
      (item) =>
        item.productId === TEST_PRODUCT_IDS.coffee,
    )

    expect(coffee).toMatchObject({
      stock: 3,
      minStock: 1,
      location: 'pantry',
    })

    expect(result.current.dialog).toBeNull()

    expect(result.current.error).toBeNull()
  })

  it('should register an initial stock movement', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openAddDialog()
    })

    act(() => {
      result.current.handleAddProduct({
        productId: TEST_PRODUCT_IDS.coffee,
        stock: 3,
        minStock: 1,
        location: 'pantry',
      })
    })

    const coffee = result.current.items.find(
      (item) =>
        item.productId === TEST_PRODUCT_IDS.coffee,
    )

    expect(coffee).toBeDefined()

    expect(
      result.current.movements,
    ).toHaveLength(6)

    expect(
      result.current.movements.find(
        (movement) =>
          movement.homeProductId === coffee?.id,
      ),
    ).toMatchObject({
      delta: 3,
      stockAfter: 3,
      reason: 'initial',
      userId: null,
    })
  })

  it('should not create an initial movement for zero stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openAddDialog()
    })

    act(() => {
      result.current.handleAddProduct({
        productId: TEST_PRODUCT_IDS.coffee,
        stock: 0,
        minStock: 1,
        location: null,
      })
    })

    expect(
      result.current.items,
    ).toHaveLength(8)

    expect(
      result.current.movements,
    ).toHaveLength(5)
  })

  it('should reject duplicate inventory products', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openAddDialog()
    })

    act(() => {
      result.current.handleAddProduct({
        productId: TEST_PRODUCT_IDS.milk,
        stock: 3,
        minStock: 1,
        location: 'fridge',
      })
    })

    expect(
      result.current.items,
    ).toHaveLength(7)

    expect(
      result.current.dialog?.kind,
    ).toBe('add')

    expect(
      result.current.error,
    ).not.toBeNull()
  })

  it('should reject invalid initial stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openAddDialog()
    })

    act(() => {
      result.current.handleAddProduct({
        productId: TEST_PRODUCT_IDS.coffee,
        stock: -1,
        minStock: 1,
        location: 'pantry',
      })
    })

    expect(
      result.current.items,
    ).toHaveLength(7)

    expect(
      result.current.movements,
    ).toHaveLength(5)

    expect(
      result.current.error,
    ).not.toBeNull()
  })

  it('should ignore submissions without an add dialog', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAddProduct({
        productId: TEST_PRODUCT_IDS.coffee,
        stock: 3,
        minStock: 1,
        location: 'pantry',
      })
    })

    expect(
      result.current.items,
    ).toHaveLength(7)

    expect(result.current.error).toBeNull()
  })
})

/* =========================================
   EDIT INVENTORY PRODUCTS
   ========================================= */

describe('useInventory edit product', () => {
  it('should update minimum stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openEditDialog(
        findItem(result.current.items),
      )
    })

    act(() => {
      result.current.handleEditProduct({
        minStock: 5,
        location: 'fridge',
      })
    })

    expect(
      findItem(result.current.items).minStock,
    ).toBe(5)

    expect(result.current.dialog).toBeNull()
  })

  it('should update storage location', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openEditDialog(
        findItem(result.current.items),
      )
    })

    act(() => {
      result.current.handleEditProduct({
        minStock: 3,
        location: 'pantry',
      })
    })

    expect(
      findItem(result.current.items).location,
    ).toBe('pantry')
  })

  it('should not change stock or movements when editing', () => {
    const { result } = renderInventory()

    const initialMovements =
      result.current.movements

    act(() => {
      result.current.openEditDialog(
        findItem(result.current.items),
      )
    })

    act(() => {
      result.current.handleEditProduct({
        minStock: 8,
        location: 'pantry',
      })
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(1)

    expect(
      result.current.movements,
    ).toEqual(initialMovements)
  })

  it('should reject invalid minimum stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openEditDialog(
        findItem(result.current.items),
      )
    })

    act(() => {
      result.current.handleEditProduct({
        minStock: -1,
        location: 'fridge',
      })
    })

    expect(
      findItem(result.current.items).minStock,
    ).toBe(3)

    expect(
      result.current.dialog?.kind,
    ).toBe('edit')

    expect(
      result.current.error,
    ).not.toBeNull()
  })

  it('should ignore editing without an edit dialog', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleEditProduct({
        minStock: 10,
        location: 'pantry',
      })
    })

    expect(
      findItem(result.current.items).minStock,
    ).toBe(3)

    expect(result.current.error).toBeNull()
  })
})

/* =========================================
   STOCK MOVEMENTS
   ========================================= */

describe('useInventory stock movements', () => {
  it('should increase stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 2,
        reason: 'manual',
      })
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(3)
  })

  it('should decrease stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: -1,
        reason: 'consumption',
      })
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(0)
  })

  it('should register the corresponding movement', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 2,
        reason: 'purchase',
      })
    })

    expect(
      result.current.movements,
    ).toHaveLength(6)

    expect(
      result.current.movements.find(
        (movement) =>
          movement.homeProductId ===
            TEST_INVENTORY_IDS.milk &&
          movement.reason === 'purchase',
      ),
    ).toMatchObject({
      delta: 2,
      stockAfter: 3,
      userId: null,
    })
  })

  it('should reject negative resulting stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: -2,
        reason: 'consumption',
      })
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(1)

    expect(
      result.current.movements,
    ).toHaveLength(5)

    expect(
      result.current.error,
    ).not.toBeNull()
  })

  it('should reject stock overflow', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: MAX_INVENTORY_STOCK,
        reason: 'manual',
      })
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(1)

    expect(
      result.current.movements,
    ).toHaveLength(5)

    expect(
      result.current.error,
    ).not.toBeNull()
  })

  it('should update derived inventory counts', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 2,
        reason: 'manual',
      })
    })

    expect(
      result.current.counts.lowStock,
    ).toBe(4)

    expect(
      result.current.counts.sufficient,
    ).toBe(3)
  })

  it('should close the movement dialog after success', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openMovementDialog(
        findItem(result.current.items),
      )
    })

    act(() => {
      result.current.handleStockMovementSubmit({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 2,
        reason: 'purchase',
      })
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(3)

    expect(result.current.dialog).toBeNull()

    expect(result.current.error).toBeNull()
  })

  it('should keep the movement dialog open after failure', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openMovementDialog(
        findItem(result.current.items),
      )
    })

    act(() => {
      result.current.handleStockMovementSubmit({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: -5,
        reason: 'consumption',
      })
    })

    expect(
      result.current.dialog?.kind,
    ).toBe('movement')

    expect(
      result.current.error,
    ).not.toBeNull()

    expect(
      findItem(result.current.items).stock,
    ).toBe(1)
  })

  it('should reject a movement for a different selected product', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.openMovementDialog(
        findItem(result.current.items),
      )
    })

    act(() => {
      result.current.handleStockMovementSubmit({
        homeProductId: TEST_INVENTORY_IDS.eggs,
        delta: 2,
        reason: 'manual',
      })
    })

    expect(
      findItem(
        result.current.items,
        TEST_INVENTORY_IDS.eggs,
      ).stock,
    ).toBe(2)

    expect(
      result.current.dialog?.kind,
    ).toBe('movement')

    expect(
      result.current.movements,
    ).toHaveLength(5)
  })
})

/* =========================================
   SHARED HOME STATE
   ========================================= */

describe('useInventory shared state', () => {
  it('should publish inventory changes to the provider', () => {
    const { result } = renderHook(
      () => ({
        inventory: useInventory(),
        home: useHomeData(),
      }),
      {
        wrapper: createWrapper(),
      },
    )

    act(() => {
      result.current.inventory.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 2,
        reason: 'manual',
      })
    })

    const sharedItem =
      result.current.home.state.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

    expect(sharedItem?.stock).toBe(3)
  })

  it('should react to external shared state mutations', () => {
    const { result } = renderHook(
      () => ({
        inventory: useInventory(),
        home: useHomeData(),
      }),
      {
        wrapper: createWrapper(),
      },
    )

    act(() => {
      result.current.home.executeAction({
        type: 'inventory/adjust-stock',
        payload: {
          adjustment: {
            homeProductId: TEST_INVENTORY_IDS.milk,
            delta: 4,
            reason: 'manual',
          },
          movementId: 'external-movement',
          metadata: {
            timestamp: TEST_TIMESTAMP,
            userId: null,
          },
        },
      })
    })

    expect(
      findItem(
        result.current.inventory.items,
      ).stock,
    ).toBe(5)

    expect(
      result.current.inventory.movements,
    ).toHaveLength(6)
  })

  it('should synchronize multiple inventory consumers', () => {
    const { result } = renderHook(
      () => ({
        first: useInventory(),
        second: useInventory(),
      }),
      {
        wrapper: createWrapper(),
      },
    )

    act(() => {
      result.current.first.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 2,
        reason: 'manual',
      })
    })

    expect(
      findItem(result.current.first.items).stock,
    ).toBe(3)

    expect(
      findItem(result.current.second.items).stock,
    ).toBe(3)

    expect(
      result.current.first.movements,
    ).toEqual(
      result.current.second.movements,
    )
  })

  it('should preserve consecutive stock adjustments', () => {
    const { result } = renderInventory()

    act(() => {
      const adjust =
        result.current.handleAdjustStock

      adjust({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 1,
        reason: 'manual',
      })

      adjust({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 1,
        reason: 'manual',
      })

      adjust({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 1,
        reason: 'manual',
      })
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(4)

    expect(
      result.current.movements,
    ).toHaveLength(8)
  })
})

/* =========================================
   RESET DEMONSTRATION
   ========================================= */

describe('useInventory reset demonstration', () => {
  it('should restore initial inventory stock', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 5,
        reason: 'manual',
      })
    })

    act(() => {
      result.current.resetDemo()
    })

    expect(
      findItem(result.current.items).stock,
    ).toBe(1)
  })

  it('should restore initial stock movements', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleAdjustStock({
        homeProductId: TEST_INVENTORY_IDS.milk,
        delta: 2,
        reason: 'manual',
      })
    })

    act(() => {
      result.current.resetDemo()
    })

    expect(
      result.current.movements,
    ).toHaveLength(5)
  })

  it('should reset filters and close dialogs', () => {
    const { result } = renderInventory()

    act(() => {
      result.current.handleLocationChange('fridge')
      result.current.openAddDialog()
    })

    act(() => {
      result.current.resetDemo()
    })

    expect(
      result.current.filters,
    ).toEqual(DEFAULT_INVENTORY_FILTERS)

    expect(result.current.dialog).toBeNull()

    expect(result.current.error).toBeNull()

    expect(
      result.current.hasActiveFilters,
    ).toBe(false)
  })

  it('should increment the shared demonstration version', () => {
    const { result } = renderHook(
      () => ({
        inventory: useInventory(),
        home: useHomeData(),
      }),
      {
        wrapper: createWrapper(),
      },
    )

    act(() => {
      result.current.inventory.resetDemo()
    })

    expect(
      result.current.inventory.demoVersion,
    ).toBe(1)

    expect(
      result.current.home.state.demoVersion,
    ).toBe(1)
  })
})


/* =========================================
   EXTERNAL RESET SYNCHRONIZATION
   ========================================= */

describe('useInventory external reset synchronization', () => {

  /* =======================================
     01. RESET LOCAL FILTERS
     ======================================= */

  it('should restore local filters after an external demonstration reset', () => {
    const { result } = renderHook(
      () => ({
        inventory: useInventory(),
        home: useHomeData(),
      }),

      {
        wrapper: createWrapper(),
      },
    )

    act(() => {
      result.current.inventory.setFilters({
        query: 'leche',

        location: 'fridge',

        stock: 'low',

        category: {
          kind: 'category',

          categoryId: 'demo-category-1',
        },
      })
    })

    expect(
      result.current.inventory.hasActiveFilters,
    ).toBe(true)

    expect(
      result.current.inventory.visibleItems,
    ).toHaveLength(1)

    const previousVersion =
      result.current.inventory.demoVersion

    act(() => {
      const resetResult =
        result.current.home.resetDemo()

      expect(
        resetResult.status,
      ).toBe('success')
    })

    expect(
      result.current.inventory.demoVersion,
    ).toBe(previousVersion + 1)

    expect(
      result.current.inventory.filters,
    ).toEqual(DEFAULT_INVENTORY_FILTERS)

    expect(
      result.current.inventory.hasActiveFilters,
    ).toBe(false)

    expect(
      result.current.inventory.visibleItems,
    ).toHaveLength(7)

    expect(
      result.current.inventory.locationItems,
    ).toHaveLength(7)

    expect(
      result.current.inventory.dialog,
    ).toBeNull()

    expect(
      result.current.inventory.error,
    ).toBeNull()
  })

  /* =======================================
     02. CLEAR PREVIOUS ERRORS
     ======================================= */

  it('should clear previous inventory errors after an external demonstration reset', () => {
    const { result } = renderHook(
      () => ({
        inventory: useInventory(),
        home: useHomeData(),
      }),

      {
        wrapper: createWrapper(),
      },
    )

    act(() => {
      result.current.inventory.handleAdjustStock({
        homeProductId:
          TEST_INVENTORY_IDS.milk,

        delta: -2,

        reason: 'consumption',
      })
    })

    expect(
      result.current.inventory.error,
    ).toEqual(expect.any(String))

    expect(
      result.current.inventory.error,
    ).not.toBe('')

    expect(
      findItem(
        result.current.inventory.items,
      ).stock,
    ).toBe(1)

    expect(
      result.current.inventory.movements,
    ).toHaveLength(5)

    act(() => {
      const resetResult =
        result.current.home.resetDemo()

      expect(
        resetResult.status,
      ).toBe('success')
    })

    expect(
      result.current.inventory.error,
    ).toBeNull()

    expect(
      result.current.inventory.dialog,
    ).toBeNull()

    expect(
      result.current.inventory.selectedItem,
    ).toBeUndefined()

    expect(
      result.current.inventory.filters,
    ).toEqual(DEFAULT_INVENTORY_FILTERS)

    expect(
      result.current.inventory.movements,
    ).toHaveLength(5)
  })

  /* =======================================
     03. MULTIPLE CONSUMER SYNCHRONIZATION
     ======================================= */

  it('should reset independent interface states across multiple inventory consumers', () => {
    const { result } = renderHook(
      () => ({
        first: useInventory(),
        second: useInventory(),
        home: useHomeData(),
      }),

      {
        wrapper: createWrapper(),
      },
    )

    const selectedProduct = findItem(
      result.current.second.items,
    )

    act(() => {
      result.current.first.handleLocationChange(
        'fridge',
      )

      result.current.first.openAddDialog()

      result.current.second.handleLocationChange(
        'pantry',
      )

      result.current.second.openHistoryDialog(
        selectedProduct,
      )
    })

    expect(
      result.current.first.filters.location,
    ).toBe('fridge')

    expect(
      result.current.second.filters.location,
    ).toBe('pantry')

    expect(
      result.current.first.dialog,
    ).toEqual({
      kind: 'add',
    })

    expect(
      result.current.second.dialog,
    ).toEqual({
      kind: 'history',

      itemId: selectedProduct.id,
    })

    act(() => {
      result.current.first.handleAdjustStock({
        homeProductId:
          TEST_INVENTORY_IDS.milk,

        delta: 3,

        reason: 'manual',
      })
    })

    expect(
      findItem(
        result.current.first.items,
      ).stock,
    ).toBe(4)

    expect(
      findItem(
        result.current.second.items,
      ).stock,
    ).toBe(4)

    // Ordinary stock mutations must not
    // reset independent interface states.

    expect(
      result.current.first.dialog?.kind,
    ).toBe('add')

    expect(
      result.current.second.dialog?.kind,
    ).toBe('history')

    const previousVersion =
      result.current.home.state.demoVersion

    act(() => {
      result.current.first.resetDemo()
    })

    expect(
      result.current.home.state.demoVersion,
    ).toBe(previousVersion + 1)

    for (const inventory of [
      result.current.first,
      result.current.second,
    ]) {
      expect(
        inventory.demoVersion,
      ).toBe(previousVersion + 1)

      expect(
        inventory.dialog,
      ).toBeNull()

      expect(
        inventory.selectedItem,
      ).toBeUndefined()

      expect(
        inventory.error,
      ).toBeNull()

      expect(
        inventory.filters,
      ).toEqual(DEFAULT_INVENTORY_FILTERS)

      expect(
        inventory.hasActiveFilters,
      ).toBe(false)

      expect(
        findItem(inventory.items).stock,
      ).toBe(1)

      expect(
        inventory.movements,
      ).toHaveLength(5)
    }

    expect(
      result.current.first.items,
    ).toEqual(
      result.current.second.items,
    )

    expect(
      result.current.first.movements,
    ).toEqual(
      result.current.second.movements,
    )
  })
})
