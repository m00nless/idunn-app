
import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  MAX_INVENTORY_STOCK,
} from '../../../../features/inventory/constants/inventory.constants'

import type {
  ShoppingItemData,
} from '../../../../features/shopping/types/shopping.types'

import type {
  HomeDataState,
  HomePurchaseAction,
  HomeMutationErrorCode,
} from '../homeData.types'

import {
  purchaseReducer,
} from '../reducers/purchase.reducer'

import {
  shoppingReducer,
} from '../reducers/shopping.reducer'

import {
  createHomeDataFixture,
  createTestMetadata,
  requireMutationSuccess,
  requireMutationError,
  deepFreeze,
  TEST_HOME_ID,
  TEST_PRODUCT_IDS,
  TEST_INVENTORY_IDS,
  TEST_SHOPPING_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - PURCHASE REDUCER TESTS
   ======================================== */

/* ========================================
   TEST CONSTANTS
   ======================================== */

const APPLICATION_ID =
  'test-purchase-application-1'

const MOVEMENT_ID =
  'test-purchase-movement-1'

/* ========================================
   ACTION FACTORY
   ======================================== */

function createPurchaseAction(
  shoppingItemId: string =
    TEST_SHOPPING_IDS.rice,

  overrides: Partial<
    HomePurchaseAction['payload']
  > = {},
): HomePurchaseAction {
  return {
    type: 'purchase/apply',

    payload: {
      shoppingItemId,

      applicationId: APPLICATION_ID,

      movementId: MOVEMENT_ID,

      metadata: createTestMetadata(),

      ...overrides,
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

function createStateWithRicePurchase(
  changes: Partial<ShoppingItemData> = {},
): HomeDataState {
  const initial = createHomeDataFixture()

  return createHomeDataFixture({
    shoppingItems: initial.shoppingItems.map(
      (item) =>
        item.id === TEST_SHOPPING_IDS.rice
          ? {
              ...item,
              ...changes,
            }
          : item,
    ),
  })
}

function createStateWithRiceStock(
  stock: number,
): HomeDataState {
  const initial = createHomeDataFixture()

  return createHomeDataFixture({
    homeProducts: initial.homeProducts.map(
      (item) =>
        item.id === TEST_INVENTORY_IDS.rice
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
          TEST_INVENTORY_IDS.rice,
      )
      .concat(
        stock > 0
          ? [
              {
                id: 'test-rice-initial-stock',

                homeProductId:
                  TEST_INVENTORY_IDS.rice,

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

function createAppliedPurchaseState(): HomeDataState {
  return requireMutationSuccess(
    purchaseReducer(
      createHomeDataFixture(),
      createPurchaseAction(),
    ),
  )
}

function createStateWithPurchasedMilk(
  state: HomeDataState =
    createHomeDataFixture(),
): HomeDataState {
  return requireMutationSuccess(
    shoppingReducer(
      state,
      {
        type: 'shopping/toggle',

        payload: {
          itemId: TEST_SHOPPING_IDS.milk,

          purchased: true,
        },
      },
    ),
  )
}

function expectRejectedPurchase(
  state: HomeDataState,
  action: HomePurchaseAction,
  code: HomeMutationErrorCode,
): void {
  const snapshot = createHomeDataFixture(state)

  deepFreeze(state)

  requireMutationError(
    purchaseReducer(state, action),
    code,
  )

  expect(state).toEqual(snapshot)
}

/* ========================================
   PURCHASE REDUCER
   ======================================== */

describe('PurchaseReducer', () => {
  /* ======================================
     SUCCESSFUL PURCHASE APPLICATION
     ====================================== */

  describe('purchase/apply - success', () => {
    it('should incorporate a purchased item into inventory', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)

      expect(next.homeProducts).toHaveLength(
        state.homeProducts.length,
      )
    })

    it('should add purchased quantity to existing stock', () => {
      const state = createStateWithRiceStock(5)

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(7)
    })

    it('should preserve minimum stock and storage location', () => {
      const state = createHomeDataFixture()

      const original = requireInventoryItem(
        state,
        TEST_INVENTORY_IDS.rice,
      )

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      const updated = requireInventoryItem(
        next,
        TEST_INVENTORY_IDS.rice,
      )

      expect(updated.minStock).toBe(
        original.minStock,
      )

      expect(updated.location).toBe(
        original.location,
      )

      expect(updated.createdBy).toBe(
        original.createdBy,
      )

      expect(updated.productId).toBe(
        original.productId,
      )
    })

    it('should update inventory timestamp', () => {
      const next = createAppliedPurchaseState()

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).updatedAt,
      ).toBe(
        createTestMetadata().timestamp,
      )
    })

    it('should preserve the purchased shopping item', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length,
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.rice,
        ),
      ).toEqual(
        requireShoppingItem(
          state,
          TEST_SHOPPING_IDS.rice,
        ),
      )
    })

    it('should resolve a missing inventory reference', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        shoppingItems: initial.shoppingItems.map(
          (item) =>
            item.id === TEST_SHOPPING_IDS.rice
              ? {
                  id: item.id,

                  productId: TEST_PRODUCT_IDS.rice,

                  name: item.name,

                  quantity: item.quantity,

                  unit: item.unit,

                  category: item.category,

                  icon: item.icon,

                  purchased: item.purchased,
                }
              : item,
        ),
      })

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.rice,
        ).homeProductId,
      ).toBe(TEST_INVENTORY_IDS.rice)
    })

    it.each([
      'paquete',
      'paquetes',
      '  PAQUETES  ',
    ])('should accept compatible product units: %s', (unit) => {
      const state = createStateWithRicePurchase({
        unit,
      })

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)
    })
  })

  /* ======================================
     STOCK MOVEMENT TRACEABILITY
     ====================================== */

  describe('Stock movement traceability', () => {
    it('should create exactly one purchase movement', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(next.stockMovements).toHaveLength(
        state.stockMovements.length + 1,
      )

      expect(
        next.stockMovements.filter(
          (movement) =>
            movement.id === MOVEMENT_ID,
        ),
      ).toHaveLength(1)
    })

    it('should register complete movement information', () => {
      const next = createAppliedPurchaseState()

      expect(
        next.stockMovements.find(
          (movement) =>
            movement.id === MOVEMENT_ID,
        ),
      ).toEqual({
        id: MOVEMENT_ID,

        homeProductId:
          TEST_INVENTORY_IDS.rice,

        delta: 2,

        stockAfter: 2,

        reason: 'purchase',

        userId: createTestMetadata().userId,

        createdAt:
          createTestMetadata().timestamp,
      })
    })

    it('should preserve existing stock movements', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        next.stockMovements.filter(
          (movement) =>
            movement.id !== MOVEMENT_ID,
        ),
      ).toEqual(state.stockMovements)
    })

    it('should register resulting stock after the purchase', () => {
      const state = createStateWithRiceStock(10)

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        next.stockMovements.find(
          (movement) =>
            movement.id === MOVEMENT_ID,
        ),
      ).toMatchObject({
        delta: 2,

        stockAfter: 12,

        reason: 'purchase',
      })
    })
  })

  /* ======================================
     PURCHASE APPLICATION RECORD
     ====================================== */

  describe('Purchase application record', () => {
    it('should create exactly one purchase application', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        next.purchaseApplications,
      ).toHaveLength(
        state.purchaseApplications.length + 1,
      )
    })

    it('should register complete application information', () => {
      const next = createAppliedPurchaseState()

      expect(
        next.purchaseApplications.find(
          (application) =>
            application.id === APPLICATION_ID,
        ),
      ).toEqual({
        id: APPLICATION_ID,

        homeId: TEST_HOME_ID,

        shoppingItemId:
          TEST_SHOPPING_IDS.rice,

        homeProductId:
          TEST_INVENTORY_IDS.rice,

        productId:
          TEST_PRODUCT_IDS.rice,

        stockMovementId: MOVEMENT_ID,

        quantity: 2,

        appliedAt:
          createTestMetadata().timestamp,

        appliedBy:
          createTestMetadata().userId,
      })
    })

    it('should link the application to its stock movement', () => {
      const next = createAppliedPurchaseState()

      const application =
        next.purchaseApplications.find(
          (current) =>
            current.id === APPLICATION_ID,
        )

      expect(application).toBeDefined()

      const movement =
        next.stockMovements.find(
          (current) =>
            current.id ===
            application?.stockMovementId,
        )

      expect(movement).toBeDefined()

      expect(movement?.delta).toBe(
        application?.quantity,
      )

      expect(movement?.homeProductId).toBe(
        application?.homeProductId,
      )

      expect(movement?.reason).toBe('purchase')
    })

    it('should support nullable actor metadata', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        purchaseReducer(
          state,

          createPurchaseAction(
            TEST_SHOPPING_IDS.rice,
            {
              metadata: createTestMetadata({
                userId: null,
              }),
            },
          ),
        ),
      )

      expect(
        next.purchaseApplications.find(
          (application) =>
            application.id === APPLICATION_ID,
        )?.appliedBy,
      ).toBeNull()

      expect(
        next.stockMovements.find(
          (movement) =>
            movement.id === MOVEMENT_ID,
        )?.userId,
      ).toBeNull()
    })
  })

  /* ======================================
     IDEMPOTENCY
     ====================================== */

  describe('Purchase idempotency', () => {
    it('should reject applying the same purchase twice', () => {
      const state = createAppliedPurchaseState()

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'PURCHASE_ALREADY_APPLIED',
      )
    })

    it('should reject repeated purchases even with new identifiers', () => {
      const state = createAppliedPurchaseState()

      expectRejectedPurchase(
        state,

        createPurchaseAction(
          TEST_SHOPPING_IDS.rice,
          {
            applicationId:
              'another-application',

            movementId:
              'another-movement',
          },
        ),

        'PURCHASE_ALREADY_APPLIED',
      )
    })

    it('should preserve stock after a repeated application attempt', () => {
      const state = createAppliedPurchaseState()

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'PURCHASE_ALREADY_APPLIED',
      )

      expect(
        requireInventoryItem(
          state,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)

      expect(
        state.purchaseApplications,
      ).toHaveLength(1)

      expect(
        state.stockMovements.filter(
          (movement) =>
            movement.id === MOVEMENT_ID,
        ),
      ).toHaveLength(1)
    })

    it('should allow a different purchased item to be incorporated', () => {
      const state = createStateWithPurchasedMilk(
        createAppliedPurchaseState(),
      )

      const next = requireMutationSuccess(
        purchaseReducer(
          state,

          createPurchaseAction(
            TEST_SHOPPING_IDS.milk,
            {
              applicationId:
                'test-purchase-application-2',

              movementId:
                'test-purchase-movement-2',
            },
          ),
        ),
      )

      expect(
        next.purchaseApplications,
      ).toHaveLength(2)

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ).stock,
      ).toBe(4)

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)
    })

    it('should allow a new purchase of the same product', () => {
      const initial = createAppliedPurchaseState()

      const newShoppingItemId =
        'test-second-rice-purchase'

      const added = requireMutationSuccess(
        shoppingReducer(
          initial,
          {
            type: 'shopping/add',

            payload: {
              itemId: newShoppingItemId,

              item: {
                productId:
                  TEST_PRODUCT_IDS.rice,

                name: 'Arroz',

                quantity: 3,

                unit: 'paquetes',

                category: 'Despensa',

                icon: 'wheat',
              },
            },
          },
        ),
      )

      const purchased = requireMutationSuccess(
        shoppingReducer(
          added,
          {
            type: 'shopping/toggle',

            payload: {
              itemId: newShoppingItemId,

              purchased: true,
            },
          },
        ),
      )

      const next = requireMutationSuccess(
        purchaseReducer(
          purchased,

          createPurchaseAction(
            newShoppingItemId,
            {
              applicationId:
                'test-second-rice-application',

              movementId:
                'test-second-rice-movement',
            },
          ),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(5)

      expect(
        next.purchaseApplications,
      ).toHaveLength(2)
    })
  })

  /* ======================================
     SHOPPING ITEM VALIDATION
     ====================================== */

  describe('Shopping item validation', () => {
    it('should reject unknown shopping items', () => {
      expectRejectedPurchase(
        createHomeDataFixture(),

        createPurchaseAction(
          'unknown-shopping-item',
        ),

        'SHOPPING_ITEM_NOT_FOUND',
      )
    })

    it('should reject pending shopping items', () => {
      expectRejectedPurchase(
        createHomeDataFixture(),

        createPurchaseAction(
          TEST_SHOPPING_IDS.milk,
        ),

        'SHOPPING_ITEM_NOT_PURCHASED',
      )
    })

    it('should reject custom shopping items without a linked product', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        shoppingItems: [
          ...initial.shoppingItems,

          {
            id: 'test-custom-purchase',

            name: 'Papel de cocina',

            quantity: 2,

            unit: 'paquetes',

            category: 'Hogar',

            icon: 'package',

            purchased: true,
          },
        ],
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(
          'test-custom-purchase',
        ),

        'PURCHASE_NOT_LINKED',
      )
    })

    it.each([
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ])('should reject invalid purchase quantities: %s', (quantity) => {
      const state = createStateWithRicePurchase({
        quantity,
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_QUANTITY',
      )
    })

    it.each([
      'litros',
      'kilogramos',
      'unidades',
      '',
      ' ',
    ])('should reject incompatible purchase units: %s', (unit) => {
      const state = createStateWithRicePurchase({
        unit,
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject inconsistent inventory references', () => {
      const state = createStateWithRicePurchase({
        homeProductId:
          TEST_INVENTORY_IDS.milk,
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_SHOPPING_ITEM',
      )
    })
  })

  /* ======================================
     CATALOG AND HOME VALIDATION
     ====================================== */

  describe('Catalog and home validation', () => {
    it('should reject unknown catalog products', () => {
      const state = createStateWithRicePurchase({
        productId: 'unknown-product',
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'PRODUCT_NOT_FOUND',
      )
    })

    it('should reject archived products', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        catalog: initial.catalog.map(
          (entry) =>
            entry.product.id ===
            TEST_PRODUCT_IDS.rice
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

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'PRODUCT_ARCHIVED',
      )
    })

    it('should reject private products from another home', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        catalog: initial.catalog.map(
          (entry) =>
            entry.product.id ===
            TEST_PRODUCT_IDS.rice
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

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'PRODUCT_NOT_FOUND',
      )
    })

    it('should allow private products from the active home', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        catalog: initial.catalog.map(
          (entry) =>
            entry.product.id ===
            TEST_PRODUCT_IDS.rice
              ? {
                  ...entry,

                  product: {
                    ...entry.product,

                    homeId: TEST_HOME_ID,
                  },
                }
              : entry,
        ),
      })

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)
    })

    it('should reject purchased products without inventory', () => {
      expectRejectedPurchase(
        createHomeDataFixture(),

        createPurchaseAction(
          TEST_SHOPPING_IDS.bread,
        ),

        'PURCHASE_REQUIRES_INVENTORY',
      )
    })

    it('should reject inventory belonging to another home', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        homeProducts: initial.homeProducts.map(
          (item) =>
            item.id === TEST_INVENTORY_IDS.rice
              ? {
                  ...item,

                  homeId: 'another-home',
                }
              : item,
        ),
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'PURCHASE_REQUIRES_INVENTORY',
      )
    })
  })

  /* ======================================
     IDENTIFIER VALIDATION
     ====================================== */

  describe('Identifier validation', () => {
    it('should reject empty application identifiers', () => {
      expectRejectedPurchase(
        createHomeDataFixture(),

        createPurchaseAction(
          TEST_SHOPPING_IDS.rice,
          {
            applicationId: ' ',
          },
        ),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject duplicate application identifiers', () => {
      const state = createStateWithPurchasedMilk(
        createAppliedPurchaseState(),
      )

      expectRejectedPurchase(
        state,

        createPurchaseAction(
          TEST_SHOPPING_IDS.milk,
          {
            applicationId: APPLICATION_ID,

            movementId: 'new-movement-id',
          },
        ),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject empty movement identifiers', () => {
      expectRejectedPurchase(
        createHomeDataFixture(),

        createPurchaseAction(
          TEST_SHOPPING_IDS.rice,
          {
            movementId: ' ',
          },
        ),

        'INVALID_MOVEMENT',
      )
    })

    it('should reject existing stock movement identifiers', () => {
      const state = createHomeDataFixture()

      const movement = state.stockMovements[0]

      if (!movement) {
        throw new Error(
          'Initial stock movement not found.',
        )
      }

      expectRejectedPurchase(
        state,

        createPurchaseAction(
          TEST_SHOPPING_IDS.rice,
          {
            movementId: movement.id,
          },
        ),

        'INVALID_MOVEMENT',
      )
    })

    it('should reject movement identifiers used by previous applications', () => {
      const state = createStateWithPurchasedMilk(
        createAppliedPurchaseState(),
      )

      expectRejectedPurchase(
        state,

        createPurchaseAction(
          TEST_SHOPPING_IDS.milk,
          {
            applicationId:
              'new-application-id',

            movementId: MOVEMENT_ID,
          },
        ),

        'INVALID_MOVEMENT',
      )
    })
  })

  /* ======================================
     POSTGRESQL INTEGER LIMITS
     ====================================== */

  describe('Inventory stock limits', () => {
    it('should allow reaching the maximum inventory stock', () => {
      const state = createStateWithRiceStock(
        MAX_INVENTORY_STOCK - 2,
      )

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(MAX_INVENTORY_STOCK)
    })

    it('should reject resulting stock overflow', () => {
      const state = createStateWithRiceStock(
        MAX_INVENTORY_STOCK - 1,
      )

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_STOCK',
      )
    })

    it('should reject purchases when inventory is already at maximum stock', () => {
      const state = createStateWithRiceStock(
        MAX_INVENTORY_STOCK,
      )

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_STOCK',
      )
    })

    it('should reject purchase quantities exceeding PostgreSQL integer range', () => {
      const state = createStateWithRicePurchase({
        quantity: MAX_INVENTORY_STOCK + 1,
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_STOCK',
      )
    })

    it('should reject maximum safe integer purchase quantities when applying stock', () => {
      const state = createStateWithRicePurchase({
        quantity: Number.MAX_SAFE_INTEGER,
      })

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_STOCK',
      )
    })

    it('should allow the maximum integer quantity when stock is zero', () => {
      const state = createStateWithRicePurchase({
        quantity: MAX_INVENTORY_STOCK,
      })

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(MAX_INVENTORY_STOCK)
    })
  })

  /* ======================================
     ATOMICITY AND IMMUTABILITY
     ====================================== */

  describe('Atomicity and immutability', () => {
    it('should update stock, history and application together', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(2)

      expect(next.stockMovements).toHaveLength(
        state.stockMovements.length + 1,
      )

      expect(
        next.purchaseApplications,
      ).toHaveLength(
        state.purchaseApplications.length + 1,
      )
    })

    it('should preserve the original state after a successful purchase', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const snapshot = createHomeDataFixture()

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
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

      expect(
        next.purchaseApplications,
      ).not.toBe(
        state.purchaseApplications,
      )
    })

    it('should not create partial records when stock validation fails', () => {
      const state = createStateWithRiceStock(
        MAX_INVENTORY_STOCK,
      )

      const originalMovementCount =
        state.stockMovements.length

      expectRejectedPurchase(
        state,

        createPurchaseAction(),

        'INVALID_STOCK',
      )

      expect(
        state.purchaseApplications,
      ).toHaveLength(0)

      expect(
        state.stockMovements,
      ).toHaveLength(
        originalMovementCount,
      )

      expect(
        requireInventoryItem(
          state,
          TEST_INVENTORY_IDS.rice,
        ).stock,
      ).toBe(MAX_INVENTORY_STOCK)
    })

    it('should preserve unrelated household entities', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(next.catalog).toBe(state.catalog)

      expect(next.categories).toBe(
        state.categories,
      )

      expect(next.homeId).toBe(
        state.homeId,
      )

      expect(next.demoVersion).toBe(
        state.demoVersion,
      )
    })

    it('should preserve unrelated inventory items', () => {
      const state = createHomeDataFixture()

      const originalMilk =
        requireInventoryItem(
          state,
          TEST_INVENTORY_IDS.milk,
        )

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireInventoryItem(
          next,
          TEST_INVENTORY_IDS.milk,
        ),
      ).toBe(originalMilk)
    })

    it('should preserve unrelated shopping items', () => {
      const state = createHomeDataFixture()

      const originalMilk =
        requireShoppingItem(
          state,
          TEST_SHOPPING_IDS.milk,
        )

      const next = requireMutationSuccess(
        purchaseReducer(
          state,
          createPurchaseAction(),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ),
      ).toBe(originalMilk)
    })
  })
})
