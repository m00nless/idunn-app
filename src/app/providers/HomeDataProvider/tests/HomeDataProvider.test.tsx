
// @vitest-environment jsdom

import {
  StrictMode,
  useContext,
  useState,
} from 'react'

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
} from '../HomeDataProvider'

import {
  HomeDataContext,
} from '../HomeDataContext'

import {
  createDemoHomeDataState,
} from '../homeData.initialState'

import type {
  HomeDataAction,
  HomeDataState,
  HomeMutationResult,
} from '../homeData.types'

import {
  createHomeDataFixture,
  createTestMetadata,
  TEST_INVENTORY_IDS,
  TEST_PRODUCT_IDS,
  TEST_SHOPPING_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - HOME DATA PROVIDER TESTS
   ======================================== */

/* ========================================
   TEST CONTEXT ACCESS
   ======================================== */

function useTestHomeData() {
  const context = useContext(HomeDataContext)

  if (context === null) {
    throw new Error(
      'Test consumer requires HomeDataProvider',
    )
  }

  return context
}

/* ========================================
   TEST HELPERS
   ======================================== */

function getMilkStock(
  state: HomeDataState,
): number {
  const milk = state.homeProducts.find(
    (item) => item.id === TEST_INVENTORY_IDS.milk,
  )

  return milk?.stock ?? 0
}

function getRiceStock(
  state: HomeDataState,
): number {
  const rice = state.homeProducts.find(
    (item) => item.id === TEST_INVENTORY_IDS.rice,
  )

  return rice?.stock ?? 0
}

function createStockAction(
  delta: number,
): HomeDataAction {
  return {
    type: 'inventory/adjust-stock',

    payload: {
      adjustment: {
        homeProductId: TEST_INVENTORY_IDS.milk,

        delta,

        reason: 'manual',
      },

      movementId: crypto.randomUUID(),

      metadata: createTestMetadata(),
    },
  }
}

function createDuplicateAction(
  mergeId?: string,
): HomeDataAction {
  return {
    type: 'shopping/add',

    payload: {
      itemId: crypto.randomUUID(),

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

function formatMutationResult(
  result: HomeMutationResult,
): string {
  if (result.status === 'error') {
    return result.code
  }

  return result.status
}

/* ========================================
   DASHBOARD TEST CONSUMER
   ======================================== */

function DashboardConsumer() {
  const { state } = useTestHomeData()

  const lowStock = state.homeProducts.filter(
    (item) => item.stock < item.minStock,
  ).length

  const pending = state.shoppingItems.filter(
    (item) => !item.purchased,
  ).length

  const purchased = state.shoppingItems.filter(
    (item) => item.purchased,
  ).length

  return (
    <section aria-label="Dashboard de prueba">
      <p>Hogar: {state.homeId}</p>

      <p>Catálogo: {state.catalog.length}</p>

      <p>Categorías: {state.categories.length}</p>

      <p>Inventario: {state.homeProducts.length}</p>

      <p>Bajo mínimos: {lowStock}</p>

      <p>Pendientes: {pending}</p>

      <p>Comprados: {purchased}</p>

      <p>Versión: {state.demoVersion}</p>
    </section>
  )
}

/* ========================================
   INVENTORY TEST CONSUMER
   ======================================== */

function InventoryConsumer() {
  const {
    state,
    executeAction,
  } = useTestHomeData()

  const [result, setResult] = useState('idle')

  function adjustStock(delta: number) {
    const mutation = executeAction(
      createStockAction(delta),
    )

    setResult(
      formatMutationResult(mutation),
    )
  }

  function executeConsecutiveActions() {
    const first = executeAction(
      createStockAction(2),
    )

    const second = executeAction(
      createStockAction(3),
    )

    setResult(
      `${first.status}/${second.status}`,
    )
  }

  return (
    <section aria-label="Despensa de prueba">
      <p>Leche: {getMilkStock(state)}</p>

      <p>Arroz: {getRiceStock(state)}</p>

      <p>
        Movimientos: {state.stockMovements.length}
      </p>

      <p role="status">{result}</p>

      <button
        type="button"
        onClick={() => adjustStock(2)}
      >
        Añadir dos litros
      </button>

      <button
        type="button"
        onClick={() => adjustStock(-1)}
      >
        Consumir un litro
      </button>

      <button
        type="button"
        onClick={() => adjustStock(-100)}
      >
        Ajuste inválido
      </button>

      <button
        type="button"
        onClick={executeConsecutiveActions}
      >
        Ejecutar dos ajustes
      </button>
    </section>
  )
}

/* ========================================
   SHOPPING TEST CONSUMER
   ======================================== */

function ShoppingConsumer() {
  const {
    state,
    executeAction,
  } = useTestHomeData()

  const [result, setResult] = useState('idle')

  const milk = state.shoppingItems.find(
    (item) => item.id === TEST_SHOPPING_IDS.milk,
  )

  function runAction(action: HomeDataAction) {
    const mutation = executeAction(action)

    setResult(
      formatMutationResult(mutation),
    )
  }

  function toggleMilk() {
    runAction({
      type: 'shopping/toggle',

      payload: {
        itemId: TEST_SHOPPING_IDS.milk,

        purchased: !(milk?.purchased ?? false),
      },
    })
  }

  function applyRicePurchase() {
    runAction({
      type: 'purchase/apply',

      payload: {
        shoppingItemId: TEST_SHOPPING_IDS.rice,

        applicationId: crypto.randomUUID(),

        movementId: crypto.randomUUID(),

        metadata: createTestMetadata(),
      },
    })
  }

  return (
    <section aria-label="Compra de prueba">
      <p>Artículos: {state.shoppingItems.length}</p>

      <p>Cantidad de leche: {milk?.quantity ?? 0}</p>

      <p>
        Estado de leche:{' '}
        {milk?.purchased ? 'Comprada' : 'Pendiente'}
      </p>

      <p>
        Incorporaciones: {state.purchaseApplications.length}
      </p>

      <p role="status">{result}</p>

      <button
        type="button"
        onClick={toggleMilk}
      >
        Cambiar estado de leche
      </button>

      <button
        type="button"
        onClick={() =>
          runAction(createDuplicateAction())
        }
      >
        Añadir duplicado
      </button>

      <button
        type="button"
        onClick={() =>
          runAction(
            createDuplicateAction(
              TEST_SHOPPING_IDS.milk,
            ),
          )
        }
      >
        Confirmar duplicado
      </button>

      <button
        type="button"
        onClick={applyRicePurchase}
      >
        Incorporar arroz
      </button>
    </section>
  )
}

/* ========================================
   RESET TEST CONSUMER
   ======================================== */

function ResetConsumer() {
  const { resetDemo } = useTestHomeData()

  return (
    <button
      type="button"
      onClick={() => resetDemo()}
    >
      Reiniciar hogar
    </button>
  )
}

/* ========================================
   COMBINED TEST CONSUMERS
   ======================================== */

function TestConsumers() {
  return (
    <>
      <DashboardConsumer />

      <InventoryConsumer />

      <ShoppingConsumer />

      <ResetConsumer />
    </>
  )
}

/* ========================================
   QUERY HELPERS
   ======================================== */

function getDashboard() {
  return within(
    screen.getByRole('region', {
      name: 'Dashboard de prueba',
    }),
  )
}

function getInventory() {
  return within(
    screen.getByRole('region', {
      name: 'Despensa de prueba',
    }),
  )
}

function getShopping() {
  return within(
    screen.getByRole('region', {
      name: 'Compra de prueba',
    }),
  )
}

/* ========================================
   INITIALIZATION
   ======================================== */

describe('HomeDataProvider initialization', () => {
  it('should provide the default demo state', () => {
    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    const dashboard = getDashboard()

    expect(
      dashboard.getByText('Hogar: demo'),
    ).toBeInTheDocument()

    expect(
      dashboard.getByText('Catálogo: 12'),
    ).toBeInTheDocument()

    expect(
      dashboard.getByText('Categorías: 7'),
    ).toBeInTheDocument()

    expect(
      dashboard.getByText('Inventario: 7'),
    ).toBeInTheDocument()
  })

  it('should provide the initial inventory state', () => {
    render(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    const inventory = getInventory()

    expect(
      inventory.getByText('Leche: 1'),
    ).toBeInTheDocument()

    expect(
      inventory.getByText('Arroz: 0'),
    ).toBeInTheDocument()

    expect(
      inventory.getByText('Movimientos: 5'),
    ).toBeInTheDocument()
  })

  it('should provide the initial shopping state', () => {
    render(
      <HomeDataProvider>
        <ShoppingConsumer />
      </HomeDataProvider>,
    )

    const shopping = getShopping()

    expect(
      shopping.getByText('Artículos: 6'),
    ).toBeInTheDocument()

    expect(
      shopping.getByText('Cantidad de leche: 3'),
    ).toBeInTheDocument()

    expect(
      shopping.getByText('Estado de leche: Pendiente'),
    ).toBeInTheDocument()

    expect(
      shopping.getByText('Incorporaciones: 0'),
    ).toBeInTheDocument()
  })

  it('should accept a custom initial state', () => {
    const initialState = createHomeDataFixture({
      shoppingItems: [],

      demoVersion: 4,
    })

    render(
      <HomeDataProvider initialState={initialState}>
        <TestConsumers />
      </HomeDataProvider>,
    )

    expect(
      getShopping().getByText('Artículos: 0'),
    ).toBeInTheDocument()

    expect(
      getDashboard().getByText('Versión: 4'),
    ).toBeInTheDocument()
  })
})

/* ========================================
   REACTIVITY AND SYNCHRONIZATION
   ======================================== */

describe('HomeDataProvider synchronization', () => {
  it('should update inventory after a stock adjustment', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    expect(
      getInventory().getByText('Leche: 3'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 6'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByRole('status'),
    ).toHaveTextContent('success')
  })

  it('should synchronize dashboard low stock indicators', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    expect(
      getDashboard().getByText('Bajo mínimos: 5'),
    ).toBeInTheDocument()

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    expect(
      getDashboard().getByText('Bajo mínimos: 4'),
    ).toBeInTheDocument()
  })

  it('should synchronize shopping counters with dashboard', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Cambiar estado de leche',
      }),
    )

    expect(
      getShopping().getByText(
        'Estado de leche: Comprada',
      ),
    ).toBeInTheDocument()

    expect(
      getDashboard().getByText('Pendientes: 3'),
    ).toBeInTheDocument()

    expect(
      getDashboard().getByText('Comprados: 3'),
    ).toBeInTheDocument()
  })

  it('should not increase stock when marking a purchase', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Cambiar estado de leche',
      }),
    )

    expect(
      getInventory().getByText('Leche: 1'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 5'),
    ).toBeInTheDocument()
  })

  it('should execute consecutive actions using current state', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Ejecutar dos ajustes',
      }),
    )

    expect(
      getInventory().getByText('Leche: 6'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 7'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByRole('status'),
    ).toHaveTextContent('success/success')
  })
})

/* ========================================
   VALIDATION AND DUPLICATES
   ======================================== */

describe('HomeDataProvider validation', () => {
  it('should expose mutation errors without changing inventory', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Ajuste inválido',
      }),
    )

    expect(
      getInventory().getByRole('status'),
    ).toHaveTextContent('INVALID_STOCK')

    expect(
      getInventory().getByText('Leche: 1'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 5'),
    ).toBeInTheDocument()
  })

  it('should preserve shopping quantities before duplicate confirmation', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <ShoppingConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Añadir duplicado',
      }),
    )

    expect(
      getShopping().getByRole('status'),
    ).toHaveTextContent('duplicate')

    expect(
      getShopping().getByText('Cantidad de leche: 3'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText('Artículos: 6'),
    ).toBeInTheDocument()
  })

  it('should merge a confirmed shopping duplicate', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <ShoppingConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Añadir duplicado',
      }),
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Confirmar duplicado',
      }),
    )

    expect(
      getShopping().getByRole('status'),
    ).toHaveTextContent('success')

    expect(
      getShopping().getByText('Cantidad de leche: 5'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText('Artículos: 6'),
    ).toBeInTheDocument()
  })
})

/* ========================================
   PURCHASE APPLICATION
   ======================================== */

describe('HomeDataProvider purchase application', () => {
  it('should synchronize inventory and dashboard after applying a purchase', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Incorporar arroz',
      }),
    )

    expect(
      getInventory().getByText('Arroz: 2'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 6'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText('Incorporaciones: 1'),
    ).toBeInTheDocument()

    expect(
      getDashboard().getByText('Bajo mínimos: 4'),
    ).toBeInTheDocument()
  })

  it('should prevent duplicate purchase application', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    const applyButton = getShopping().getByRole(
      'button',
      {
        name: 'Incorporar arroz',
      },
    )

    await user.click(applyButton)

    await user.click(applyButton)

    expect(
      getShopping().getByRole('status'),
    ).toHaveTextContent('PURCHASE_ALREADY_APPLIED')

    expect(
      getInventory().getByText('Arroz: 2'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 6'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText('Incorporaciones: 1'),
    ).toBeInTheDocument()
  })
})

/* ========================================
   PROVIDER ISOLATION
   ======================================== */

describe('HomeDataProvider isolation', () => {
  it('should isolate independent provider instances', async () => {
    const user = userEvent.setup()

    render(
      <>
        <section aria-label="Hogar A">
          <HomeDataProvider>
            <InventoryConsumer />
          </HomeDataProvider>
        </section>

        <section aria-label="Hogar B">
          <HomeDataProvider>
            <InventoryConsumer />
          </HomeDataProvider>
        </section>
      </>,
    )

    const first = within(
      screen.getByRole('region', {
        name: 'Hogar A',
      }),
    )

    const second = within(
      screen.getByRole('region', {
        name: 'Hogar B',
      }),
    )

    await user.click(
      first.getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    expect(
      first.getByText('Leche: 3'),
    ).toBeInTheDocument()

    expect(
      second.getByText('Leche: 1'),
    ).toBeInTheDocument()
  })

  it('should isolate demo resets between providers', async () => {
    const user = userEvent.setup()

    render(
      <>
        <section aria-label="Hogar A">
          <HomeDataProvider>
            <InventoryConsumer />

            <ResetConsumer />
          </HomeDataProvider>
        </section>

        <section aria-label="Hogar B">
          <HomeDataProvider>
            <InventoryConsumer />

            <ResetConsumer />
          </HomeDataProvider>
        </section>
      </>,
    )

    const first = within(
      screen.getByRole('region', {
        name: 'Hogar A',
      }),
    )

    const second = within(
      screen.getByRole('region', {
        name: 'Hogar B',
      }),
    )

    await user.click(
      first.getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    await user.click(
      second.getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    await user.click(
      first.getByRole('button', {
        name: 'Reiniciar hogar',
      }),
    )

    expect(
      first.getByText('Leche: 1'),
    ).toBeInTheDocument()

    expect(
      second.getByText('Leche: 3'),
    ).toBeInTheDocument()
  })
})

/* ========================================
   PROVIDER LIFECYCLE
   ======================================== */

describe('HomeDataProvider lifecycle', () => {
  it('should preserve state across parent rerenders', async () => {
    const user = userEvent.setup()

    const { rerender } = render(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    rerender(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    expect(
      getInventory().getByText('Leche: 3'),
    ).toBeInTheDocument()
  })

  it('should not replace state when initialState changes', async () => {
    const user = userEvent.setup()

    const { rerender } = render(
      <HomeDataProvider
        initialState={createDemoHomeDataState()}
      >
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    rerender(
      <HomeDataProvider
        initialState={createDemoHomeDataState()}
      >
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    expect(
      getInventory().getByText('Leche: 3'),
    ).toBeInTheDocument()
  })

  it('should create a new store when the provider key changes', async () => {
    const user = userEvent.setup()

    const { rerender } = render(
      <HomeDataProvider key="first-instance">
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    rerender(
      <HomeDataProvider key="second-instance">
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    expect(
      getInventory().getByText('Leche: 1'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 5'),
    ).toBeInTheDocument()
  })

  it('should preserve state when a consumer is replaced', async () => {
    const user = userEvent.setup()

    const { rerender } = render(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    rerender(
      <HomeDataProvider>
        <DashboardConsumer />
      </HomeDataProvider>,
    )

    expect(
      getDashboard().getByText('Bajo mínimos: 4'),
    ).toBeInTheDocument()

    rerender(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    expect(
      getInventory().getByText('Leche: 3'),
    ).toBeInTheDocument()
  })

  it('should initialize fresh state after provider unmounting', async () => {
    const user = userEvent.setup()

    const first = render(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    first.unmount()

    render(
      <HomeDataProvider>
        <InventoryConsumer />
      </HomeDataProvider>,
    )

    expect(
      getInventory().getByText('Leche: 1'),
    ).toBeInTheDocument()
  })
})

/* ========================================
   STRICT MODE
   ======================================== */

describe('HomeDataProvider StrictMode', () => {
  it('should initialize correctly in StrictMode', () => {
    render(
      <StrictMode>
        <HomeDataProvider>
          <TestConsumers />
        </HomeDataProvider>
      </StrictMode>,
    )

    expect(
      getInventory().getByText('Leche: 1'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 5'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText('Artículos: 6'),
    ).toBeInTheDocument()
  })

  it('should not duplicate stock mutations in StrictMode', async () => {
    const user = userEvent.setup()

    render(
      <StrictMode>
        <HomeDataProvider>
          <InventoryConsumer />
        </HomeDataProvider>
      </StrictMode>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    expect(
      getInventory().getByText('Leche: 3'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 6'),
    ).toBeInTheDocument()
  })

  it('should not duplicate purchase applications in StrictMode', async () => {
    const user = userEvent.setup()

    render(
      <StrictMode>
        <HomeDataProvider>
          <TestConsumers />
        </HomeDataProvider>
      </StrictMode>,
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Incorporar arroz',
      }),
    )

    expect(
      getInventory().getByText('Arroz: 2'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 6'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText('Incorporaciones: 1'),
    ).toBeInTheDocument()
  })
})

/* ========================================
   SHARED DEMO RESET
   ======================================== */

describe('HomeDataProvider demo reset', () => {
  it('should restore all consumers after resetting', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Cambiar estado de leche',
      }),
    )

    await user.click(
      getShopping().getByRole('button', {
        name: 'Incorporar arroz',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Reiniciar hogar',
      }),
    )

    expect(
      getInventory().getByText('Leche: 1'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Arroz: 0'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 5'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText('Incorporaciones: 0'),
    ).toBeInTheDocument()

    expect(
      getShopping().getByText(
        'Estado de leche: Pendiente',
      ),
    ).toBeInTheDocument()

    expect(
      getDashboard().getByText('Bajo mínimos: 5'),
    ).toBeInTheDocument()

    expect(
      getDashboard().getByText('Pendientes: 4'),
    ).toBeInTheDocument()

    expect(
      getDashboard().getByText('Versión: 1'),
    ).toBeInTheDocument()
  })

  it('should increment demo version after consecutive resets', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <DashboardConsumer />

        <ResetConsumer />
      </HomeDataProvider>,
    )

    const resetButton = screen.getByRole(
      'button',
      {
        name: 'Reiniciar hogar',
      },
    )

    await user.click(resetButton)

    await user.click(resetButton)

    expect(
      getDashboard().getByText('Versión: 2'),
    ).toBeInTheDocument()
  })

  it('should continue accepting mutations after reset', async () => {
    const user = userEvent.setup()

    render(
      <HomeDataProvider>
        <TestConsumers />
      </HomeDataProvider>,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Reiniciar hogar',
      }),
    )

    await user.click(
      getInventory().getByRole('button', {
        name: 'Añadir dos litros',
      }),
    )

    expect(
      getInventory().getByText('Leche: 3'),
    ).toBeInTheDocument()

    expect(
      getInventory().getByText('Movimientos: 6'),
    ).toBeInTheDocument()
  })
})
