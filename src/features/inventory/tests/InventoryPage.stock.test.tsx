
// @vitest-environment jsdom

import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  render,
  screen,
  within,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

import {
  HomeDataProvider,
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import {
  createHomeDataFixture,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  MAX_INVENTORY_STOCK,
} from '../constants/inventory.constants'

import {
  InventoryPage,
} from '../pages/InventoryPage'

/* =========================================
   TEST TYPES
   ========================================= */

type TestUser = ReturnType<
  typeof userEvent.setup
>

/* =========================================
   TEST CONSTANTS
   ========================================= */

const MILK_PRODUCT_ID = 'product-1'
const MILK_PRODUCT_NAME = 'Leche entera'

const EGGS_PRODUCT_ID = 'product-4'
const EGGS_PRODUCT_NAME = 'Huevos'

const RICE_PRODUCT_ID = 'product-5'
const RICE_PRODUCT_NAME = 'Arroz'

/* =========================================
   SHARED STATE OBSERVER
   ========================================= */

function HomeDataObserver() {
  const { state } = useHomeData()

  return (
    <output
      hidden
      data-testid="home-data-state"
    >
      {JSON.stringify(state)}
    </output>
  )
}

/* =========================================
   TEST RENDER
   ========================================= */

function renderStockPage(
  initialState = createHomeDataFixture(),
) {
  const user = userEvent.setup()

  const result = render(
    <HomeDataProvider
      initialState={initialState}
    >
      <InventoryPage />
      <HomeDataObserver />
    </HomeDataProvider>,
  )

  return {
    ...result,
    user,
    initialState,
  }
}

/* =========================================
   STATE HELPERS
   ========================================= */

function getHomeDataState(): HomeDataState {
  const content = screen.getByTestId(
    'home-data-state',
  ).textContent

  if (!content) {
    throw new Error(
      'Shared home state is unavailable.',
    )
  }

  return JSON.parse(content) as HomeDataState
}

function getInventoryProduct(
  productId = MILK_PRODUCT_ID,
) {
  const product = getHomeDataState()
    .homeProducts.find(
      (item) =>
        item.productId === productId,
    )

  if (!product) {
    throw new Error(
      `Inventory product not found: ${productId}`,
    )
  }

  return product
}

function getProductMovements(
  productId = MILK_PRODUCT_ID,
) {
  const product =
    getInventoryProduct(productId)

  return getHomeDataState()
    .stockMovements.filter(
      (movement) =>
        movement.homeProductId === product.id,
    )
}

function getNewMovements(
  initialState: HomeDataState,
) {
  const initialIds = new Set(
    initialState.stockMovements.map(
      (movement) => movement.id,
    ),
  )

  return getHomeDataState()
    .stockMovements.filter(
      (movement) =>
        !initialIds.has(movement.id),
    )
}

/* =========================================
   CUSTOM STOCK FIXTURES
   ========================================= */

function createStockFixture(
  stock: number,
  productId = MILK_PRODUCT_ID,
): HomeDataState {
  const state = createHomeDataFixture()

  const product = state.homeProducts.find(
    (item) =>
      item.productId === productId,
  )

  if (!product) {
    throw new Error(
      `Fixture product not found: ${productId}`,
    )
  }

  const homeProducts =
    state.homeProducts.map(
      (item) =>
        item.id === product.id
          ? {
              ...item,
              stock,
            }
          : item,
    )

  const previousMovements =
    state.stockMovements.filter(
      (movement) =>
        movement.homeProductId !== product.id,
    )

  const stockMovements =
    stock > 0
      ? [
          ...previousMovements,
          {
            id: `fixture-initial-${product.id}`,
            homeProductId: product.id,
            delta: stock,
            stockAfter: stock,
            reason: 'initial' as const,
            userId: null,
            createdAt: product.updatedAt,
          },
        ]
      : previousMovements

  return {
    ...state,
    homeProducts,
    stockMovements,
  }
}

/* =========================================
   INVENTORY CARD HELPERS
   ========================================= */

function getProductCard(
  productName = MILK_PRODUCT_NAME,
) {
  return screen.getByRole('article', {
    name: productName,
  })
}

function getStockControls(
  productName = MILK_PRODUCT_NAME,
) {
  return within(
    getProductCard(productName),
  ).getByRole('group', {
    name: `Ajustar existencias de ${productName}`,
  })
}

function getIncreaseButton(
  productName = MILK_PRODUCT_NAME,
) {
  return within(
    getStockControls(productName),
  ).getByRole('button', {
    name: `Aumentar stock de ${productName}`,
  })
}

function getDecreaseButton(
  productName = MILK_PRODUCT_NAME,
) {
  return within(
    getStockControls(productName),
  ).getByRole('button', {
    name: `Reducir stock de ${productName}`,
  })
}

function getStockProgress(
  productName = MILK_PRODUCT_NAME,
) {
  return within(
    getProductCard(productName),
  ).getByRole('progressbar', {
    name: `Cumplimiento del stock mínimo de ${productName}`,
  })
}

async function increaseStock(
  user: TestUser,
  productName = MILK_PRODUCT_NAME,
) {
  await user.click(
    getIncreaseButton(productName),
  )
}

async function decreaseStock(
  user: TestUser,
  productName = MILK_PRODUCT_NAME,
) {
  await user.click(
    getDecreaseButton(productName),
  )
}

/* =========================================
   BLOCK D.1
   QUICK STOCK CONTROL INITIALIZATION
   4 TESTS
   ========================================= */

describe('InventoryPage quick stock initialization', () => {
  it('should render accessible stock adjustment controls', () => {
    renderStockPage()

    expect(
      getStockControls(),
    ).toBeInTheDocument()

    expect(
      getIncreaseButton(),
    ).toBeInTheDocument()

    expect(
      getDecreaseButton(),
    ).toBeInTheDocument()
  })

  it('should enable increasing available stock', () => {
    renderStockPage()

    expect(
      getIncreaseButton(),
    ).toBeEnabled()
  })

  it('should enable decreasing positive stock', () => {
    renderStockPage()

    expect(
      getInventoryProduct().stock,
    ).toBe(1)

    expect(
      getDecreaseButton(),
    ).toBeEnabled()
  })

  it('should disable decreasing an empty product', () => {
    renderStockPage()

    expect(
      getInventoryProduct(
        RICE_PRODUCT_ID,
      ).stock,
    ).toBe(0)

    expect(
      getDecreaseButton(
        RICE_PRODUCT_NAME,
      ),
    ).toBeDisabled()

    expect(
      getIncreaseButton(
        RICE_PRODUCT_NAME,
      ),
    ).toBeEnabled()
  })
})

/* =========================================
   BLOCK D.1
   QUICK STOCK INCREASE AND DECREASE
   6 TESTS
   ========================================= */

describe('InventoryPage quick stock operations', () => {
  it('should increase stock by one unit', async () => {
    const { user } = renderStockPage()

    await increaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(2)
  })

  it('should decrease stock by one unit', async () => {
    const { user } = renderStockPage()

    await decreaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(0)
  })

  it('should support consecutive stock increases', async () => {
    const { user } = renderStockPage()

    await increaseStock(user)
    await increaseStock(user)
    await increaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(4)
  })

  it('should support consecutive stock decreases', async () => {
    const { user } = renderStockPage(
      createStockFixture(5),
    )

    await decreaseStock(user)
    await decreaseStock(user)
    await decreaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(2)
  })

  it('should support alternating increases and decreases', async () => {
    const { user } = renderStockPage()

    await increaseStock(user)
    await decreaseStock(user)
    await increaseStock(user)
    await decreaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(1)
  })

  it('should increase stock from zero', async () => {
    const { user } = renderStockPage()

    await increaseStock(
      user,
      RICE_PRODUCT_NAME,
    )

    expect(
      getInventoryProduct(
        RICE_PRODUCT_ID,
      ).stock,
    ).toBe(1)

    expect(
      getDecreaseButton(
        RICE_PRODUCT_NAME,
      ),
    ).toBeEnabled()
  })
})

/* =========================================
   BLOCK D.1
   STOCK BOUNDARIES
   4 TESTS
   ========================================= */

describe('InventoryPage quick stock boundaries', () => {
  it('should disable decreasing when stock reaches zero', async () => {
    const { user } = renderStockPage()

    await decreaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(0)

    expect(
      getDecreaseButton(),
    ).toBeDisabled()

    expect(
      getIncreaseButton(),
    ).toBeEnabled()
  })

  it('should preserve state when decreasing empty stock is attempted', async () => {
    const {
      user,
      initialState,
    } = renderStockPage(
      createStockFixture(0),
    )

    await decreaseStock(user)

    expect(
      getHomeDataState(),
    ).toEqual(initialState)
  })

  it('should disable increasing at the maximum stock value', async () => {
    const {
      user,
      initialState,
    } = renderStockPage(
      createStockFixture(
        MAX_INVENTORY_STOCK,
      ),
    )

    expect(
      getIncreaseButton(),
    ).toBeDisabled()

    expect(
      getDecreaseButton(),
    ).toBeEnabled()

    await increaseStock(user)

    expect(
      getHomeDataState(),
    ).toEqual(initialState)
  })

  it('should reach the maximum without exceeding it and allow decreasing afterwards', async () => {
    const { user } = renderStockPage(
      createStockFixture(
        MAX_INVENTORY_STOCK - 1,
      ),
    )

    await increaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(MAX_INVENTORY_STOCK)

    expect(
      getIncreaseButton(),
    ).toBeDisabled()

    await decreaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(MAX_INVENTORY_STOCK - 1)

    expect(
      getIncreaseButton(),
    ).toBeEnabled()
  })
})

/* =========================================
   BLOCK D.1
   STOCK MOVEMENT REGISTRATION
   6 TESTS
   ========================================= */

describe('InventoryPage quick stock movements', () => {
  it('should register one movement for a stock increase', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    const product =
      getInventoryProduct()

    await increaseStock(user)

    const movements =
      getNewMovements(initialState)

    expect(movements).toHaveLength(1)

    expect(movements[0]).toMatchObject({
      homeProductId: product.id,
      delta: 1,
      stockAfter: 2,
      reason: 'manual',
      userId: null,
    })
  })

  it('should register one movement for a stock decrease', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    const product =
      getInventoryProduct()

    await decreaseStock(user)

    const movements =
      getNewMovements(initialState)

    expect(movements).toHaveLength(1)

    expect(movements[0]).toMatchObject({
      homeProductId: product.id,
      delta: -1,
      stockAfter: 0,
      reason: 'manual',
      userId: null,
    })
  })

  it('should preserve the original stock movement history', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    await increaseStock(user)
    await decreaseStock(user)

    const state = getHomeDataState()

    const originalIds = new Set(
      initialState.stockMovements.map(
        (movement) => movement.id,
      ),
    )

    const originalMovements =
      state.stockMovements.filter(
        (movement) =>
          originalIds.has(movement.id),
      )

    expect(originalMovements).toEqual(
      initialState.stockMovements,
    )
  })

  it('should generate a unique identifier for every movement', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    await increaseStock(user)
    await increaseStock(user)
    await decreaseStock(user)

    const movements =
      getNewMovements(initialState)

    expect(movements).toHaveLength(3)

    const allIds =
      getHomeDataState()
        .stockMovements.map(
          (movement) => movement.id,
        )

    expect(
      new Set(allIds).size,
    ).toBe(allIds.length)

    for (const movement of movements) {
      expect(movement.id).not.toBe('')
    }
  })

  it('should register a valid timestamp for a new movement', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    const before = Date.now()

    await increaseStock(user)

    const after = Date.now()

    const movements =
      getNewMovements(initialState)

    expect(movements).toHaveLength(1)

    const movement = movements[0]!

    const timestamp = Date.parse(
      movement.createdAt,
    )

    expect(
      Number.isFinite(timestamp),
    ).toBe(true)

    expect(timestamp)
      .toBeGreaterThanOrEqual(before)

    expect(timestamp)
      .toBeLessThanOrEqual(after)
  })

  it('should register the correct resulting stock for consecutive operations', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    await increaseStock(user)
    await increaseStock(user)
    await decreaseStock(user)

    const movements =
      getNewMovements(initialState)

    expect(movements).toHaveLength(3)

    expect(movements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          delta: 1,
          stockAfter: 2,
          reason: 'manual',
        }),
        expect.objectContaining({
          delta: 1,
          stockAfter: 3,
          reason: 'manual',
        }),
        expect.objectContaining({
          delta: -1,
          stockAfter: 2,
          reason: 'manual',
        }),
      ]),
    )

    expect(
      getInventoryProduct().stock,
    ).toBe(2)
  })
})

/* =========================================
   BLOCK D.1
   STOCK USER INTERFACE SYNCHRONIZATION
   4 TESTS
   ========================================= */

describe('InventoryPage quick stock interface', () => {
  it('should update the accessible stock description after increasing', async () => {
    const { user } = renderStockPage()

    await increaseStock(user)

    expect(
      getStockProgress(),
    ).toHaveAttribute(
      'aria-valuetext',
      'Stock actual: 2 litros. Mínimo: 3 litros.',
    )
  })

  it('should update the accessible stock description after decreasing', async () => {
    const { user } = renderStockPage()

    await decreaseStock(user)

    expect(
      getStockProgress(),
    ).toHaveAttribute(
      'aria-valuetext',
      'Stock actual: 0 litros. Mínimo: 3 litros.',
    )
  })

  it('should update the stock requirement description when reaching the minimum', async () => {
    const { user } = renderStockPage()

    await increaseStock(user)
    await increaseStock(user)

    expect(
      getInventoryProduct().stock,
    ).toBe(3)

    expect(
      within(
        getProductCard(),
      ).getByText(
        'El stock alcanza el mínimo establecido.',
      ),
    ).toBeInTheDocument()

    expect(
      getStockProgress(),
    ).toHaveAttribute(
      'aria-valuetext',
      'Stock actual: 3 litros. Mínimo: 3 litros.',
    )
  })

  it('should announce the updated current stock through a polite live region', async () => {
    const { user } = renderStockPage()

    await increaseStock(user)

    const liveRegion =
      getProductCard().querySelector(
        'dd[aria-live="polite"][aria-atomic="true"]',
      )

    expect(liveRegion)
      .toBeInTheDocument()

    expect(liveRegion)
      .toHaveTextContent('2')

    expect(
      getInventoryProduct().stock,
    ).toBe(2)
  })
})

/* =========================================
   BLOCK D.1
   SHARED STATE INTEGRITY
   4 TESTS
   ========================================= */

describe('InventoryPage quick stock integrity', () => {
  it('should preserve inventory configuration after stock adjustments', async () => {
    const { user } = renderStockPage()

    const original =
      getInventoryProduct()

    await increaseStock(user)

    const updated =
      getInventoryProduct()

    expect(updated).toMatchObject({
      id: original.id,
      homeId: original.homeId,
      productId: original.productId,
      minStock: original.minStock,
      location: original.location,
      createdBy: original.createdBy,
      stock: original.stock + 1,
    })
  })

  it('should preserve all unrelated inventory products', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    await increaseStock(user)
    await increaseStock(user)
    await decreaseStock(user)

    const state = getHomeDataState()

    expect(
      state.homeProducts,
    ).toHaveLength(
      initialState.homeProducts.length,
    )

    expect(
      state.homeProducts.filter(
        (item) =>
          item.productId !== MILK_PRODUCT_ID,
      ),
    ).toEqual(
      initialState.homeProducts.filter(
        (item) =>
          item.productId !== MILK_PRODUCT_ID,
      ),
    )
  })

  it('should maintain independent stock and movement histories for different products', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    const milkMovementsBefore =
      getProductMovements().length

    const eggsMovementsBefore =
      getProductMovements(
        EGGS_PRODUCT_ID,
      ).length

    await increaseStock(user)

    await decreaseStock(
      user,
      EGGS_PRODUCT_NAME,
    )

    expect(
      getInventoryProduct().stock,
    ).toBe(2)

    expect(
      getInventoryProduct(
        EGGS_PRODUCT_ID,
      ).stock,
    ).toBe(1)

    expect(
      getProductMovements(),
    ).toHaveLength(
      milkMovementsBefore + 1,
    )

    expect(
      getProductMovements(
        EGGS_PRODUCT_ID,
      ),
    ).toHaveLength(
      eggsMovementsBefore + 1,
    )

    const milk =
      getInventoryProduct()

    const eggs =
      getInventoryProduct(
        EGGS_PRODUCT_ID,
      )

    expect(
      getNewMovements(initialState),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          homeProductId: milk.id,
          delta: 1,
          stockAfter: 2,
        }),
        expect.objectContaining({
          homeProductId: eggs.id,
          delta: -1,
          stockAfter: 1,
        }),
      ]),
    )

    expect(
      getNewMovements(initialState),
    ).toHaveLength(2)
  })

  it('should preserve catalog, shopping data and home identity', async () => {
    const {
      user,
      initialState,
    } = renderStockPage()

    await increaseStock(user)
    await decreaseStock(user)

    const state = getHomeDataState()

    expect(state.catalog).toEqual(
      initialState.catalog,
    )

    expect(state.categories).toEqual(
      initialState.categories,
    )

    expect(state.shoppingItems).toEqual(
      initialState.shoppingItems,
    )

    expect(state.purchaseApplications).toEqual(
      initialState.purchaseApplications,
    )

    expect(state.homeId).toBe(
      initialState.homeId,
    )

    expect(state.demoVersion).toBe(
      initialState.demoVersion,
    )
  })
})
