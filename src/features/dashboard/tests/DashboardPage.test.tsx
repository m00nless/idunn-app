// @vitest-environment jsdom

import {
  act,
  render,
  screen,
  within,
} from '@testing-library/react'

import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  MemoryRouter,
  Route,
  Routes,
} from 'react-router'

import {
  HomeDataProvider,
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  HomeDataAction,
  HomeDataContextValue,
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import {
  ThemeProvider,
} from '../../../app/providers/ThemeProvider'

import {
  createHomeDataFixture,
  createTestMetadata,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  DashboardPage,
} from '../pages/DashboardPage'

/* ========================================
   TEST CONSTANTS
   ======================================== */

const HOME_PATH = '/homes/demo'

const MILK_NAME = 'Leche entera'

const MILK_INVENTORY_ID = 'inventory-1'

const MILK_SHOPPING_ID = 'demo-1'

const COFFEE_PRODUCT_ID = 'product-8'

const COFFEE_INVENTORY_ID =
  'test-dashboard-coffee'

const COFFEE_MOVEMENT_ID =
  'test-dashboard-coffee-movement'

/* ========================================
   RENDER DASHBOARD PAGE
   ======================================== */

function renderDashboardPage(
  initialState = createHomeDataFixture(),
) {
  let context:
    | HomeDataContextValue
    | undefined

  function HomeDataObserver() {
    context = useHomeData()

    return null
  }

  const rendered = render(
    <ThemeProvider>
      <MemoryRouter
        initialEntries={[HOME_PATH]}
      >
        <HomeDataProvider
          initialState={initialState}
        >
          <HomeDataObserver />

          <Routes>
            <Route
              path="/homes/:homeId"
              element={<DashboardPage />}
            />
          </Routes>
        </HomeDataProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )

  function getContext(): HomeDataContextValue {
    if (!context) {
      throw new Error(
        'HomeDataContext is not available',
      )
    }

    return context
  }

  function getState(): HomeDataState {
    return getContext().state
  }

  function executeAction(
    action: HomeDataAction,
  ) {
    act(() => {
      const result =
        getContext().executeAction(action)

      expect(result.status).toBe('success')
    })
  }

  function resetDemo() {
    act(() => {
      const result =
        getContext().resetDemo()

      expect(result.status).toBe('success')
    })
  }

  return {
    ...rendered,
    getState,
    executeAction,
    resetDemo,
  }
}

/* ========================================
   DASHBOARD QUERIES
   ======================================== */

function getStatisticsRegion() {
  return screen.getByRole('region', {
    name: 'Resumen del hogar',
  })
}

function getLowStockRegion() {
  return screen.getByRole('region', {
    name: 'Productos que necesitan reposición',
  })
}

/* ========================================
   STATISTIC ASSERTIONS
   ======================================== */

function expectStatistic(
  title: string,
  value: number,
) {
  const region = getStatisticsRegion()

  const label = within(region).getByText(
    title,
    {
      exact: true,
    },
  )

  let container = label.parentElement

  while (
    container &&
    container !== region
  ) {
    const labels = within(container)
      .queryAllByText(title, {
        exact: true,
      })

    const values = within(container)
      .queryAllByText(String(value), {
        exact: true,
      })

    if (
      labels.length === 1 &&
      values.length === 1
    ) {
      expect(values[0]).toBeVisible()

      return
    }

    container = container.parentElement
  }

  throw new Error(
    `Expected statistic "${title}" with value ${value}`,
  )
}

/* ========================================
   SHOPPING PROGRESS ASSERTIONS
   ======================================== */

function expectShoppingProgress(
  completed: number,
  total: number,
) {
  const progressBars =
    screen.getAllByRole('progressbar')

  const lowStockRegion =
    getLowStockRegion()

  const shoppingProgressBars =
    progressBars.filter(
      (element) =>
        !lowStockRegion.contains(element),
    )

  expect(
    shoppingProgressBars,
  ).toHaveLength(1)

  const progressBar =
    shoppingProgressBars[0]

  const currentValue = Number(
    progressBar.getAttribute(
      'aria-valuenow',
    ),
  )

  const maximumValue = Number(
    progressBar.getAttribute(
      'aria-valuemax',
    ),
  )

  expect(maximumValue).toBeGreaterThan(0)

  const actualPercentage =
    (currentValue / maximumValue) * 100

  const expectedPercentage =
    total > 0
      ? (completed / total) * 100
      : 0

  expect(
    Math.abs(
      actualPercentage -
      expectedPercentage,
    ),
  ).toBeLessThanOrEqual(1)
}

/* ========================================
   LOW STOCK ASSERTIONS
   ======================================== */

function getLowStockProductNames(): string[] {
  return within(
    getLowStockRegion(),
  )
    .queryAllByRole('listitem')
    .map((item) => {
      const heading = within(item)
        .getByRole('heading', {
          level: 3,
        })

      return heading.textContent ?? ''
    })
}

function getProductStockProgress(
  productName: string,
) {
  return within(
    getLowStockRegion(),
  ).getByRole('progressbar', {
    name:
      `Stock de ${productName} respecto al mínimo`,
  })
}

/* ========================================
   DASHBOARD PAGE TESTS
   ======================================== */

describe('DashboardPage', () => {

  /* ========================================
     DP01 - INITIAL DASHBOARD
     ======================================== */

  it('DP01 - should render the initial shared dashboard indicators', () => {
    renderDashboardPage()

    expect(
      screen.getByRole('heading', {
        name: 'Tu hogar, tu equilibrio.',
      }),
    ).toBeVisible()

    expectStatistic('En despensa', 7)

    expectStatistic('Stock bajo', 5)

    expectStatistic('Comprados', 2)

    expectStatistic('Miembros', 2)

    expect(
      within(
        getStatisticsRegion(),
      ).getByText(
        'Datos de demostración',
      ),
    ).toBeVisible()

    expectShoppingProgress(2, 6)

    expect(
      getLowStockProductNames(),
    ).toHaveLength(5)

    expect(
      getLowStockProductNames(),
    ).toEqual(
      expect.arrayContaining([
        'Leche entera',
        'Huevos',
        'Arroz',
        'Tomates',
        'Yogur natural',
      ]),
    )

    const milkProgress =
      getProductStockProgress(
        MILK_NAME,
      )

    expect(milkProgress).toHaveAttribute(
      'aria-valuenow',
      '1',
    )

    expect(milkProgress).toHaveAttribute(
      'aria-valuemax',
      '3',
    )

    expect(
      screen.getByRole('link', {
        name: 'Ver despensa',
      }),
    ).toHaveAttribute(
      'href',
      `${HOME_PATH}/inventory`,
    )
  })

  /* ========================================
     DP02 - STOCK SYNCHRONIZATION
     ======================================== */

  it('DP02 - should update visible stock alerts after inventory movements', () => {
    const {
      executeAction,
    } = renderDashboardPage()

    expectStatistic('Stock bajo', 5)

    executeAction({
      type: 'inventory/adjust-stock',

      payload: {
        adjustment: {
          homeProductId: MILK_INVENTORY_ID,
          delta: 2,
          reason: 'manual',
        },

        movementId:
          'test-dashboard-milk-increase',

        metadata: createTestMetadata(),
      },
    })

    expectStatistic('Stock bajo', 4)

    expect(
      getLowStockProductNames(),
    ).not.toContain(MILK_NAME)

    expectStatistic('En despensa', 7)

    executeAction({
      type: 'inventory/adjust-stock',

      payload: {
        adjustment: {
          homeProductId: MILK_INVENTORY_ID,
          delta: -1,
          reason: 'consumption',
        },

        movementId:
          'test-dashboard-milk-consumption',

        metadata: createTestMetadata(),
      },
    })

    expectStatistic('Stock bajo', 5)

    expect(
      getLowStockProductNames(),
    ).toContain(MILK_NAME)

    expect(
      getProductStockProgress(MILK_NAME),
    ).toHaveAttribute(
      'aria-valuenow',
      '2',
    )

    expect(
      getProductStockProgress(MILK_NAME),
    ).toHaveAttribute(
      'aria-valuetext',
      '2 de 3 litros',
    )
  })

  /* ========================================
     DP03 - INVENTORY COUNT
     ======================================== */

  it('DP03 - should update the inventory statistic when a product is added', () => {
    const {
      executeAction,
    } = renderDashboardPage()

    expectStatistic('En despensa', 7)

    executeAction({
      type: 'inventory/add',

      payload: {
        values: {
          productId: COFFEE_PRODUCT_ID,
          stock: 2,
          minStock: 1,
          location: 'pantry',
        },

        homeProductId:
          COFFEE_INVENTORY_ID,

        movementId:
          COFFEE_MOVEMENT_ID,

        metadata: createTestMetadata(),
      },
    })

    expectStatistic('En despensa', 8)

    expectStatistic('Stock bajo', 5)

    expect(
      getLowStockProductNames(),
    ).not.toContain('Café molido')

    expectShoppingProgress(2, 6)
  })

  /* ========================================
     DP04 - SHOPPING SYNCHRONIZATION
     ======================================== */

  it('DP04 - should update shopping progress without modifying inventory', () => {
    const {
      getState,
      executeAction,
    } = renderDashboardPage()

    const initialInventory =
      structuredClone(
        getState().homeProducts,
      )

    expectStatistic('Comprados', 2)

    expectShoppingProgress(2, 6)

    executeAction({
      type: 'shopping/toggle',

      payload: {
        itemId: MILK_SHOPPING_ID,
        purchased: true,
      },
    })

    expectStatistic('Comprados', 3)

    expectShoppingProgress(3, 6)

    expectStatistic('En despensa', 7)

    expectStatistic('Stock bajo', 5)

    expect(
      getState().homeProducts,
    ).toEqual(initialInventory)

    executeAction({
      type: 'shopping/add',

      payload: {
        itemId:
          'test-dashboard-napkins',

        item: {
          name: 'Servilletas',
          quantity: 2,
          unit: 'paquetes',
          category: 'Otros',
          icon: 'package',
        },
      },
    })

    expectStatistic('Comprados', 3)

    expectShoppingProgress(3, 7)

    expect(
      getState().homeProducts,
    ).toEqual(initialInventory)
  })

  /* ========================================
     DP05 - LOW STOCK SORTING AND LIMIT
     ======================================== */

  it('DP05 - should prioritize low stock products and limit visible alerts', () => {
    const {
      executeAction,
    } = renderDashboardPage()

    const initialNames =
      getLowStockProductNames()

    expect(initialNames).toHaveLength(5)

    expect(
      initialNames.slice(0, 2),
    ).toEqual(
      expect.arrayContaining([
        'Arroz',
        'Yogur natural',
      ]),
    )

    expect(initialNames[4]).toBe(
      'Tomates',
    )

    executeAction({
      type: 'inventory/add',

      payload: {
        values: {
          productId: COFFEE_PRODUCT_ID,
          stock: 0,
          minStock: 2,
          location: 'pantry',
        },

        homeProductId:
          COFFEE_INVENTORY_ID,

        movementId:
          COFFEE_MOVEMENT_ID,

        metadata: createTestMetadata(),
      },
    })

    expectStatistic('En despensa', 8)

    expectStatistic('Stock bajo', 6)

    const visibleNames =
      getLowStockProductNames()

    expect(visibleNames).toHaveLength(5)

    expect(visibleNames).toContain(
      'Café molido',
    )

    expect(visibleNames).not.toContain(
      'Tomates',
    )

    expect(
      within(
        getLowStockRegion(),
      ).getByText(
        '1 producto más necesita reposición.',
      ),
    ).toBeVisible()

    expect(
      within(
        getLowStockRegion(),
      ).getByRole('link', {
        name: 'Ver todos',
      }),
    ).toHaveAttribute(
      'href',
      `${HOME_PATH}/inventory`,
    )
  })

  /* ========================================
     DP06 - EMPTY DASHBOARD
     ======================================== */

  it('DP06 - should render valid empty indicators without low stock alerts', () => {
    const state = createHomeDataFixture({
      homeProducts: [],
      stockMovements: [],
      shoppingItems: [],
      purchaseApplications: [],
    })

    renderDashboardPage(state)

    expectStatistic('En despensa', 0)

    expectStatistic('Stock bajo', 0)

    expectStatistic('Comprados', 0)

    expectStatistic('Miembros', 2)

    const lowStockRegion =
      getLowStockRegion()

    expect(
      within(lowStockRegion)
        .getByRole('heading', {
          name: 'Todo en equilibrio',
        }),
    ).toBeVisible()

    expect(
      within(lowStockRegion).getByText(
        'No tienes productos por debajo del stock mínimo.',
      ),
    ).toBeVisible()

    expect(
      getLowStockProductNames(),
    ).toHaveLength(0)

    expect(
      within(lowStockRegion)
        .queryAllByRole('progressbar'),
    ).toHaveLength(0)

    expect(
      screen.queryByText(/NaN|Infinity/),
    ).not.toBeInTheDocument()
  })

  /* ========================================
     DP07 - GLOBAL RESET
     ======================================== */

  it('DP07 - should restore all visible dashboard indicators after a global reset', () => {
    const {
      getState,
      executeAction,
      resetDemo,
    } = renderDashboardPage()

    const initialNames =
      getLowStockProductNames()

    const initialDemoVersion =
      getState().demoVersion

    executeAction({
      type: 'inventory/adjust-stock',

      payload: {
        adjustment: {
          homeProductId: MILK_INVENTORY_ID,
          delta: 2,
          reason: 'manual',
        },

        movementId:
          'test-dashboard-reset-movement',

        metadata: createTestMetadata(),
      },
    })

    executeAction({
      type: 'shopping/toggle',

      payload: {
        itemId: MILK_SHOPPING_ID,
        purchased: true,
      },
    })

    executeAction({
      type: 'inventory/add',

      payload: {
        values: {
          productId: COFFEE_PRODUCT_ID,
          stock: 2,
          minStock: 1,
          location: 'pantry',
        },

        homeProductId:
          COFFEE_INVENTORY_ID,

        movementId:
          COFFEE_MOVEMENT_ID,

        metadata: createTestMetadata(),
      },
    })

    expectStatistic('En despensa', 8)

    expectStatistic('Stock bajo', 4)

    expectStatistic('Comprados', 3)

    expectShoppingProgress(3, 6)

    expect(
      getLowStockProductNames(),
    ).not.toContain(MILK_NAME)

    resetDemo()

    expectStatistic('En despensa', 7)

    expectStatistic('Stock bajo', 5)

    expectStatistic('Comprados', 2)

    expectStatistic('Miembros', 2)

    expectShoppingProgress(2, 6)

    expect(
      getLowStockProductNames(),
    ).toEqual(initialNames)

    expect(
      getProductStockProgress(MILK_NAME),
    ).toHaveAttribute(
      'aria-valuenow',
      '1',
    )

    expect(
      getState().demoVersion,
    ).toBe(initialDemoVersion + 1)
  })
})