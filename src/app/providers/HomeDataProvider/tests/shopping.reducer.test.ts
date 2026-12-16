
import {
  describe,
  expect,
  it,
} from 'vitest'

import type {
  NewShoppingItem,
  ShoppingItemChanges,
} from '../../../../features/shopping/types/shopping.types'

import type {
  HomeDataState,
  HomeShoppingAction,
  HomeMutationErrorCode,
} from '../homeData.types'

import {
  shoppingReducer,
} from '../reducers/shopping.reducer'

import {
  purchaseReducer,
} from '../reducers/purchase.reducer'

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
   IDUNN - SHOPPING REDUCER TESTS
   ======================================== */

/* ========================================
   TEST CONSTANTS
   ======================================== */

const NEW_ITEM_ID = 'test-shopping-new'

const APPLICATION_ID = 'test-application-1'

const PURCHASE_MOVEMENT_ID =
  'test-purchase-movement-1'

/* ========================================
   ACTION FACTORIES
   ======================================== */

function createAddAction(
  overrides: Partial<NewShoppingItem> = {},
  mergeId?: string,
): Extract<
  HomeShoppingAction,
  { type: 'shopping/add' }
> {
  return {
    type: 'shopping/add',

    payload: {
      item: {
        productId: TEST_PRODUCT_IDS.yogurt,

        name: 'Yogur natural',

        quantity: 4,

        unit: 'unidades',

        category: 'Lácteos',

        icon: 'milk',

        ...overrides,
      },

      itemId: NEW_ITEM_ID,

      ...(mergeId !== undefined
        ? { mergeId }
        : {}),
    },
  }
}

function createCustomAddAction(
  overrides: Partial<NewShoppingItem> = {},
): Extract<
  HomeShoppingAction,
  { type: 'shopping/add' }
> {
  return {
    type: 'shopping/add',

    payload: {
      item: {
        name: 'Papel de cocina',

        quantity: 2,

        unit: 'paquetes',

        category: 'Hogar',

        icon: 'package',

        ...overrides,
      },

      itemId: NEW_ITEM_ID,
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

function createQuantityAction(
  quantity: number,
  itemId: string = TEST_SHOPPING_IDS.milk,
): HomeShoppingAction {
  return {
    type: 'shopping/update-quantity',

    payload: {
      itemId,
      quantity,
    },
  }
}

function createEditAction(
  overrides: Partial<ShoppingItemChanges> = {},
  itemId: string = TEST_SHOPPING_IDS.milk,
): HomeShoppingAction {
  return {
    type: 'shopping/edit',

    payload: {
      itemId,

      changes: {
        name: 'Leche entera',

        quantity: 5,

        unit: 'litros',

        ...overrides,
      },
    },
  }
}

function createRemoveAction(
  itemId: string = TEST_SHOPPING_IDS.milk,
): HomeShoppingAction {
  return {
    type: 'shopping/remove',

    payload: {
      itemId,
    },
  }
}

/* ========================================
   TEST HELPERS
   ======================================== */

function requireShoppingItem(
  state: HomeDataState,
  itemId: string,
) {
  const item = state.shoppingItems.find(
    (current) => current.id === itemId,
  )

  if (!item) {
    throw new Error(
      `Shopping item ${itemId} not found.`,
    )
  }

  return item
}

function expectUnchangedInventory(
  original: HomeDataState,
  next: HomeDataState,
): void {
  expect(next.homeProducts).toBe(
    original.homeProducts,
  )

  expect(next.stockMovements).toBe(
    original.stockMovements,
  )

  expect(next.purchaseApplications).toBe(
    original.purchaseApplications,
  )

  expect(next.catalog).toBe(
    original.catalog,
  )

  expect(next.categories).toBe(
    original.categories,
  )

  expect(next.homeId).toBe(original.homeId)

  expect(next.demoVersion).toBe(
    original.demoVersion,
  )
}

function createStateWithCustomItem(): HomeDataState {
  return requireMutationSuccess(
    shoppingReducer(
      createHomeDataFixture(),
      createCustomAddAction(),
    ),
  )
}

function createStateWithAppliedPurchase(): HomeDataState {
  return requireMutationSuccess(
    purchaseReducer(
      createHomeDataFixture(),
      {
        type: 'purchase/apply',

        payload: {
          shoppingItemId:
            TEST_SHOPPING_IDS.rice,

          applicationId: APPLICATION_ID,

          movementId: PURCHASE_MOVEMENT_ID,

          metadata: createTestMetadata(),
        },
      },
    ),
  )
}

function createMilkAddAction(
  quantity = 2,
  mergeId?: string,
) {
  return createAddAction(
    {
      productId: TEST_PRODUCT_IDS.milk,

      quantity,
    },
    mergeId,
  )
}

function expectRejectedAction(
  state: HomeDataState,
  action: HomeShoppingAction,
  code: HomeMutationErrorCode,
): void {
  const snapshot = createHomeDataFixture(state)

  deepFreeze(state)

  requireMutationError(
    shoppingReducer(state, action),
    code,
  )

  expect(state).toEqual(snapshot)
}

/* ========================================
   SHOPPING REDUCER
   ======================================== */

describe('ShoppingReducer', () => {
  /* ======================================
     ADD SHOPPING ITEM
     ====================================== */

  describe('shopping/add', () => {
    it('should add a linked catalog product', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createAddAction(),
        ),
      )

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length + 1,
      )

      expect(
        requireShoppingItem(next, NEW_ITEM_ID),
      ).toMatchObject({
        id: NEW_ITEM_ID,

        productId: TEST_PRODUCT_IDS.yogurt,

        homeProductId: TEST_INVENTORY_IDS.yogurt,

        name: 'Yogur natural',

        quantity: 4,

        unit: 'unidades',

        category: 'Lácteos',

        icon: 'milk',

        purchased: false,
      })

      expectUnchangedInventory(state, next)
    })

    it('should normalize linked product information', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createAddAction({
            name: 'Incorrect name',

            unit: 'kilogramos',

            category: 'Incorrect category',

            icon: 'package',

            homeProductId: 'incorrect-inventory',
          }),
        ),
      )

      expect(
        requireShoppingItem(next, NEW_ITEM_ID),
      ).toMatchObject({
        name: 'Yogur natural',

        unit: 'unidades',

        category: 'Lácteos',

        icon: 'milk',

        homeProductId: TEST_INVENTORY_IDS.yogurt,
      })
    })

    it('should add catalog products without inventory', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createAddAction({
            productId: TEST_PRODUCT_IDS.oatMilk,
          }),
        ),
      )

      const item = requireShoppingItem(
        next,
        NEW_ITEM_ID,
      )

      expect(item).toMatchObject({
        productId: TEST_PRODUCT_IDS.oatMilk,

        name: 'Leche de avena',

        unit: 'litros',

        purchased: false,
      })

      expect(item.homeProductId).toBeUndefined()

      expectUnchangedInventory(state, next)
    })

    it('should add a custom shopping item', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createCustomAddAction(),
        ),
      )

      const item = requireShoppingItem(
        next,
        NEW_ITEM_ID,
      )

      expect(item).toMatchObject({
        name: 'Papel de cocina',

        quantity: 2,

        unit: 'paquetes',

        category: 'Hogar',

        purchased: false,
      })

      expect(item.productId).toBeUndefined()

      expect(item.homeProductId).toBeUndefined()
    })

    it('should trim custom item information', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createCustomAddAction({
            name: '  Papel de cocina  ',

            unit: '  paquetes  ',

            category: '  Hogar  ',
          }),
        ),
      )

      expect(
        requireShoppingItem(next, NEW_ITEM_ID),
      ).toMatchObject({
        name: 'Papel de cocina',

        unit: 'paquetes',

        category: 'Hogar',
      })
    })

    it('should assign a fallback category', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createCustomAddAction({
            category: ' ',
          }),
        ),
      )

      expect(
        requireShoppingItem(next, NEW_ITEM_ID).category,
      ).toBe('Sin categoría')
    })

    it('should reject unknown catalog products', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createAddAction({
          productId: 'unknown-product',
        }),

        'PRODUCT_NOT_FOUND',
      )
    })

    it('should reject archived catalog products', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        catalog: initial.catalog.map(
          (entry) =>
            entry.product.id === TEST_PRODUCT_IDS.yogurt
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

      expectRejectedAction(
        state,

        createAddAction(),

        'PRODUCT_ARCHIVED',
      )
    })

    it('should reject products from another home', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        catalog: initial.catalog.map(
          (entry) =>
            entry.product.id === TEST_PRODUCT_IDS.yogurt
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

      expectRejectedAction(
        state,

        createAddAction(),

        'PRODUCT_NOT_FOUND',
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
    ])('should reject invalid quantities: %s', (quantity) => {
      expectRejectedAction(
        createHomeDataFixture(),

        createAddAction({
          quantity,
        }),

        'INVALID_QUANTITY',
      )
    })

    it('should accept the maximum safe integer quantity', () => {
      const next = requireMutationSuccess(
        shoppingReducer(
          createHomeDataFixture(),

          createAddAction({
            quantity: Number.MAX_SAFE_INTEGER,
          }),
        ),
      )

      expect(
        requireShoppingItem(next, NEW_ITEM_ID).quantity,
      ).toBe(Number.MAX_SAFE_INTEGER)
    })

    it('should reject empty custom names', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createCustomAddAction({
          name: ' ',
        }),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject empty custom units', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createCustomAddAction({
          unit: ' ',
        }),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject orphan inventory references', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createCustomAddAction({
          homeProductId: TEST_INVENTORY_IDS.milk,
        }),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject duplicate item identifiers', () => {
      const action = createAddAction()

      action.payload.itemId =
        TEST_SHOPPING_IDS.milk

      expectRejectedAction(
        createHomeDataFixture(),

        action,

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject empty item identifiers', () => {
      const action = createAddAction()

      action.payload.itemId = ' '

      expectRejectedAction(
        createHomeDataFixture(),

        action,

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should preserve the original state when adding', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const snapshot = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createAddAction(),
        ),
      )

      expect(state).toEqual(snapshot)

      expect(next).not.toBe(state)

      expect(next.shoppingItems).not.toBe(
        state.shoppingItems,
      )

      expectUnchangedInventory(state, next)
    })
  })

  /* ======================================
     DUPLICATE ITEMS
     ====================================== */

  describe('shopping/add - duplicates', () => {
    it('should request confirmation for a pending duplicate', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const snapshot = createHomeDataFixture()

      const result = shoppingReducer(
        state,
        createMilkAddAction(),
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

        purchased: false,
      })

      expect(state).toEqual(snapshot)
    })

    it('should return an independent duplicate item', () => {
      const state = createHomeDataFixture()

      const result = shoppingReducer(
        state,
        createMilkAddAction(),
      )

      if (result.status !== 'duplicate') {
        throw new Error(
          'Expected duplicate result.',
        )
      }

      expect(result.item).not.toBe(
        requireShoppingItem(
          state,
          TEST_SHOPPING_IDS.milk,
        ),
      )
    })

    it('should merge quantities after confirmation', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createMilkAddAction(
            2,
            TEST_SHOPPING_IDS.milk,
          ),
        ),
      )

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length,
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ).quantity,
      ).toBe(5)

      expect(
        next.shoppingItems.some(
          (item) => item.id === NEW_ITEM_ID,
        ),
      ).toBe(false)

      expectUnchangedInventory(state, next)
    })

    it('should reject an incorrect merge identifier', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createMilkAddAction(
          2,
          TEST_SHOPPING_IDS.eggs,
        ),

        'STALE_CONFIRMATION',
      )
    })

    it('should reject a merge when the duplicate no longer exists', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        shoppingItems: initial.shoppingItems.filter(
          (item) =>
            item.id !== TEST_SHOPPING_IDS.milk,
        ),
      })

      expectRejectedAction(
        state,

        createMilkAddAction(
          2,
          TEST_SHOPPING_IDS.milk,
        ),

        'STALE_CONFIRMATION',
      )
    })

    it('should reject merged quantity overflow', () => {
      const initial = createHomeDataFixture()

      const state = createHomeDataFixture({
        shoppingItems: initial.shoppingItems.map(
          (item) =>
            item.id === TEST_SHOPPING_IDS.milk
              ? {
                  ...item,

                  quantity: Number.MAX_SAFE_INTEGER,
                }
              : item,
        ),
      })

      expectRejectedAction(
        state,

        createMilkAddAction(
          1,
          TEST_SHOPPING_IDS.milk,
        ),

        'INVALID_QUANTITY',
      )
    })

    it('should not merge with already purchased items', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createAddAction({
            productId: TEST_PRODUCT_IDS.rice,

            quantity: 3,
          }),
        ),
      )

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length + 1,
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.rice,
        ).purchased,
      ).toBe(true)

      expect(
        requireShoppingItem(next, NEW_ITEM_ID),
      ).toMatchObject({
        productId: TEST_PRODUCT_IDS.rice,

        quantity: 3,

        purchased: false,
      })
    })

    it('should detect normalized custom duplicates', () => {
      const state = createStateWithCustomItem()

      const action = createCustomAddAction({
        name: '  PAPEL   DE COCINA  ',

        unit: 'PAQUETES',
      })

      action.payload.itemId =
        'test-shopping-second'

      const result = shoppingReducer(
        state,
        action,
      )

      expect(result.status).toBe('duplicate')
    })

    it('should allow custom items with different units', () => {
      const state = createStateWithCustomItem()

      const action = createCustomAddAction({
        unit: 'unidades',
      })

      action.payload.itemId =
        'test-shopping-second'

      const next = requireMutationSuccess(
        shoppingReducer(state, action),
      )

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length + 1,
      )
    })

    it('should distinguish custom items from linked products', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createCustomAddAction({
            name: 'Leche entera',

            unit: 'litros',

            category: 'Lácteos',
          }),
        ),
      )

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length + 1,
      )
    })
  })

  /* ======================================
     TOGGLE PURCHASED STATUS
     ====================================== */

  describe('shopping/toggle', () => {
    it('should mark an item as purchased', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createToggleAction(true),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ).purchased,
      ).toBe(true)

      expectUnchangedInventory(state, next)
    })

    it('should return an unapplied purchase to pending', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createToggleAction(
            false,
            TEST_SHOPPING_IDS.rice,
          ),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.rice,
        ).purchased,
      ).toBe(false)

      expectUnchangedInventory(state, next)
    })

    it('should preserve state when status does not change', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createToggleAction(false),
        ),
      )

      expect(next).toBe(state)
    })

    it('should reject unknown shopping items', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createToggleAction(
          true,
          'unknown-shopping-item',
        ),

        'SHOPPING_ITEM_NOT_FOUND',
      )
    })

    it('should reject undo when a pending duplicate exists', () => {
      const state = requireMutationSuccess(
        shoppingReducer(
          createHomeDataFixture(),

          createAddAction({
            productId: TEST_PRODUCT_IDS.rice,
          }),
        ),
      )

      expectRejectedAction(
        state,

        createToggleAction(
          false,
          TEST_SHOPPING_IDS.rice,
        ),

        'SHOPPING_ITEM_DUPLICATE',
      )
    })

    it('should not change stock when marking purchased', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createToggleAction(true),
        ),
      )

      const milk = next.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

      expect(milk?.stock).toBe(1)

      expectUnchangedInventory(state, next)
    })
  })

  /* ======================================
     UPDATE QUANTITY
     ====================================== */

  describe('shopping/update-quantity', () => {
    it('should update pending item quantity', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createQuantityAction(8),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ).quantity,
      ).toBe(8)

      expectUnchangedInventory(state, next)
    })

    it('should preserve state for unchanged quantity', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createQuantityAction(3),
        ),
      )

      expect(next).toBe(state)
    })

    it.each([
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ])('should reject invalid quantity updates: %s', (quantity) => {
      expectRejectedAction(
        createHomeDataFixture(),

        createQuantityAction(quantity),

        'INVALID_QUANTITY',
      )
    })

    it('should reject purchased item quantity changes', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createQuantityAction(
          10,
          TEST_SHOPPING_IDS.rice,
        ),

        'SHOPPING_ITEM_PURCHASED',
      )
    })

    it('should reject unknown item quantity changes', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createQuantityAction(
          2,
          'unknown-shopping-item',
        ),

        'SHOPPING_ITEM_NOT_FOUND',
      )
    })
  })

  /* ======================================
     EDIT SHOPPING ITEM
     ====================================== */

  describe('shopping/edit', () => {
    it('should edit pending linked product quantity', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createEditAction(),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ),
      ).toMatchObject({
        name: 'Leche entera',

        quantity: 5,

        unit: 'litros',
      })

      expectUnchangedInventory(state, next)
    })

    it('should preserve linked product name and unit', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createEditAction({
            name: 'Incorrect name',

            unit: 'kilogramos',
          }),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.milk,
        ),
      ).toMatchObject({
        name: 'Leche entera',

        unit: 'litros',

        quantity: 5,
      })
    })

    it('should edit custom item information', () => {
      const state = deepFreeze(
        createStateWithCustomItem(),
      )

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createEditAction(
            {
              name: '  Servilletas  ',

              quantity: 3,

              unit: '  paquetes  ',
            },

            NEW_ITEM_ID,
          ),
        ),
      )

      expect(
        requireShoppingItem(next, NEW_ITEM_ID),
      ).toMatchObject({
        name: 'Servilletas',

        quantity: 3,

        unit: 'paquetes',

        category: 'Hogar',
      })

      expectUnchangedInventory(state, next)
    })

    it('should reject empty edited custom names', () => {
      expectRejectedAction(
        createStateWithCustomItem(),

        createEditAction(
          {
            name: ' ',
          },
          NEW_ITEM_ID,
        ),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it('should reject empty edited custom units', () => {
      expectRejectedAction(
        createStateWithCustomItem(),

        createEditAction(
          {
            unit: ' ',
          },
          NEW_ITEM_ID,
        ),

        'INVALID_SHOPPING_ITEM',
      )
    })

    it.each([
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ])('should reject invalid edited quantities: %s', (quantity) => {
      expectRejectedAction(
        createHomeDataFixture(),

        createEditAction({
          quantity,
        }),

        'INVALID_QUANTITY',
      )
    })

    it('should reject editing purchased items', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createEditAction(
          {},
          TEST_SHOPPING_IDS.rice,
        ),

        'SHOPPING_ITEM_PURCHASED',
      )
    })

    it('should reject editing unknown items', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createEditAction(
          {},
          'unknown-shopping-item',
        ),

        'SHOPPING_ITEM_NOT_FOUND',
      )
    })

    it('should reject edits creating custom duplicates', () => {
      const initial = createStateWithCustomItem()

      const action = createCustomAddAction({
        name: 'Servilletas',
      })

      action.payload.itemId =
        'test-shopping-second'

      const state = requireMutationSuccess(
        shoppingReducer(initial, action),
      )

      expectRejectedAction(
        state,

        createEditAction(
          {
            name: 'Papel de cocina',

            quantity: 2,

            unit: 'paquetes',
          },

          'test-shopping-second',
        ),

        'SHOPPING_ITEM_DUPLICATE',
      )
    })

    it('should preserve state for unchanged edits', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createEditAction({
            quantity: 3,
          }),
        ),
      )

      expect(next).toBe(state)
    })
  })

  /* ======================================
     REMOVE SHOPPING ITEM
     ====================================== */

  describe('shopping/remove', () => {
    it('should remove pending items', () => {
      const state = deepFreeze(
        createHomeDataFixture(),
      )

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createRemoveAction(),
        ),
      )

      expect(next.shoppingItems).toHaveLength(
        state.shoppingItems.length - 1,
      )

      expect(
        next.shoppingItems.some(
          (item) =>
            item.id === TEST_SHOPPING_IDS.milk,
        ),
      ).toBe(false)

      expectUnchangedInventory(state, next)
    })

    it('should remove purchased items not applied to inventory', () => {
      const state = createHomeDataFixture()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createRemoveAction(
            TEST_SHOPPING_IDS.rice,
          ),
        ),
      )

      expect(
        next.shoppingItems.some(
          (item) =>
            item.id === TEST_SHOPPING_IDS.rice,
        ),
      ).toBe(false)

      expectUnchangedInventory(state, next)
    })

    it('should reject removing unknown items', () => {
      expectRejectedAction(
        createHomeDataFixture(),

        createRemoveAction(
          'unknown-shopping-item',
        ),

        'SHOPPING_ITEM_NOT_FOUND',
      )
    })

    it('should preserve unrelated shopping items', () => {
      const state = createHomeDataFixture()

      const originalEggs = requireShoppingItem(
        state,
        TEST_SHOPPING_IDS.eggs,
      )

      const next = requireMutationSuccess(
        shoppingReducer(
          state,
          createRemoveAction(),
        ),
      )

      expect(
        requireShoppingItem(
          next,
          TEST_SHOPPING_IDS.eggs,
        ),
      ).toBe(originalEggs)
    })
  })

  /* ======================================
     APPLIED PURCHASE PROTECTION
     ====================================== */

  describe('Applied purchase protection', () => {
    it('should reject returning applied purchases to pending', () => {
      expectRejectedAction(
        createStateWithAppliedPurchase(),

        createToggleAction(
          false,
          TEST_SHOPPING_IDS.rice,
        ),

        'PURCHASE_ALREADY_APPLIED',
      )
    })

    it('should reject quantity changes for applied purchases', () => {
      expectRejectedAction(
        createStateWithAppliedPurchase(),

        createQuantityAction(
          10,
          TEST_SHOPPING_IDS.rice,
        ),

        'PURCHASE_ALREADY_APPLIED',
      )
    })

    it('should reject editing applied purchases', () => {
      expectRejectedAction(
        createStateWithAppliedPurchase(),

        createEditAction(
          {},
          TEST_SHOPPING_IDS.rice,
        ),

        'PURCHASE_ALREADY_APPLIED',
      )
    })

    it('should reject removing applied purchases', () => {
      expectRejectedAction(
        createStateWithAppliedPurchase(),

        createRemoveAction(
          TEST_SHOPPING_IDS.rice,
        ),

        'PURCHASE_ALREADY_APPLIED',
      )
    })

    it('should allow an unchanged purchased status', () => {
      const state = createStateWithAppliedPurchase()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createToggleAction(
            true,
            TEST_SHOPPING_IDS.rice,
          ),
        ),
      )

      expect(next).toBe(state)
    })

    it('should allow a new purchase of an already applied product', () => {
      const state = createStateWithAppliedPurchase()

      const next = requireMutationSuccess(
        shoppingReducer(
          state,

          createAddAction({
            productId: TEST_PRODUCT_IDS.rice,

            quantity: 2,
          }),
        ),
      )

      expect(
        requireShoppingItem(next, NEW_ITEM_ID),
      ).toMatchObject({
        productId: TEST_PRODUCT_IDS.rice,

        quantity: 2,

        purchased: false,
      })

      expectUnchangedInventory(state, next)
    })

    it('should reject reusing an applied shopping identifier', () => {
      const initial = createStateWithAppliedPurchase()

      const state = createHomeDataFixture({
        ...initial,

        shoppingItems: initial.shoppingItems.filter(
          (item) =>
            item.id !== TEST_SHOPPING_IDS.rice,
        ),
      })

      const action = createAddAction()

      action.payload.itemId =
        TEST_SHOPPING_IDS.rice

      expectRejectedAction(
        state,

        action,

        'INVALID_SHOPPING_ITEM',
      )
    })
  })
})
