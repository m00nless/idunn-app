
import {
  describe,
  expect,
  it,
} from 'vitest'

import type {
  HomeDataAction,
  HomeDataState,
  HomeInventoryAction,
  HomeShoppingAction,
  HomePurchaseAction,
  HomeLifecycleAction,
} from '../homeData.types'

import {
  cloneHomeDataState,
  applyHomeDataAction,
  homeDataReducer,
} from '../homeData.reducer'

import {
  createHomeDataFixture,
  createTestMetadata,
  requireMutationSuccess,
  requireMutationError,
  deepFreeze,
  TEST_PRODUCT_IDS,
  TEST_INVENTORY_IDS,
  TEST_SHOPPING_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - HOME DATA REDUCER TESTS
   ======================================== */

/* ========================================
   TEST CONSTANTS
   ======================================== */

const NEW_INVENTORY_ID =
  'test-home-inventory-1'

const NEW_SHOPPING_ID =
  'test-home-shopping-1'

const NEW_MOVEMENT_ID =
  'test-home-movement-1'

const PURCHASE_MOVEMENT_ID =
  'test-home-purchase-movement-1'

const APPLICATION_ID =
  'test-home-application-1'

/* ========================================
   INVENTORY ACTION FACTORIES
   ======================================== */

function createInventoryAddAction(): HomeInventoryAction {
  return {
    type: 'inventory/add',

    payload: {
      values: {
        productId: TEST_PRODUCT_IDS.oatMilk,

        stock: 3,

        minStock: 2,

        location: 'fridge',
      },

      homeProductId: NEW_INVENTORY_ID,

      movementId: NEW_MOVEMENT_ID,

      metadata: createTestMetadata(),
    },
  }
}

function createInventoryEditAction(): HomeInventoryAction {
  return {
    type: 'inventory/edit',

    payload: {
      homeProductId: TEST_INVENTORY_IDS.milk,

      changes: {
        minStock: 5,

        location: 'pantry',
      },

      metadata: createTestMetadata(),
    },
  }
}

function createStockAdjustmentAction(
  delta: number = 2,
): HomeInventoryAction {
  return {
    type: 'inventory/adjust-stock',

    payload: {
      adjustment: {
        homeProductId: TEST_INVENTORY_IDS.milk,

        delta,

        reason: 'manual',
      },

      movementId: NEW_MOVEMENT_ID,

      metadata: createTestMetadata(),
    },
  }
}

/* ========================================
   SHOPPING ACTION FACTORIES
   ======================================== */

function createShoppingAddAction(
  productId: string = TEST_PRODUCT_IDS.yogurt,

  mergeId?: string,
): HomeShoppingAction {
  return {
    type: 'shopping/add',

    payload: {
      itemId: NEW_SHOPPING_ID,

      item: {
        productId,

        name: 'Yogur natural',

        quantity: 4,

        unit: 'unidades',

        category: 'Lácteos',

        icon: 'milk',
      },

      ...(mergeId !== undefined
        ? { mergeId }
        : {}),
    },
  }
}

function createShoppingToggleAction(
  purchased: boolean = true,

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

function createShoppingQuantityAction(
  quantity: number = 8,
): HomeShoppingAction {
  return {
    type: 'shopping/update-quantity',

    payload: {
      itemId: TEST_SHOPPING_IDS.milk,

      quantity,
    },
  }
}

function createShoppingEditAction(): HomeShoppingAction {
  return {
    type: 'shopping/edit',

    payload: {
      itemId: TEST_SHOPPING_IDS.milk,

      changes: {
        name: 'Leche entera',

        quantity: 5,

        unit: 'litros',
      },
    },
  }
}

function createShoppingRemoveAction(): HomeShoppingAction {
  return {
    type: 'shopping/remove',

    payload: {
      itemId: TEST_SHOPPING_IDS.milk,
    },
  }
}

/* ========================================
   PURCHASE ACTION FACTORY
   ======================================== */

function createPurchaseAction(
  shoppingItemId: string =
    TEST_SHOPPING_IDS.rice,
): HomePurchaseAction {
  return {
    type: 'purchase/apply',

    payload: {
      shoppingItemId,

      applicationId: APPLICATION_ID,

      movementId: PURCHASE_MOVEMENT_ID,

      metadata: createTestMetadata(),
    },
  }
}

/* ========================================
   RESET ACTION FACTORY
   ======================================== */

function createResetAction(
  initialState: HomeDataState =
    createHomeDataFixture(),
): HomeLifecycleAction {
  return {
    type: 'home/reset',

    payload: {
      initialState,
    },
  }
}

/* ========================================
   TEST HELPERS
   ======================================== */

function requireInventoryItem(
  state: HomeDataState,

  homeProductId: string,
) {
  const item = state.homeProducts.find(
    (current) =>
      current.id === homeProductId,
  )

  if (!item) {
    throw new Error(
      `Inventory item ${homeProductId} not found.`,
    )
  }

  return item
}

function requireShoppingItem(
  state: HomeDataState,

  shoppingItemId: string,
) {
  const item = state.shoppingItems.find(
    (current) =>
      current.id === shoppingItemId,
  )

  if (!item) {
    throw new Error(
      `Shopping item ${shoppingItemId} not found.`,
    )
  }

  return item
}

function executeAction(
  state: HomeDataState,

  action: HomeDataAction,
): HomeDataState {
  return requireMutationSuccess(
    applyHomeDataAction(
      state,
      action,
    ),
  )
}

function createModifiedHomeState(): HomeDataState {
  const initial = createHomeDataFixture()

  const inventoryUpdated = executeAction(
    initial,
    createStockAdjustmentAction(),
  )

  const shoppingUpdated = executeAction(
    inventoryUpdated,
    createShoppingAddAction(),
  )

  return executeAction(
    shoppingUpdated,
    createPurchaseAction(),
  )
}

/* ========================================
   HOME DATA REDUCER
   ======================================== */

describe('HomeDataReducer', () => {
  /* ======================================
     STATE CLONING
     ====================================== */

  describe('cloneHomeDataState', () => {
    it('should clone the complete household state', () => {
      const state = createModifiedHomeState()

      const cloned = cloneHomeDataState(state)

      expect(cloned).toEqual(state)

      expect(cloned).not.toBe(state)
    })

    it('should clone every state collection', () => {
      const state = createModifiedHomeState()

      const cloned = cloneHomeDataState(state)

      expect(cloned.catalog).not.toBe(
        state.catalog,
      )

      expect(cloned.categories).not.toBe(
        state.categories,
      )

      expect(cloned.homeProducts).not.toBe(
        state.homeProducts,
      )

      expect(cloned.stockMovements).not.toBe(
        state.stockMovements,
      )

      expect(cloned.shoppingItems).not.toBe(
        state.shoppingItems,
      )

      expect(cloned.purchaseApplications).not.toBe(
        state.purchaseApplications,
      )
    })

    it('should clone catalog entries and nested products', () => {
      const state = createHomeDataFixture()

      const cloned = cloneHomeDataState(state)

      expect(cloned.catalog[0]).not.toBe(
        state.catalog[0],
      )

      expect(cloned.catalog[0]?.product).not.toBe(
        state.catalog[0]?.product,
      )
    })

    it('should clone individual household entities', () => {
      const state = createModifiedHomeState()

      const cloned = cloneHomeDataState(state)

      expect(cloned.categories[0]).not.toBe(
        state.categories[0],
      )

      expect(cloned.homeProducts[0]).not.toBe(
        state.homeProducts[0],
      )

      expect(cloned.stockMovements[0]).not.toBe(
        state.stockMovements[0],
      )

      expect(cloned.shoppingItems[0]).not.toBe(
        state.shoppingItems[0],
      )

      expect(cloned.purchaseApplications[0]).not.toBe(
        state.purchaseApplications[0],
      )
    })

    it('should preserve home identity and demo version', () => {
      const state = createHomeDataFixture({
        demoVersion: 7,
      })

      const cloned = cloneHomeDataState(state)

      expect(cloned.homeId).toBe(state.homeId)

      expect(cloned.demoVersion).toBe(7)
    })

    it('should clone frozen states without modifying them', () => {
      const state = deepFreeze(
        createModifiedHomeState(),
      )

      const cloned = cloneHomeDataState(state)

      expect(cloned).toEqual(state)

      expect(Object.isFrozen(cloned)).toBe(false)

      expect(
        Object.isFrozen(cloned.homeProducts[0]),
      ).toBe(false)
    })

    it('should support empty household collections', () => {
      const state = createHomeDataFixture({
        catalog: [],

        categories: [],

        homeProducts: [],

        stockMovements: [],

        shoppingItems: [],

        purchaseApplications: [],
      })

      const cloned = cloneHomeDataState(state)

      expect(cloned).toEqual(state)

      expect(cloned).not.toBe(state)
    })
  })

  /* ======================================
     INVENTORY ACTION ROUTING
     ====================================== */

  describe('Inventory action routing', () => {
    it('should route inventory/add', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createInventoryAddAction(),
      )

      expect(
        requireInventoryItem(
          next,
          NEW_INVENTORY_ID,
        ),
      ).toMatchObject({
        productId: TEST_PRODUCT_IDS.oatMilk,

        stock: 3,

        minStock: 2,

        location: 'fridge',
      })
    })

    it('should route inventory/edit', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createInventoryEditAction(),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ),
      ).toMatchObject({
        stock: 1,

        minStock: 5,

        location: 'pantry',
      })
    })

    it('should route inventory/adjust-stock', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createStockAdjustmentAction(),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(3)

      expect(next.stockMovements).toHaveLength(
        state.stockMovements.length + 1,
      )
    })

    it('should propagate inventory errors', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        applyHomeDataAction(
          state,
          createStockAdjustmentAction(-100),
        ),

        'INVALID_STOCK',
      )
    })
  })

  /* ======================================
     SHOPPING ACTION ROUTING
     ====================================== */

  describe('Shopping action routing', () => {
    it('should route shopping/add', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createShoppingAddAction(),
      )

      expect(
        requireShoppingItem(
          next,
          NEW_SHOPPING_ID,
        ),
      ).toMatchObject({
        productId: TEST_PRODUCT_IDS.yogurt,

        quantity: 4,

        purchased: false,
      })
    })

    it('should route shopping/toggle', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createShoppingToggleAction(),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ).purchased,
      ).toBe(true)
    })

    it('should route shopping/update-quantity', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createShoppingQuantityAction(),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ).quantity,
      ).toBe(8)
    })

    it('should route shopping/edit', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createShoppingEditAction(),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ).quantity,
      ).toBe(5)
    })

    it('should route shopping/remove', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createShoppingRemoveAction(),
      )

      expect(
        next.shoppingItems.some(
          (item) =>
            item.id === TEST_SHOPPING_IDS.milk,
        ),
      ).toBe(false)
    })

    it('should propagate shopping errors', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        applyHomeDataAction(
          state,
          createShoppingQuantityAction(0),
        ),

        'INVALID_QUANTITY',
      )
    })

    it('should propagate duplicate results', () => {
      const state = createHomeDataFixture()

      const result = applyHomeDataAction(
        state,

        createShoppingAddAction(
          TEST_PRODUCT_IDS.milk,
        ),
      )

      expect(result.status).toBe('duplicate')

      if (result.status !== 'duplicate') {
        throw new Error(
          'Expected duplicate result.',
        )
      }

      expect(result.item).toMatchObject({
        id: TEST_SHOPPING_IDS.milk,

        quantity: 3,
      })
    })

    it('should route confirmed duplicate merges', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,

        createShoppingAddAction(
          TEST_PRODUCT_IDS.milk,

          TEST_SHOPPING_IDS.milk,
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ).quantity,
      ).toBe(7)

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length,
      )
    })
  })

  /* ======================================
     PURCHASE ACTION ROUTING
     ====================================== */

  describe('Purchase action routing', () => {
    it('should route purchase/apply', () => {
      const state = createHomeDataFixture()

      const next = executeAction(
        state,
        createPurchaseAction(),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)

      expect(
        next.purchaseApplications,
      ).toHaveLength(1)

      expect(next.stockMovements).toHaveLength(
        state.stockMovements.length + 1,
      )
    })

    it('should propagate purchase errors', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        applyHomeDataAction(
          state,

          createPurchaseAction(
            TEST_SHOPPING_IDS.milk,
          ),
        ),

        'SHOPPING_ITEM_NOT_PURCHASED',
      )
    })

    it('should prevent duplicate purchase applications', () => {
      const state = executeAction(
        createHomeDataFixture(),
        createPurchaseAction(),
      )

      requireMutationError(
        applyHomeDataAction(
          state,
          createPurchaseAction(),
        ),

        'PURCHASE_ALREADY_APPLIED',
      )
    })
  })

  /* ======================================
     HOME LIFECYCLE
     ====================================== */

  describe('home/reset', () => {
    it('should restore the initial household state', () => {
      const initial = createHomeDataFixture()

      const modified = createModifiedHomeState()

      const next = executeAction(
        modified,
        createResetAction(initial),
      )

      expect(next).toEqual({
        ...initial,

        demoVersion: 1,
      })
    })

    it('should reset inventory stock', () => {
      const modified = createModifiedHomeState()

      const next = executeAction(
        modified,
        createResetAction(),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(1)

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(0)
    })

    it('should restore initial shopping items', () => {
      const modified = createModifiedHomeState()

      const next = executeAction(
        modified,
        createResetAction(),
      )

      expect(next.shoppingItems).toHaveLength(6)

      expect(
        next.shoppingItems.some(
          (item) =>
            item.id === NEW_SHOPPING_ID,
        ),
      ).toBe(false)
    })

    it('should restore initial stock movements', () => {
      const modified = createModifiedHomeState()

      const next = executeAction(
        modified,
        createResetAction(),
      )

      expect(next.stockMovements).toHaveLength(5)
    })

    it('should clear demo purchase applications', () => {
      const modified = createModifiedHomeState()

      expect(
        modified.purchaseApplications,
      ).toHaveLength(1)

      const next = executeAction(
        modified,
        createResetAction(),
      )

      expect(
        next.purchaseApplications,
      ).toHaveLength(0)
    })

    it('should increment the current demo version', () => {
      const state = createHomeDataFixture({
        demoVersion: 5,
      })

      const next = executeAction(
        state,
        createResetAction(),
      )

      expect(next.demoVersion).toBe(6)
    })

    it('should ignore the initial state demo version when resetting', () => {
      const state = createHomeDataFixture({
        demoVersion: 3,
      })

      const initial = createHomeDataFixture({
        demoVersion: 100,
      })

      const next = executeAction(
        state,
        createResetAction(initial),
      )

      expect(next.demoVersion).toBe(4)
    })

    it('should increment the version after consecutive resets', () => {
      const initial = createHomeDataFixture()

      const first = executeAction(
        initial,
        createResetAction(),
      )

      const second = executeAction(
        first,
        createResetAction(),
      )

      expect(first.demoVersion).toBe(1)

      expect(second.demoVersion).toBe(2)
    })

    it('should clone the reset state instead of sharing references', () => {
      const state = createModifiedHomeState()

      const initial = deepFreeze(
        createHomeDataFixture(),
      )

      const next = executeAction(
        state,
        createResetAction(initial),
      )

      expect(next).not.toBe(initial)

      expect(next.catalog).not.toBe(
        initial.catalog,
      )

      expect(next.catalog[0]?.product).not.toBe(
        initial.catalog[0]?.product,
      )

      expect(next.homeProducts).not.toBe(
        initial.homeProducts,
      )

      expect(next.shoppingItems).not.toBe(
        initial.shoppingItems,
      )
    })

    it('should preserve the original state during reset', () => {
      const state = deepFreeze(
        createModifiedHomeState(),
      )

      const snapshot = cloneHomeDataState(state)

      executeAction(
        state,
        createResetAction(),
      )

      expect(state).toEqual(snapshot)
    })
  })

  /* ======================================
     RESET HOME ISOLATION
     ====================================== */

  describe('Reset home isolation', () => {
    it('should reject resetting to another home', () => {
      const state = createHomeDataFixture()

      const initial = createHomeDataFixture({
        homeId: 'another-home',
      })

      requireMutationError(
        applyHomeDataAction(
          state,
          createResetAction(initial),
        ),

        'INVALID_HOME',
      )
    })

    it('should reject inventory from another home', () => {
      const state = createHomeDataFixture()

      const initial = createHomeDataFixture({
        homeProducts: state.homeProducts.map(
          (item) =>
            item.id === TEST_INVENTORY_IDS.milk
              ? {
                  ...item,

                  homeId: 'another-home',
                }
              : item,
        ),
      })

      requireMutationError(
        applyHomeDataAction(
          state,
          createResetAction(initial),
        ),

        'INVALID_HOME',
      )
    })

    it('should reject private catalog products from another home', () => {
      const state = createHomeDataFixture()

      const initial = createHomeDataFixture({
        catalog: state.catalog.map(
          (entry) =>
            entry.product.id ===
            TEST_PRODUCT_IDS.milk
              ? {
                  ...entry,

                  product: {
                    ...entry.product,

                    homeId: 'another-home',
                  },
                }
              : entry,
        ),
      })

      requireMutationError(
        applyHomeDataAction(
          state,
          createResetAction(initial),
        ),

        'INVALID_HOME',
      )
    })

    it('should reject purchase applications from another home', () => {
      const state = createModifiedHomeState()

      const initial = createHomeDataFixture({
        ...state,

        purchaseApplications:
          state.purchaseApplications.map(
            (application) => ({
              ...application,

              homeId: 'another-home',
            }),
          ),
      })

      requireMutationError(
        applyHomeDataAction(
          state,
          createResetAction(initial),
        ),

        'INVALID_HOME',
      )
    })

    it('should reject orphan stock movements', () => {
      const state = createHomeDataFixture()

      const initial = createHomeDataFixture({
        stockMovements: [
          ...state.stockMovements,

          {
            id: 'test-orphan-movement',

            homeProductId:
              'unknown-inventory',

            delta: 2,

            stockAfter: 2,

            reason: 'manual',

            userId: null,

            createdAt:
              createTestMetadata().timestamp,
          },
        ],
      })

      requireMutationError(
        applyHomeDataAction(
          state,
          createResetAction(initial),
        ),

        'INVALID_HOME',
      )
    })
  })

  /* ======================================
     REACT REDUCER CONTRACT
     ====================================== */

  describe('homeDataReducer contract', () => {
    it('should return the updated state after success', () => {
      const state = createHomeDataFixture()

      const next = homeDataReducer(
        state,
        createStockAdjustmentAction(),
      )

      expect(next).not.toBe(state)

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(3)
    })

    it('should preserve state reference after an inventory error', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = homeDataReducer(
        state,
        createStockAdjustmentAction(-100),
      )

      expect(next).toBe(state)
    })

    it('should preserve state reference after a shopping error', () => {
      const state = createHomeDataFixture()

      const next = homeDataReducer(
        state,
        createShoppingQuantityAction(0),
      )

      expect(next).toBe(state)
    })

    it('should preserve state reference after a duplicate result', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = homeDataReducer(
        state,

        createShoppingAddAction(
          TEST_PRODUCT_IDS.milk,
        ),
      )

      expect(next).toBe(state)
    })

    it('should preserve state reference after a purchase error', () => {
      const state = createHomeDataFixture()

      const next = homeDataReducer(
        state,

        createPurchaseAction(
          TEST_SHOPPING_IDS.milk,
        ),
      )

      expect(next).toBe(state)
    })

    it('should preserve state reference after a reset error', () => {
      const state = createHomeDataFixture()

      const next = homeDataReducer(
        state,

        createResetAction(
          createHomeDataFixture({
            homeId: 'another-home',
          }),
        ),
      )

      expect(next).toBe(state)
    })

    it('should preserve state reference for unchanged operations', () => {
      const state = createHomeDataFixture()

      const next = homeDataReducer(
        state,
        createShoppingToggleAction(false),
      )

      expect(next).toBe(state)
    })

    it('should produce deterministic results for the same action', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const action = deepFreeze(
        createStockAdjustmentAction(),
      )

      const first = homeDataReducer(
        state,
        action,
      )

      const second = homeDataReducer(
        state,
        action,
      )

      expect(first).toEqual(second)

      expect(
        requireInventoryItem(
          state,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(1)
    })
  })

  /* ======================================
     CROSS-MODULE INTEGRATION
     ====================================== */

  describe('Cross-module integration', () => {
    it('should complete the purchase lifecycle without changing stock prematurely', () => {
      const initial = deepFreeze(
        createHomeDataFixture(),
      )

      const quantityUpdated = executeAction(
        initial,
        createShoppingQuantityAction(5),
      )

      expect(
        requireInventoryItem(
          quantityUpdated,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(1)

      const purchased = executeAction(
        quantityUpdated,
        createShoppingToggleAction(true),
      )

      expect(
        requireInventoryItem(
          purchased,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(1)

      const applied = executeAction(
        purchased,

        createPurchaseAction(
          TEST_SHOPPING_IDS.milk,
        ),
      )

      expect(
        requireInventoryItem(
          applied,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(6)

      expect(
        applied.purchaseApplications,
      ).toHaveLength(1)

      expect(
        applied.stockMovements.find(
          (movement) =>
            movement.id === PURCHASE_MOVEMENT_ID,
        ),
      ).toMatchObject({
        delta: 5,

        stockAfter: 6,

        reason: 'purchase',
      })

      expect(
        requireInventoryItem(
          initial,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(1)
    })

    it('should link newly added inventory products to shopping items', () => {
      const initial = createHomeDataFixture()

      const inventoryUpdated = executeAction(
        initial,
        createInventoryAddAction(),
      )

      const shoppingUpdated = executeAction(
        inventoryUpdated,

        createShoppingAddAction(
          TEST_PRODUCT_IDS.oatMilk,
        ),
      )

      expect(
        requireShoppingItem(
          shoppingUpdated,
          NEW_SHOPPING_ID,
        ),
      ).toMatchObject({
        productId: TEST_PRODUCT_IDS.oatMilk,

        homeProductId: NEW_INVENTORY_ID,

        name: 'Leche de avena',

        unit: 'litros',
      })
    })

    it('should resolve inventory added after a shopping item', () => {
      const initial = createHomeDataFixture()

      const shoppingUpdated = executeAction(
        initial,

        createShoppingAddAction(
          TEST_PRODUCT_IDS.oatMilk,
        ),
      )

      expect(
        requireShoppingItem(
          shoppingUpdated,
          NEW_SHOPPING_ID,
        ).homeProductId,
      ).toBeUndefined()

      const inventoryUpdated = executeAction(
        shoppingUpdated,
        createInventoryAddAction(),
      )

      const purchased = executeAction(
        inventoryUpdated,

        createShoppingToggleAction(
          true,
          NEW_SHOPPING_ID,
        ),
      )

      const applied = executeAction(
        purchased,

        createPurchaseAction(
          NEW_SHOPPING_ID,
        ),
      )

      expect(
        requireInventoryItem(
          applied,
          NEW_INVENTORY_ID,
        ).stock,
      ).toBe(7)

      expect(
        requireShoppingItem(
          applied,
          NEW_SHOPPING_ID,
        ).homeProductId,
      ).toBe(NEW_INVENTORY_ID)
    })

    it('should allow consuming stock after applying a purchase', () => {
      const initial = createHomeDataFixture()

      const purchased = executeAction(
        initial,
        createShoppingToggleAction(),
      )

      const applied = executeAction(
        purchased,

        createPurchaseAction(
          TEST_SHOPPING_IDS.milk,
        ),
      )

      const consumed = executeAction(
        applied,

        {
          type: 'inventory/adjust-stock',

          payload: {
            adjustment: {
              homeProductId:
                TEST_INVENTORY_IDS.milk,

              delta: -2,

              reason: 'consumption',
            },

            movementId:
              'test-home-consumption-1',

            metadata: createTestMetadata(),
          },
        },
      )

      expect(
        requireInventoryItem(
          consumed,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(2)

      expect(
        consumed.purchaseApplications,
      ).toHaveLength(1)

      expect(consumed.stockMovements).toHaveLength(
        initial.stockMovements.length + 2,
      )
    })

    it('should preserve previous successful operations after an invalid action', () => {
      const state = createModifiedHomeState()

      const snapshot = cloneHomeDataState(state)

      const next = homeDataReducer(
        state,
        createStockAdjustmentAction(-100),
      )

      expect(next).toBe(state)

      expect(next).toEqual(snapshot)

      expect(
        next.purchaseApplications,
      ).toHaveLength(1)
    })

    it('should protect applied purchases through the main reducer', () => {
      const state = executeAction(
        createHomeDataFixture(),
        createPurchaseAction(),
      )

      const next = homeDataReducer(
        state,

        {
          type: 'shopping/remove',

          payload: {
            itemId: TEST_SHOPPING_IDS.rice,
          },
        },
      )

      expect(next).toBe(state)

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)
    })

    it('should restore the demo after multiple module operations', () => {
      const modified = createModifiedHomeState()

      const next = homeDataReducer(
        modified,
        createResetAction(),
      )

      expect(next).toEqual({
        ...createHomeDataFixture(),

        demoVersion: 1,
      })
    })
  })
})
