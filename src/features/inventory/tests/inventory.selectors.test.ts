
import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  createHomeDataFixture,
  deepFreeze,
  TEST_PRODUCT_IDS,
  TEST_INVENTORY_IDS,
  TEST_TIMESTAMP,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  selectInventoryItems,
  selectInventoryCatalog,
  selectInventoryCategories,
  selectInventoryMovements,
  selectInventoryItemById,
} from '../utils/inventory.selectors'

/* =========================================
   IDUNN - INVENTORY SELECTOR TESTS
   ========================================= */

/* =========================================
   INVENTORY ITEMS
   ========================================= */

describe('selectInventoryItems', () => {
  it('should return all home inventory items', () => {
    const state = createHomeDataFixture()

    const items = selectInventoryItems(state)

    expect(items).toHaveLength(7)
  })

  it('should resolve catalog product data', () => {
    const state = createHomeDataFixture()

    const items = selectInventoryItems(state)

    const milk = items.find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk).toMatchObject({
      productId: TEST_PRODUCT_IDS.milk,

      product: {
        name: 'Leche entera',
        unit: 'l',
      },

      stock: 1,
      minStock: 3,
      categoryName: 'Lácteos',
      icon: 'milk',
    })
  })

  it('should preserve inventory locations', () => {
    const state = createHomeDataFixture()

    const items = selectInventoryItems(state)

    const milk = items.find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk?.location).toBe('fridge')
  })

  it('should preserve inventory order', () => {
    const state = createHomeDataFixture()

    const items = selectInventoryItems(state)

    expect(
      items.map((item) => item.id),
    ).toEqual(
      state.homeProducts.map(
        (item) => item.id,
      ),
    )
  })

  it('should return an empty inventory', () => {
    const state = createHomeDataFixture({
      homeProducts: [],
    })

    expect(
      selectInventoryItems(state),
    ).toEqual([])
  })

  it('should exclude inventory from another home', () => {
    const initialState =
      createHomeDataFixture()

    const originalItem =
      initialState.homeProducts[0]!

    const state = createHomeDataFixture({
      homeProducts: [
        ...initialState.homeProducts,
        {
          ...originalItem,
          id: 'foreign-inventory',
          homeId: 'another-home',
        },
      ],
    })

    const items = selectInventoryItems(state)

    expect(items).toHaveLength(7)

    expect(
      items.every(
        (item) => item.homeId === state.homeId,
      ),
    ).toBe(true)
  })

  it('should exclude inaccessible private products', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.map(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk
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

    expect(
      selectInventoryItems(state).some(
        (item) =>
          item.productId === TEST_PRODUCT_IDS.milk,
      ),
    ).toBe(false)
  })

  it('should retain products private to the current home', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.map(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk
            ? {
                ...entry,
                product: {
                  ...entry.product,
                  homeId: initialState.homeId,
                },
              }
            : entry,
      ),
    })

    expect(
      selectInventoryItems(state).some(
        (item) =>
          item.productId === TEST_PRODUCT_IDS.milk,
      ),
    ).toBe(true)
  })

  it('should exclude inventory without a catalog product', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.filter(
        (entry) =>
          entry.product.id !== TEST_PRODUCT_IDS.milk,
      ),
    })

    expect(
      selectInventoryItems(state),
    ).toHaveLength(6)
  })

  it('should preserve archived inventory products', () => {
    const initialState =
      createHomeDataFixture()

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

    const milk = selectInventoryItems(state).find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(
      milk?.product.archivedAt,
    ).toBe(TEST_TIMESTAMP)
  })

  it('should resolve an unassigned category as null', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.map(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk
            ? {
                ...entry,
                product: {
                  ...entry.product,
                  categoryId: null,
                },
              }
            : entry,
      ),
    })

    const milk = selectInventoryItems(state).find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk?.categoryName).toBeNull()
  })

  it('should resolve a missing category as null', () => {
    const state = createHomeDataFixture({
      categories: [],
    })

    expect(
      selectInventoryItems(state).every(
        (item) => item.categoryName === null,
      ),
    ).toBe(true)
  })

  it('should not mutate the source state', () => {
    const state = deepFreeze(
      createHomeDataFixture(),
    )

    expect(
      selectInventoryItems(state),
    ).toHaveLength(7)
  })

  it('should create independent presentation objects', () => {
    const state = createHomeDataFixture()

    const items = selectInventoryItems(state)

    const source = state.homeProducts.find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    const sourceProduct = state.catalog.find(
      (entry) =>
        entry.product.id === TEST_PRODUCT_IDS.milk,
    )

    const milk = items.find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk).toBeDefined()

    expect(milk).not.toBe(source)

    expect(milk?.product).not.toBe(
      sourceProduct?.product,
    )
  })
})

/* =========================================
   AVAILABLE CATALOG
   ========================================= */

describe('selectInventoryCatalog', () => {
  it('should return all available catalog products', () => {
    const state = createHomeDataFixture()

    expect(
      selectInventoryCatalog(state),
    ).toHaveLength(12)
  })

  it('should retain products already in the inventory', () => {
    const state = createHomeDataFixture()

    expect(
      selectInventoryCatalog(state).some(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk,
      ),
    ).toBe(true)
  })

  it('should exclude archived products', () => {
    const initialState =
      createHomeDataFixture()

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

    const catalog =
      selectInventoryCatalog(state)

    expect(catalog).toHaveLength(11)

    expect(
      catalog.every(
        (entry) =>
          entry.product.archivedAt === null,
      ),
    ).toBe(true)
  })

  it('should exclude private products from another home', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.map(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk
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

    expect(
      selectInventoryCatalog(state).some(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk,
      ),
    ).toBe(false)
  })

  it('should include private products of the current home', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      catalog: initialState.catalog.map(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk
            ? {
                ...entry,
                product: {
                  ...entry.product,
                  homeId: initialState.homeId,
                },
              }
            : entry,
      ),
    })

    expect(
      selectInventoryCatalog(state).some(
        (entry) =>
          entry.product.id === TEST_PRODUCT_IDS.milk,
      ),
    ).toBe(true)
  })

  it('should resolve product categories and icons', () => {
    const state = createHomeDataFixture()

    const milk = selectInventoryCatalog(state).find(
      (entry) =>
        entry.product.id === TEST_PRODUCT_IDS.milk,
    )

    expect(milk).toMatchObject({
      categoryName: 'Lácteos',
      icon: 'milk',
    })
  })

  it('should sort catalog products alphabetically', () => {
    const state = createHomeDataFixture()

    const names = selectInventoryCatalog(state).map(
      (entry) => entry.product.name,
    )

    expect(names).toEqual(
      [...names].sort(
        (first, second) =>
          first.localeCompare(second, 'es'),
      ),
    )
  })

  it('should return an empty catalog', () => {
    const state = createHomeDataFixture({
      catalog: [],
    })

    expect(
      selectInventoryCatalog(state),
    ).toEqual([])
  })

  it('should not mutate the original catalog', () => {
    const state = deepFreeze(
      createHomeDataFixture(),
    )

    expect(
      selectInventoryCatalog(state),
    ).toHaveLength(12)
  })
})

/* =========================================
   PRODUCT CATEGORIES
   ========================================= */

describe('selectInventoryCategories', () => {
  it('should return all product categories', () => {
    const state = createHomeDataFixture()

    expect(
      selectInventoryCategories(state),
    ).toHaveLength(7)
  })

  it('should sort categories alphabetically', () => {
    const state = createHomeDataFixture()

    const names = selectInventoryCategories(
      state,
    ).map((category) => category.name)

    expect(names).toEqual(
      [...names].sort(
        (first, second) =>
          first.localeCompare(second, 'es'),
      ),
    )
  })

  it('should return an empty category list', () => {
    const state = createHomeDataFixture({
      categories: [],
    })

    expect(
      selectInventoryCategories(state),
    ).toEqual([])
  })

  it('should preserve the original category objects', () => {
    const state = deepFreeze(
      createHomeDataFixture(),
    )

    const categories =
      selectInventoryCategories(state)

    const first = categories[0]!

    const source = state.categories.find(
      (category) => category.id === first.id,
    )

    expect(first).toEqual(source)

    expect(first).not.toBe(source)
  })
})

/* =========================================
   STOCK MOVEMENTS
   ========================================= */

describe('selectInventoryMovements', () => {
  it('should return all current home movements', () => {
    const state = createHomeDataFixture()

    expect(
      selectInventoryMovements(state),
    ).toHaveLength(5)
  })

  it('should exclude orphan movements', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      stockMovements: [
        ...initialState.stockMovements,
        {
          ...initialState.stockMovements[0]!,
          id: 'orphan-movement',
          homeProductId: 'unknown-inventory',
        },
      ],
    })

    expect(
      selectInventoryMovements(state),
    ).toHaveLength(5)
  })

  it('should exclude movements from another home', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      homeProducts: [
        ...initialState.homeProducts,
        {
          ...initialState.homeProducts[0]!,
          id: 'foreign-inventory',
          homeId: 'another-home',
        },
      ],

      stockMovements: [
        ...initialState.stockMovements,
        {
          ...initialState.stockMovements[0]!,
          id: 'foreign-movement',
          homeProductId: 'foreign-inventory',
        },
      ],
    })

    expect(
      selectInventoryMovements(state),
    ).toHaveLength(5)
  })

  it('should preserve movement order', () => {
    const state = createHomeDataFixture()

    expect(
      selectInventoryMovements(state).map(
        (movement) => movement.id,
      ),
    ).toEqual(
      state.stockMovements.map(
        (movement) => movement.id,
      ),
    )
  })

  it('should return no movements for an empty inventory', () => {
    const state = createHomeDataFixture({
      homeProducts: [],
    })

    expect(
      selectInventoryMovements(state),
    ).toEqual([])
  })

  it('should return independent movement objects', () => {
    const state = deepFreeze(
      createHomeDataFixture(),
    )

    const movements =
      selectInventoryMovements(state)

    expect(movements).toEqual(
      state.stockMovements,
    )

    expect(movements[0]).not.toBe(
      state.stockMovements[0],
    )
  })
})

/* =========================================
   INVENTORY ITEM LOOKUP
   ========================================= */

describe('selectInventoryItemById', () => {
  it('should find an existing inventory item', () => {
    const state = createHomeDataFixture()

    const item = selectInventoryItemById(
      state,
      TEST_INVENTORY_IDS.milk,
    )

    expect(item?.product.name).toBe(
      'Leche entera',
    )
  })

  it('should return undefined for an unknown item', () => {
    const state = createHomeDataFixture()

    expect(
      selectInventoryItemById(
        state,
        'unknown-item',
      ),
    ).toBeUndefined()
  })

  it('should not return an item from another home', () => {
    const initialState =
      createHomeDataFixture()

    const state = createHomeDataFixture({
      homeProducts: [
        {
          ...initialState.homeProducts[0]!,
          id: 'foreign-inventory',
          homeId: 'another-home',
        },
      ],
    })

    expect(
      selectInventoryItemById(
        state,
        'foreign-inventory',
      ),
    ).toBeUndefined()
  })
})
