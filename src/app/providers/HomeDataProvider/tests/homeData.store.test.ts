
import {
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  createHomeDataStore,
} from '../homeData.store'

import {
  createDemoHomeDataState,
} from '../homeData.initialState'

import type {
  HomeInventoryAction,
  HomeShoppingAction,
  HomePurchaseAction,
} from '../homeData.types'

import {
  createHomeDataFixture,
  createTestMetadata,
  requireMutationSuccess,
  requireMutationError,
  deepFreeze,
  TEST_INVENTORY_IDS,
  TEST_SHOPPING_IDS,
  TEST_PRODUCT_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - HOME DATA STORE TESTS
   ======================================== */

/* ========================================
   TEST HELPERS
   ======================================== */

function createStockAction(
  delta: number,
  movementId = 'test-store-movement-1',
): HomeInventoryAction {
  return {
    type: 'inventory/adjust-stock',

    payload: {
      adjustment: {
        homeProductId: TEST_INVENTORY_IDS.milk,

        delta,

        reason: 'manual',
      },

      movementId,

      metadata: createTestMetadata(),
    },
  }
}

function createToggleAction(
  purchased: boolean,
  itemId: string = TEST_SHOPPING_IDS.milk,
): HomeShoppingAction {
  return {
    type: 'shopping/toggle',

    payload: {
      itemId,

      purchased,
    },
  }
}

function createDuplicateAction(
  mergeId?: string,
): HomeShoppingAction {
  return {
    type: 'shopping/add',

    payload: {
      itemId: 'test-store-shopping-1',

      item: {
        productId: TEST_PRODUCT_IDS.milk,

        homeProductId: TEST_INVENTORY_IDS.milk,

        name: 'Leche entera',

        quantity: 2,

        unit: 'litros',

        category: 'Lácteos',

        icon: 'milk',
      },

      ...(mergeId !== undefined
        ? { mergeId }
        : {}),
    },
  }
}

function createPurchaseAction(
  applicationId = 'test-store-application-1',
  movementId = 'test-store-purchase-1',
): HomePurchaseAction {
  return {
    type: 'purchase/apply',

    payload: {
      shoppingItemId: TEST_SHOPPING_IDS.rice,

      applicationId,

      movementId,

      metadata: createTestMetadata(),
    },
  }
}

/* ========================================
   INITIALIZATION
   ======================================== */

describe('HomeDataStore initialization', () => {
  it('should initialize the provided state', () => {
    const initialState = createHomeDataFixture()

    const store = createHomeDataStore(initialState)

    expect(store.getSnapshot()).toEqual(initialState)
  })

  it('should initialize the demo state', () => {
    const initialState = createDemoHomeDataState()

    const store = createHomeDataStore(initialState)

    expect(store.getSnapshot()).toEqual(initialState)
  })

  it('should clone the provided initial state', () => {
    const initialState = createHomeDataFixture()

    const store = createHomeDataStore(initialState)

    expect(store.getSnapshot()).not.toBe(initialState)

    expect(store.getSnapshot().homeProducts).not.toBe(
      initialState.homeProducts,
    )

    expect(store.getSnapshot().catalog).not.toBe(
      initialState.catalog,
    )
  })

  it('should keep independent initial and current snapshots', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    expect(store.getSnapshot()).toEqual(
      store.getInitialSnapshot(),
    )

    expect(store.getSnapshot()).not.toBe(
      store.getInitialSnapshot(),
    )

    expect(store.getSnapshot().homeProducts).not.toBe(
      store.getInitialSnapshot().homeProducts,
    )
  })

  it('should initialize from a frozen state', () => {
    const initialState = deepFreeze(
      createHomeDataFixture(),
    )

    const store = createHomeDataStore(initialState)

    expect(store.getSnapshot()).toEqual(initialState)
  })
})

/* ========================================
   SNAPSHOT STABILITY
   ======================================== */

describe('HomeDataStore snapshots', () => {
  it('should return a stable current snapshot', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const first = store.getSnapshot()

    expect(store.getSnapshot()).toBe(first)

    expect(store.getSnapshot()).toBe(first)
  })

  it('should return a stable initial snapshot', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const first = store.getInitialSnapshot()

    expect(store.getInitialSnapshot()).toBe(first)
  })

  it('should replace the current snapshot after a mutation', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = store.getSnapshot()

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(store.getSnapshot()).not.toBe(previous)
  })

  it('should preserve the initial snapshot after a mutation', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initial = store.getInitialSnapshot()

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(store.getInitialSnapshot()).toBe(initial)

    expect(initial).toEqual(createHomeDataFixture())
  })

  it('should preserve previous snapshots', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = deepFreeze(
      store.getSnapshot(),
    )

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    const previousMilk = previous.homeProducts.find(
      (item) => item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(previousMilk?.stock).toBe(1)

    expect(previous.stockMovements).toHaveLength(5)
  })
})

/* ========================================
   SUBSCRIPTIONS
   ======================================== */

describe('HomeDataStore subscriptions', () => {
  it('should not notify when subscribing', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    store.subscribe(listener)

    expect(listener).not.toHaveBeenCalled()
  })

  it('should notify after a successful mutation', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should update the state before notifying', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn(() => {
      const milk = store.getSnapshot().homeProducts.find(
        (item) => item.id === TEST_INVENTORY_IDS.milk,
      )

      expect(milk?.stock).toBe(3)
    })

    store.subscribe(listener)

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should notify multiple subscribers', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const first = vi.fn()

    const second = vi.fn()

    store.subscribe(first)

    store.subscribe(second)

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(first).toHaveBeenCalledTimes(1)

    expect(second).toHaveBeenCalledTimes(1)
  })

  it('should stop notifying unsubscribed listeners', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    const unsubscribe = store.subscribe(listener)

    unsubscribe()

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(listener).not.toHaveBeenCalled()
  })

  it('should allow repeated unsubscription', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    const unsubscribe = store.subscribe(listener)

    expect(() => {
      unsubscribe()

      unsubscribe()
    }).not.toThrow()

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(listener).not.toHaveBeenCalled()
  })

  it('should preserve other active subscriptions', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const first = vi.fn()

    const second = vi.fn()

    const unsubscribe = store.subscribe(first)

    store.subscribe(second)

    unsubscribe()

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(first).not.toHaveBeenCalled()

    expect(second).toHaveBeenCalledTimes(1)
  })

  it('should skip listeners removed during notification', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const second = vi.fn()

    let unsubscribeSecond: () => void = () => {}

    const first = vi.fn(() => {
      unsubscribeSecond()
    })

    store.subscribe(first)

    unsubscribeSecond = store.subscribe(second)

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(first).toHaveBeenCalledTimes(1)

    expect(second).not.toHaveBeenCalled()
  })

  it('should notify newly subscribed listeners on subsequent changes', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const second = vi.fn()

    const first = vi.fn(() => {
      store.subscribe(second)
    })

    store.subscribe(first)

    requireMutationSuccess(
      store.executeAction(
        createStockAction(1, 'movement-first'),
      ),
    )

    expect(second).not.toHaveBeenCalled()

    requireMutationSuccess(
      store.executeAction(
        createStockAction(1, 'movement-second'),
      ),
    )

    expect(second).toHaveBeenCalledTimes(1)
  })
})

/* ========================================
   ACTION EXECUTION
   ======================================== */

describe('HomeDataStore action execution', () => {
  it('should return the committed state immediately', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const result = store.executeAction(
      createStockAction(2),
    )

    const nextState = requireMutationSuccess(result)

    expect(nextState).toBe(store.getSnapshot())
  })

  it('should apply a stock adjustment exactly once', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initialMovementCount =
      store.getSnapshot().stockMovements.length

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    const state = store.getSnapshot()

    const milk = state.homeProducts.find(
      (item) => item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk?.stock).toBe(3)

    expect(state.stockMovements).toHaveLength(
      initialMovementCount + 1,
    )
  })

  it('should use the latest state for consecutive actions', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationSuccess(
      store.executeAction(
        createStockAction(2, 'movement-first'),
      ),
    )

    requireMutationSuccess(
      store.executeAction(
        createStockAction(3, 'movement-second'),
      ),
    )

    const state = store.getSnapshot()

    const milk = state.homeProducts.find(
      (item) => item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk?.stock).toBe(6)

    expect(state.stockMovements).toHaveLength(7)

    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('should validate consecutive actions against updated stock', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    requireMutationSuccess(
      store.executeAction(
        createStockAction(-1, 'movement-consume'),
      ),
    )

    const previous = store.getSnapshot()

    const result = store.executeAction(
      createStockAction(-1, 'movement-invalid'),
    )

    requireMutationError(
      result,
      'INVALID_STOCK',
    )

    expect(store.getSnapshot()).toBe(previous)
  })

  it('should preserve state after a rejected action', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = store.getSnapshot()

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationError(
      store.executeAction(createStockAction(-100)),
      'INVALID_STOCK',
    )

    expect(store.getSnapshot()).toBe(previous)

    expect(listener).not.toHaveBeenCalled()
  })

  it('should not notify after a successful no-op', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = store.getSnapshot()

    const listener = vi.fn()

    store.subscribe(listener)

    const result = store.executeAction(
      createToggleAction(false),
    )

    expect(
      requireMutationSuccess(result),
    ).toBe(previous)

    expect(store.getSnapshot()).toBe(previous)

    expect(listener).not.toHaveBeenCalled()
  })

  it('should allow valid actions after a rejected action', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    requireMutationError(
      store.executeAction(createStockAction(-100)),
      'INVALID_STOCK',
    )

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    const milk = store.getSnapshot().homeProducts.find(
      (item) => item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk?.stock).toBe(3)
  })
})

/* ========================================
   SHOPPING DUPLICATES
   ======================================== */

describe('HomeDataStore shopping duplicates', () => {
  it('should return duplicates without changing state', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = store.getSnapshot()

    const listener = vi.fn()

    store.subscribe(listener)

    const result = store.executeAction(
      createDuplicateAction(),
    )

    expect(result.status).toBe('duplicate')

    if (result.status === 'duplicate') {
      expect(result.item.id).toBe(
        TEST_SHOPPING_IDS.milk,
      )
    }

    expect(store.getSnapshot()).toBe(previous)

    expect(listener).not.toHaveBeenCalled()
  })

  it('should merge a confirmed duplicate', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationSuccess(
      store.executeAction(
        createDuplicateAction(TEST_SHOPPING_IDS.milk),
      ),
    )

    const state = store.getSnapshot()

    const milk = state.shoppingItems.find(
      (item) => item.id === TEST_SHOPPING_IDS.milk,
    )

    expect(milk?.quantity).toBe(5)

    expect(state.shoppingItems).toHaveLength(6)

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should reject a stale duplicate confirmation', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = store.getSnapshot()

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationError(
      store.executeAction(
        createDuplicateAction('invalid-merge-id'),
      ),
      'STALE_CONFIRMATION',
    )

    expect(store.getSnapshot()).toBe(previous)

    expect(listener).not.toHaveBeenCalled()
  })
})

/* ========================================
   PURCHASE APPLICATION
   ======================================== */

describe('HomeDataStore purchase application', () => {
  it('should not update inventory when marking an item as purchased', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = store.getSnapshot()

    requireMutationSuccess(
      store.executeAction(createToggleAction(true)),
    )

    const state = store.getSnapshot()

    expect(state.homeProducts).toBe(
      previous.homeProducts,
    )

    expect(state.stockMovements).toBe(
      previous.stockMovements,
    )

    expect(state.purchaseApplications).toHaveLength(0)
  })

  it('should apply a purchase atomically', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn(() => {
      const state = store.getSnapshot()

      const rice = state.homeProducts.find(
        (item) => item.id === TEST_INVENTORY_IDS.rice,
      )

      expect(rice?.stock).toBe(2)

      expect(state.stockMovements).toHaveLength(6)

      expect(state.purchaseApplications).toHaveLength(1)
    })

    store.subscribe(listener)

    requireMutationSuccess(
      store.executeAction(createPurchaseAction()),
    )

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should prevent repeated purchase application', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationSuccess(
      store.executeAction(createPurchaseAction()),
    )

    const previous = store.getSnapshot()

    requireMutationError(
      store.executeAction(
        createPurchaseAction(
          'test-store-application-2',
          'test-store-purchase-2',
        ),
      ),
      'PURCHASE_ALREADY_APPLIED',
    )

    expect(store.getSnapshot()).toBe(previous)

    expect(listener).toHaveBeenCalledTimes(1)

    expect(
      store.getSnapshot().purchaseApplications,
    ).toHaveLength(1)
  })
})

/* ========================================
   STORE ISOLATION
   ======================================== */

describe('HomeDataStore isolation', () => {
  it('should create independent store instances', () => {
    const initialState = createHomeDataFixture()

    const first = createHomeDataStore(initialState)

    const second = createHomeDataStore(initialState)

    expect(first).not.toBe(second)

    expect(first.getSnapshot()).toEqual(
      second.getSnapshot(),
    )

    expect(first.getSnapshot()).not.toBe(
      second.getSnapshot(),
    )
  })

  it('should not share mutations between stores', () => {
    const initialState = createHomeDataFixture()

    const first = createHomeDataStore(initialState)

    const second = createHomeDataStore(initialState)

    const secondSnapshot = second.getSnapshot()

    requireMutationSuccess(
      first.executeAction(createStockAction(2)),
    )

    expect(second.getSnapshot()).toBe(secondSnapshot)

    expect(second.getSnapshot()).toEqual(initialState)

    expect(first.getSnapshot()).not.toEqual(
      second.getSnapshot(),
    )
  })

  it('should not share subscriptions between stores', () => {
    const first = createHomeDataStore(
      createHomeDataFixture(),
    )

    const second = createHomeDataStore(
      createHomeDataFixture(),
    )

    const firstListener = vi.fn()

    const secondListener = vi.fn()

    first.subscribe(firstListener)

    second.subscribe(secondListener)

    requireMutationSuccess(
      first.executeAction(createStockAction(2)),
    )

    expect(firstListener).toHaveBeenCalledTimes(1)

    expect(secondListener).not.toHaveBeenCalled()
  })
})

/* ========================================
   DEMO RESET
   ======================================== */

describe('HomeDataStore demo reset', () => {
  it('should restore all initial collections', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    requireMutationSuccess(
      store.executeAction(createToggleAction(true)),
    )

    requireMutationSuccess(
      store.executeAction(createPurchaseAction()),
    )

    const result = store.resetDemo()

    const state = requireMutationSuccess(result)

    expect(state).toEqual({
      ...createHomeDataFixture(),

      demoVersion: 1,
    })

    expect(state).toBe(store.getSnapshot())
  })

  it('should increment the demo version on every reset', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    requireMutationSuccess(store.resetDemo())

    requireMutationSuccess(store.resetDemo())

    requireMutationSuccess(store.resetDemo())

    expect(store.getSnapshot().demoVersion).toBe(3)
  })

  it('should notify once per reset', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationSuccess(store.resetDemo())

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should preserve subscriptions after resetting', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const listener = vi.fn()

    store.subscribe(listener)

    requireMutationSuccess(store.resetDemo())

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('should preserve the original initial snapshot', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initial = store.getInitialSnapshot()

    requireMutationSuccess(
      store.executeAction(createStockAction(2)),
    )

    requireMutationSuccess(store.resetDemo())

    expect(store.getInitialSnapshot()).toBe(initial)

    expect(initial.demoVersion).toBe(0)

    expect(initial).toEqual(createHomeDataFixture())
  })

  it('should allow a purchase again after resetting the demo', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    requireMutationSuccess(
      store.executeAction(createPurchaseAction()),
    )

    requireMutationSuccess(store.resetDemo())

    requireMutationSuccess(
      store.executeAction(createPurchaseAction()),
    )

    expect(
      store.getSnapshot().purchaseApplications,
    ).toHaveLength(1)
  })

  it('should not reset another store instance', () => {
    const first = createHomeDataStore(
      createHomeDataFixture(),
    )

    const second = createHomeDataStore(
      createHomeDataFixture(),
    )

    requireMutationSuccess(
      second.executeAction(createStockAction(2)),
    )

    const secondSnapshot = second.getSnapshot()

    requireMutationSuccess(first.resetDemo())

    expect(second.getSnapshot()).toBe(secondSnapshot)

    expect(second.getSnapshot().demoVersion).toBe(0)
  })
})
