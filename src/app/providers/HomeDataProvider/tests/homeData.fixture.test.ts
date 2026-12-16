
import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  createHomeDataFixture,
  createTestMetadata,
  requireMutationSuccess,
  requireMutationError,
  deepFreeze,
  TEST_HOME_ID,
  TEST_TIMESTAMP,
  TEST_USER_ID,
  TEST_PRODUCT_IDS,
  TEST_INVENTORY_IDS,
  TEST_SHOPPING_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - HOME DATA FIXTURE TESTS
   ======================================== */

describe('HomeData fixture', () => {
  /* ======================================
     INITIAL STATE
     ====================================== */

  it('should create the expected initial state', () => {
    const state = createHomeDataFixture()

    expect(state.homeId).toBe(TEST_HOME_ID)

    expect(state.catalog).toHaveLength(12)

    expect(state.categories).toHaveLength(7)

    expect(state.homeProducts).toHaveLength(7)

    expect(state.stockMovements).toHaveLength(5)

    expect(state.shoppingItems).toHaveLength(6)

    expect(state.purchaseApplications).toHaveLength(0)

    expect(state.demoVersion).toBe(0)
  })

  /* ======================================
     INVENTORY INTEGRITY
     ====================================== */

  it('should contain inventory products belonging to the active home', () => {
    const state = createHomeDataFixture()

    expect(
      state.homeProducts.every(
        (item) =>
          item.homeId === state.homeId,
      ),
    ).toBe(true)
  })

  it('should link every inventory item to a catalog product', () => {
    const state = createHomeDataFixture()

    const productIds = new Set(
      state.catalog.map(
        ({ product }) => product.id,
      ),
    )

    expect(
      state.homeProducts.every(
        (item) =>
          productIds.has(item.productId),
      ),
    ).toBe(true)
  })

  it('should not contain duplicate inventory products', () => {
    const state = createHomeDataFixture()

    const productIds =
      state.homeProducts.map(
        (item) => item.productId,
      )

    expect(
      new Set(productIds).size,
    ).toBe(productIds.length)
  })

  it('should contain five products below minimum stock', () => {
    const state = createHomeDataFixture()

    const lowStockProducts =
      state.homeProducts.filter(
        (item) =>
          item.stock < item.minStock,
      )

    expect(lowStockProducts).toHaveLength(5)
  })

  it('should contain two products without stock', () => {
    const state = createHomeDataFixture()

    const emptyProducts =
      state.homeProducts.filter(
        (item) => item.stock === 0,
      )

    expect(emptyProducts).toHaveLength(2)
  })

  /* ======================================
     CATALOG INTEGRITY
     ====================================== */

  it('should contain valid category references', () => {
    const state = createHomeDataFixture()

    const categoryIds = new Set(
      state.categories.map(
        (category) => category.id,
      ),
    )

    expect(
      state.catalog.every(
        ({ product }) =>
          product.categoryId === null ||
          categoryIds.has(product.categoryId),
      ),
    ).toBe(true)
  })

  /* ======================================
     STOCK MOVEMENT INTEGRITY
     ====================================== */

  it('should link every movement to an inventory item', () => {
    const state = createHomeDataFixture()

    const inventoryIds = new Set(
      state.homeProducts.map(
        (item) => item.id,
      ),
    )

    expect(
      state.stockMovements.every(
        (movement) =>
          inventoryIds.has(
            movement.homeProductId,
          ),
      ),
    ).toBe(true)
  })

  it('should have initial movements consistent with stock', () => {
    const state = createHomeDataFixture()

    for (const item of state.homeProducts) {
      const movements =
        state.stockMovements.filter(
          (movement) =>
            movement.homeProductId === item.id,
        )

      if (item.stock === 0) {
        expect(movements).toHaveLength(0)

        continue
      }

      expect(movements).toHaveLength(1)

      expect(movements[0]).toMatchObject({
        delta: item.stock,

        stockAfter: item.stock,

        reason: 'initial',
      })
    }
  })

  /* ======================================
     SHOPPING INTEGRITY
     ====================================== */

  it('should contain four pending and two purchased items', () => {
    const state = createHomeDataFixture()

    const pending =
      state.shoppingItems.filter(
        (item) => !item.purchased,
      )

    const purchased =
      state.shoppingItems.filter(
        (item) => item.purchased,
      )

    expect(pending).toHaveLength(4)

    expect(purchased).toHaveLength(2)
  })

  it('should link shopping items to valid catalog products', () => {
    const state = createHomeDataFixture()

    const productIds = new Set(
      state.catalog.map(
        ({ product }) => product.id,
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

  it('should contain consistent shopping inventory references', () => {
    const state = createHomeDataFixture()

    for (const item of state.shoppingItems) {
      if (item.homeProductId === undefined) {
        continue
      }

      const inventoryItem =
        state.homeProducts.find(
          (product) =>
            product.id === item.homeProductId,
        )

      expect(inventoryItem).toBeDefined()

      expect(inventoryItem?.productId).toBe(
        item.productId,
      )
    }
  })

  it('should contain the expected rice purchase scenario', () => {
    const state = createHomeDataFixture()

    const inventoryItem =
      state.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.rice,
      )

    const shoppingItem =
      state.shoppingItems.find(
        (item) =>
          item.id === TEST_SHOPPING_IDS.rice,
      )

    expect(inventoryItem).toMatchObject({
      productId: TEST_PRODUCT_IDS.rice,

      stock: 0,

      minStock: 2,
    })

    expect(shoppingItem).toMatchObject({
      productId: TEST_PRODUCT_IDS.rice,

      homeProductId: TEST_INVENTORY_IDS.rice,

      quantity: 2,

      purchased: true,
    })
  })

  /* ======================================
     FIXTURE INDEPENDENCE
     ====================================== */

  it('should create independent state instances', () => {
    const first = createHomeDataFixture()

    const second = createHomeDataFixture()

    expect(first).toEqual(second)

    expect(first).not.toBe(second)

    expect(first.catalog).not.toBe(
      second.catalog,
    )

    expect(first.categories).not.toBe(
      second.categories,
    )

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
    const first = createHomeDataFixture()

    const second = createHomeDataFixture()

    expect(first.catalog[0]?.product).not.toBe(
      second.catalog[0]?.product,
    )
  })

  it('should support custom initial states', () => {
    const state = createHomeDataFixture({
      shoppingItems: [],

      demoVersion: 5,
    })

    expect(state.shoppingItems).toHaveLength(0)

    expect(state.demoVersion).toBe(5)

    expect(state.homeProducts).toHaveLength(7)
  })

  it('should clone overridden entities', () => {
    const original = createHomeDataFixture()

    const state = createHomeDataFixture({
      homeProducts: original.homeProducts,
    })

    expect(state.homeProducts).toEqual(
      original.homeProducts,
    )

    expect(state.homeProducts).not.toBe(
      original.homeProducts,
    )

    expect(state.homeProducts[0]).not.toBe(
      original.homeProducts[0],
    )
  })

  /* ======================================
     MUTATION METADATA
     ====================================== */

  it('should create deterministic mutation metadata', () => {
    expect(
      createTestMetadata(),
    ).toEqual({
      timestamp: TEST_TIMESTAMP,

      userId: TEST_USER_ID,
    })
  })

  it('should support metadata overrides', () => {
    expect(
      createTestMetadata({
        userId: null,
      }),
    ).toEqual({
      timestamp: TEST_TIMESTAMP,

      userId: null,
    })
  })

  /* ======================================
     MUTATION RESULT HELPERS
     ====================================== */

  it('should extract successful mutation state', () => {
    const state = createHomeDataFixture()

    const result = requireMutationSuccess({
      status: 'success',

      state,
    })

    expect(result).toBe(state)
  })

  it('should reject unsuccessful mutation results', () => {
    expect(() =>
      requireMutationSuccess({
        status: 'error',

        code: 'INVALID_STOCK',

        message: 'Invalid stock',
      }),
    ).toThrow('INVALID_STOCK')
  })

  it('should validate mutation error codes', () => {
    const result = requireMutationError(
      {
        status: 'error',

        code: 'INVALID_STOCK',

        message: 'Invalid stock',
      },
      'INVALID_STOCK',
    )

    expect(result.code).toBe('INVALID_STOCK')
  })

  it('should reject unexpected mutation error codes', () => {
    expect(() =>
      requireMutationError(
        {
          status: 'error',

          code: 'INVALID_STOCK',

          message: 'Invalid stock',
        },
        'INVALID_QUANTITY',
      ),
    ).toThrow('INVALID_QUANTITY')
  })

  /* ======================================
     IMMUTABILITY
     ====================================== */

  it('should freeze the complete state recursively', () => {
    const state = deepFreeze(
      createHomeDataFixture(),
    )

    expect(Object.isFrozen(state)).toBe(true)

    expect(
      Object.isFrozen(state.catalog),
    ).toBe(true)

    expect(
      Object.isFrozen(state.catalog[0]),
    ).toBe(true)

    expect(
      Object.isFrozen(state.catalog[0]?.product),
    ).toBe(true)

    expect(
      Object.isFrozen(state.homeProducts),
    ).toBe(true)

    expect(
      Object.isFrozen(state.homeProducts[0]),
    ).toBe(true)

    expect(
      Object.isFrozen(state.shoppingItems[0]),
    ).toBe(true)

    expect(
      Object.isFrozen(state.stockMovements[0]),
    ).toBe(true)
  })

  it('should prevent accidental stock mutations', () => {
    const state = deepFreeze(
      createHomeDataFixture(),
    )

    const item = state.homeProducts.find(
      (product) =>
        product.id === TEST_INVENTORY_IDS.milk,
    )

    if (!item) {
      throw new Error(
        'Milk inventory fixture not found.',
      )
    }

    expect(() => {
      item.stock = 999
    }).toThrow(TypeError)

    expect(item.stock).toBe(1)
  })

  it('should not freeze other fixture instances', () => {
    const frozen = deepFreeze(
      createHomeDataFixture(),
    )

    const independent =
      createHomeDataFixture()

    expect(
      Object.isFrozen(frozen),
    ).toBe(true)

    expect(
      Object.isFrozen(independent),
    ).toBe(false)

    expect(
      Object.isFrozen(independent.homeProducts[0]),
    ).toBe(false)
  })
})
