
import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  MAX_INVENTORY_STOCK,
} from '../../../../features/inventory/constants/inventory.constants'

import type {
  NewInventoryProduct,
  InventoryItemChanges,
  StockAdjustment,
} from '../../../../features/inventory/types/inventory.types'

import type {
  HomeDataState,
  HomeInventoryAction,
} from '../homeData.types'

import {
  inventoryReducer,
} from '../reducers/inventory.reducer'

import {
  createHomeDataFixture,
  createTestMetadata,
  requireMutationSuccess,
  requireMutationError,
  deepFreeze,
  TEST_HOME_ID,
  TEST_PRODUCT_IDS,
  TEST_INVENTORY_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - INVENTORY REDUCER TESTS
   ======================================== */

/* ========================================
   TEST IDENTIFIERS
   ======================================== */

const NEW_INVENTORY_ID =
  'test-inventory-new'

const NEW_MOVEMENT_ID =
  'test-movement-new'

/* ========================================
   ACTION FACTORIES
   ======================================== */

function createAddAction(
  overrides: Partial<NewInventoryProduct> = {},
): Extract<
  HomeInventoryAction,
  { type: 'inventory/add' }
> {
  return {
    type: 'inventory/add',

    payload: {
      values: {
        productId: TEST_PRODUCT_IDS.oatMilk,

        stock: 3,

        minStock: 2,

        location: 'fridge',

        ...overrides,
      },

      homeProductId: NEW_INVENTORY_ID,

      movementId: NEW_MOVEMENT_ID,

      metadata: createTestMetadata(),
    },
  }
}


function createEditAction(
  changes: Partial<InventoryItemChanges> = {},
  homeProductId: string = TEST_INVENTORY_IDS.milk,
): Extract<
  HomeInventoryAction,
  { type: 'inventory/edit' }
> {
  return {
    type: 'inventory/edit',

    payload: {
      homeProductId,

      changes: {
        minStock: 5,

        location: 'pantry',

        ...changes,
      },

      metadata: createTestMetadata(),
    },
  }
}


function createAdjustmentAction(
  overrides: Partial<StockAdjustment> = {},
): Extract<
  HomeInventoryAction,
  { type: 'inventory/adjust-stock' }
> {
  return {
    type: 'inventory/adjust-stock',

    payload: {
      adjustment: {
        homeProductId: TEST_INVENTORY_IDS.milk,

        delta: 2,

        reason: 'manual',

        ...overrides,
      },

      movementId: NEW_MOVEMENT_ID,

      metadata: createTestMetadata(),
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

function createStateWithStock(
  stock: number,
): HomeDataState {
  const initial = createHomeDataFixture()

  return createHomeDataFixture({
    homeProducts: initial.homeProducts.map(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk
          ? {
              ...item,
              stock,
            }
          : item,
    ),

    stockMovements: initial.stockMovements
      .filter(
        (movement) =>
          movement.homeProductId !==
          TEST_INVENTORY_IDS.milk,
      )
      .concat(
        stock > 0
          ? [
              {
                id: 'test-initial-stock',

                homeProductId:
                  TEST_INVENTORY_IDS.milk,

                delta: stock,

                stockAfter: stock,

                reason: 'initial',

                userId: null,

                createdAt:
                  '2026-12-01T10:00:00.000Z',
              },
            ]
          : [],
      ),
  })
}

function createStateWithArchivedProduct(
  productId: string,
): HomeDataState {
  const initial = createHomeDataFixture()

  return createHomeDataFixture({
    catalog: initial.catalog.map(
      (entry) =>
        entry.product.id === productId
          ? {
              ...entry,

              product: {
                ...entry.product,

                archivedAt:
                  createTestMetadata().timestamp,
              },
            }
          : entry,
    ),
  })
}

/* ========================================
   INVENTORY REDUCER
   ======================================== */

describe('InventoryReducer', () => {
  /* ======================================
     ADD INVENTORY PRODUCT
     ====================================== */

  describe('inventory/add', () => {
    it('should add an available catalog product', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAddAction(),
        ),
      )

      expect(next.homeProducts).toHaveLength(
        state.homeProducts.length + 1,
      )

      expect(
        requireInventoryItem(
          next,
          NEW_INVENTORY_ID,
        ),
      ).toMatchObject({
        id: NEW_INVENTORY_ID,

        homeId: TEST_HOME_ID,

        productId: TEST_PRODUCT_IDS.oatMilk,

        stock: 3,

        minStock: 2,

        location: 'fridge',

        createdBy: createTestMetadata().userId,

        updatedAt: createTestMetadata().timestamp,
      })
    })

    it('should create an initial stock movement', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAddAction(),
        ),
      )

      expect(next.stockMovements).toHaveLength(
        state.stockMovements.length + 1,
      )

      expect(
        next.stockMovements.find(
          (movement) =>
            movement.id === NEW_MOVEMENT_ID,
        ),
      ).toEqual({
        id: NEW_MOVEMENT_ID,

        homeProductId: NEW_INVENTORY_ID,

        delta: 3,

        stockAfter: 3,

        reason: 'initial',

        userId: createTestMetadata().userId,

        createdAt: createTestMetadata().timestamp,
      })
    })

    it('should allow zero initial stock without creating a movement', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAddAction({
            stock: 0,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          NEW_INVENTORY_ID,
        ).stock,
      ).toBe(0)

      expect(next.stockMovements).toEqual(
        state.stockMovements,
      )
    })

    it('should allow zero minimum stock', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAddAction({
            minStock: 0,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          NEW_INVENTORY_ID,
        ).minStock,
      ).toBe(0)
    })

    it('should allow an unassigned storage location', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAddAction({
            location: null,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          NEW_INVENTORY_ID,
        ).location,
      ).toBeNull()
    })

    it('should reject duplicate inventory products', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAddAction({
            productId: TEST_PRODUCT_IDS.milk,
          }),
        ),
        'INVENTORY_DUPLICATE',
      )
    })

    it('should reject unknown catalog products', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAddAction({
            productId: 'unknown-product',
          }),
        ),
        'PRODUCT_NOT_FOUND',
      )
    })

    it('should reject archived catalog products', () => {
      const state =
        createStateWithArchivedProduct(
          TEST_PRODUCT_IDS.oatMilk,
        )

      requireMutationError(
        inventoryReducer(
          state,
          createAddAction(),
        ),
        'PRODUCT_ARCHIVED',
      )
    })

    it('should reject private products from another home', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        catalog: initial.catalog.map(
          (entry) =>
            entry.product.id ===
            TEST_PRODUCT_IDS.oatMilk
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
        inventoryReducer(
          state,
          createAddAction(),
        ),
        'PRODUCT_NOT_FOUND',
      )
    })

    it.each([
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      MAX_INVENTORY_STOCK + 1,
    ])('should reject invalid initial stock: %s', (stock) => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAddAction({
            stock,
          }),
        ),
        'INVALID_STOCK',
      )
    })

    it.each([
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      MAX_INVENTORY_STOCK + 1,
    ])('should reject invalid minimum stock: %s', (minStock) => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAddAction({
            minStock,
          }),
        ),
        'INVALID_MINIMUM_STOCK',
      )
    })

    it('should reject invalid storage locations', () => {
      const state = createHomeDataFixture()

      const action = createAddAction({
        location:
          'garage' as NewInventoryProduct['location'],
      })

      requireMutationError(
        inventoryReducer(state, action),
        'INVALID_LOCATION',
      )
    })

    it('should allow the maximum PostgreSQL integer stock', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAddAction({
            stock: MAX_INVENTORY_STOCK,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          NEW_INVENTORY_ID,
        ).stock,
      ).toBe(MAX_INVENTORY_STOCK)
    })

    it('should reject duplicate inventory identifiers', () => {
      const state = createHomeDataFixture()

      const action = createAddAction()

      action.payload.homeProductId =
        TEST_INVENTORY_IDS.milk

      requireMutationError(
        inventoryReducer(state, action),
        'INVALID_PRODUCT',
      )
    })

    it('should reject empty inventory identifiers', () => {
      const state = createHomeDataFixture()

      const action = createAddAction()

      action.payload.homeProductId = ' '

      requireMutationError(
        inventoryReducer(state, action),
        'INVALID_PRODUCT',
      )
    })

    it('should reject duplicate initial movement identifiers', () => {
      const state = createHomeDataFixture()

      const action = createAddAction()

      action.payload.movementId =
        state.stockMovements[0]!.id

      requireMutationError(
        inventoryReducer(state, action),
        'INVALID_MOVEMENT',
      )
    })

    it('should preserve the original state when adding a product', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const snapshot = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAddAction(),
        ),
      )

      expect(state).toEqual(snapshot)

      expect(next).not.toBe(state)

      expect(next.catalog).toBe(state.catalog)

      expect(next.shoppingItems).toBe(
        state.shoppingItems,
      )

      expect(next.purchaseApplications).toBe(
        state.purchaseApplications,
      )
    })
  })

  /* ======================================
     EDIT INVENTORY PRODUCT
     ====================================== */

  describe('inventory/edit', () => {
    it('should update minimum stock and location', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createEditAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ),
      ).toMatchObject({
        minStock: 5,

        location: 'pantry',

        updatedAt:
          createTestMetadata().timestamp,
      })
    })

    it('should preserve current stock when editing', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createEditAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(1)
    })

    it('should not create stock movements when editing', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createEditAction(),
        ),
      )

      expect(next.stockMovements).toBe(
        state.stockMovements,
      )
    })

    it('should allow zero minimum stock when editing', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createEditAction({
            minStock: 0,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).minStock,
      ).toBe(0)
    })

    it('should allow removing the storage location', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createEditAction({
            location: null,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).location,
      ).toBeNull()
    })

    it('should preserve the state reference when nothing changes', () => {
      const state = createHomeDataFixture()

      const item = requireInventoryItem(
        state,
        TEST_INVENTORY_IDS.milk,
      )

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createEditAction({
            minStock: item.minStock,

            location: item.location,
          }),
        ),
      )

      expect(next).toBe(state)
    })

    it('should reject unknown inventory items', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createEditAction(
            {},
            'unknown-inventory',
          ),
        ),
        'INVENTORY_NOT_FOUND',
      )
    })

    it('should reject archived inventory products', () => {
      const state =
        createStateWithArchivedProduct(
          TEST_PRODUCT_IDS.milk,
        )

      requireMutationError(
        inventoryReducer(
          state,
          createEditAction(),
        ),
        'PRODUCT_ARCHIVED',
      )
    })

    it.each([
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      MAX_INVENTORY_STOCK + 1,
    ])('should reject invalid edited minimum stock: %s', (minStock) => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createEditAction({
            minStock,
          }),
        ),
        'INVALID_MINIMUM_STOCK',
      )
    })

    it('should reject invalid edited locations', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createEditAction({
            location:
              'garage' as InventoryItemChanges['location'],
          }),
        ),
        'INVALID_LOCATION',
      )
    })

    it('should reject editing inventory from another home', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        homeProducts: initial.homeProducts.map(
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
        inventoryReducer(
          state,
          createEditAction(),
        ),
        'INVENTORY_NOT_FOUND',
      )
    })

    it('should preserve the original state when editing', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const snapshot = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createEditAction(),
        ),
      )

      expect(state).toEqual(snapshot)

      expect(next).not.toBe(state)

      expect(next.shoppingItems).toBe(
        state.shoppingItems,
      )
    })
  })

  /* ======================================
     STOCK ADJUSTMENTS
     ====================================== */

  describe('inventory/adjust-stock', () => {
    it('should increase current stock', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: 2,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(3)
    })

    it('should decrease current stock', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: -1,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(0)
    })

    it('should create a stock movement with correct metadata', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction(),
        ),
      )

      expect(next.stockMovements).toHaveLength(
        state.stockMovements.length + 1,
      )

      expect(
        next.stockMovements.find(
          (movement) =>
            movement.id === NEW_MOVEMENT_ID,
        ),
      ).toEqual({
        id: NEW_MOVEMENT_ID,

        homeProductId:
          TEST_INVENTORY_IDS.milk,

        delta: 2,

        stockAfter: 3,

        reason: 'manual',

        userId: createTestMetadata().userId,

        createdAt:
          createTestMetadata().timestamp,
      })
    })

    it('should update the inventory timestamp', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).updatedAt,
      ).toBe(
        createTestMetadata().timestamp,
      )
    })

    it('should register positive purchase movements', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: 4,

            reason: 'purchase',
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(5)

      expect(
        next.stockMovements.find(
          (movement) =>
            movement.id === NEW_MOVEMENT_ID,
        ),
      ).toMatchObject({
        delta: 4,

        reason: 'purchase',

        stockAfter: 5,
      })
    })

    it('should register negative consumption movements', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: -1,

            reason: 'consumption',
          }),
        ),
      )

      expect(
        next.stockMovements.find(
          (movement) =>
            movement.id === NEW_MOVEMENT_ID,
        ),
      ).toMatchObject({
        delta: -1,

        reason: 'consumption',

        stockAfter: 0,
      })
    })

    it.each([
      2,
      -1,
    ])('should allow signed adjustment movements: %s', (delta) => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta,

            reason: 'adjustment',
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(1 + delta)
    })

    it('should reject negative purchase movements', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: -1,

            reason: 'purchase',
          }),
        ),
        'INVALID_MOVEMENT',
      )
    })

    it('should reject positive consumption movements', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: 1,

            reason: 'consumption',
          }),
        ),
        'INVALID_MOVEMENT',
      )
    })

    it('should reject unknown movement reasons', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            reason:
              'unknown' as StockAdjustment['reason'],
          }),
        ),
        'INVALID_MOVEMENT',
      )
    })

    it.each([
      0,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      MAX_INVENTORY_STOCK + 1,
      -MAX_INVENTORY_STOCK - 1,
    ])('should reject invalid stock deltas: %s', (delta) => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta,
          }),
        ),
        'INVALID_STOCK',
      )
    })

    it('should reject stock underflow', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: -2,
          }),
        ),
        'INVALID_STOCK',
      )
    })

    it('should reject stock overflow', () => {
      const state = createStateWithStock(
        MAX_INVENTORY_STOCK,
      )

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: 1,
          }),
        ),
        'INVALID_STOCK',
      )
    })

    it('should allow reaching the maximum stock exactly', () => {
      const state = createStateWithStock(
        MAX_INVENTORY_STOCK - 1,
      )

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: 1,
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(MAX_INVENTORY_STOCK)
    })

    it('should allow consuming all available stock', () => {
      const state = createStateWithStock(10)

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: -10,

            reason: 'consumption',
          }),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(0)
    })

    it('should reject duplicate movement identifiers', () => {
      const state = createHomeDataFixture()

      const action = createAdjustmentAction()

      action.payload.movementId =
        state.stockMovements[0]!.id

      requireMutationError(
        inventoryReducer(state, action),
        'INVALID_MOVEMENT',
      )
    })

    it('should reject empty movement identifiers', () => {
      const state = createHomeDataFixture()

      const action = createAdjustmentAction()

      action.payload.movementId = ' '

      requireMutationError(
        inventoryReducer(state, action),
        'INVALID_MOVEMENT',
      )
    })

    it('should reject unknown inventory items', () => {
      const state = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            homeProductId: 'unknown-inventory',
          }),
        ),
        'INVENTORY_NOT_FOUND',
      )
    })

    it('should reject movements for archived products', () => {
      const state =
        createStateWithArchivedProduct(
          TEST_PRODUCT_IDS.milk,
        )

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction(),
        ),
        'PRODUCT_ARCHIVED',
      )
    })

    it('should reject movements for another home', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        homeProducts: initial.homeProducts.map(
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
        inventoryReducer(
          state,
          createAdjustmentAction(),
        ),
        'INVENTORY_NOT_FOUND',
      )
    })

    it('should preserve the original state after a successful movement', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const snapshot = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction(),
        ),
      )

      expect(state).toEqual(snapshot)

      expect(next).not.toBe(state)

      expect(next.homeProducts).not.toBe(
        state.homeProducts,
      )

      expect(next.stockMovements).not.toBe(
        state.stockMovements,
      )
    })

    it('should preserve the original state after a rejected movement', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const snapshot = createHomeDataFixture()

      requireMutationError(
        inventoryReducer(
          state,
          createAdjustmentAction({
            delta: -100,
          }),
        ),
        'INVALID_STOCK',
      )

      expect(state).toEqual(snapshot)
    })

    it('should not modify unrelated household entities', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction(),
        ),
      )

      expect(next.catalog).toBe(state.catalog)

      expect(next.categories).toBe(
        state.categories,
      )

      expect(next.shoppingItems).toBe(
        state.shoppingItems,
      )

      expect(next.purchaseApplications).toBe(
        state.purchaseApplications,
      )

      expect(next.demoVersion).toBe(
        state.demoVersion,
      )

      expect(next.homeId).toBe(state.homeId)
    })

    it('should preserve unrelated inventory items', () => {
      const state = createHomeDataFixture()

      const originalEggs =
        requireInventoryItem(
          state,
          TEST_INVENTORY_IDS.eggs,
        )

      const next = requireMutationSuccess(
        inventoryReducer(
          state,
          createAdjustmentAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.eggs,
        ),
      ).toBe(originalEggs)
    })
  })
})
