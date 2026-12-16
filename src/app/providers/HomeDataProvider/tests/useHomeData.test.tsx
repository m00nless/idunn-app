
// @vitest-environment jsdom

import type {
  ReactNode,
} from 'react'

import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  act,
  renderHook,
} from '@testing-library/react'

import {
  HomeDataProvider,
  useHomeData,
} from '../index'

import type {
  HomeDataAction,
  HomeDataState,
} from '../index'

import {
  createHomeDataFixture,
  createTestMetadata,
  requireMutationSuccess,
  requireMutationError,
  TEST_INVENTORY_IDS,
  TEST_SHOPPING_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - USE HOME DATA TESTS
   ======================================== */

/* ========================================
   TEST WRAPPERS
   ======================================== */

interface TestWrapperProps {
  children: ReactNode
}

function TestWrapper({
  children,
}: TestWrapperProps) {
  return (
    <HomeDataProvider>
      {children}
    </HomeDataProvider>
  )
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

  if (!milk) {
    throw new Error(
      'Milk inventory item not found',
    )
  }

  return milk.stock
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

/* ========================================
   CONTEXT ACCESS
   ======================================== */

describe('useHomeData context access', () => {
  it('should expose the shared home state', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    expect(result.current.state).toEqual(
      createHomeDataFixture(),
    )
  })

  it('should expose the executeAction function', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    expect(
      result.current.executeAction,
    ).toBeTypeOf('function')
  })

  it('should expose the resetDemo function', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    expect(
      result.current.resetDemo,
    ).toBeTypeOf('function')
  })

  it('should reject usage outside HomeDataProvider', () => {
    expect(() => {
      renderHook(() => useHomeData())
    }).toThrow(
      'useHomeData must be used within a HomeDataProvider',
    )
  })

  it('should expose a custom initial state', () => {
    const initialState = createHomeDataFixture({
      shoppingItems: [],

      demoVersion: 5,
    })

    function CustomWrapper({
      children,
    }: TestWrapperProps) {
      return (
        <HomeDataProvider
          initialState={initialState}
        >
          {children}
        </HomeDataProvider>
      )
    }

    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: CustomWrapper,
      },
    )

    expect(
      result.current.state.shoppingItems,
    ).toHaveLength(0)

    expect(
      result.current.state.demoVersion,
    ).toBe(5)
  })
})

/* ========================================
   STATE REACTIVITY
   ======================================== */

describe('useHomeData state reactivity', () => {
  it('should expose updated state after a mutation', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    expect(
      getMilkStock(result.current.state),
    ).toBe(1)

    act(() => {
      requireMutationSuccess(
        result.current.executeAction(
          createStockAction(2),
        ),
      )
    })

    expect(
      getMilkStock(result.current.state),
    ).toBe(3)

    expect(
      result.current.state.stockMovements,
    ).toHaveLength(6)
  })

  it('should preserve previous state snapshots', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const previousState = result.current.state

    act(() => {
      requireMutationSuccess(
        result.current.executeAction(
          createStockAction(2),
        ),
      )
    })

    expect(
      result.current.state,
    ).not.toBe(previousState)

    expect(
      getMilkStock(previousState),
    ).toBe(1)

    expect(
      getMilkStock(result.current.state),
    ).toBe(3)
  })

  it('should execute consecutive actions against current state', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const executeAction =
      result.current.executeAction

    act(() => {
      requireMutationSuccess(
        executeAction(
          createStockAction(2),
        ),
      )

      requireMutationSuccess(
        executeAction(
          createStockAction(3),
        ),
      )
    })

    expect(
      getMilkStock(result.current.state),
    ).toBe(6)

    expect(
      result.current.state.stockMovements,
    ).toHaveLength(7)
  })

  it('should preserve state after a rejected mutation', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const previousState = result.current.state

    act(() => {
      requireMutationError(
        result.current.executeAction(
          createStockAction(-100),
        ),

        'INVALID_STOCK',
      )
    })

    expect(
      result.current.state,
    ).toBe(previousState)
  })

  it('should preserve state after a successful no-op', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const previousState = result.current.state

    act(() => {
      requireMutationSuccess(
        result.current.executeAction({
          type: 'shopping/toggle',

          payload: {
            itemId: TEST_SHOPPING_IDS.milk,

            purchased: false,
          },
        }),
      )
    })

    expect(
      result.current.state,
    ).toBe(previousState)
  })
})

/* ========================================
   FUNCTION STABILITY
   ======================================== */

describe('useHomeData function stability', () => {
  it('should preserve executeAction after state updates', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const executeAction =
      result.current.executeAction

    act(() => {
      requireMutationSuccess(
        executeAction(
          createStockAction(2),
        ),
      )
    })

    expect(
      result.current.executeAction,
    ).toBe(executeAction)
  })

  it('should preserve resetDemo after state updates', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const resetDemo = result.current.resetDemo

    act(() => {
      requireMutationSuccess(
        result.current.executeAction(
          createStockAction(2),
        ),
      )
    })

    expect(
      result.current.resetDemo,
    ).toBe(resetDemo)
  })

  it('should preserve context value after a consumer rerender', () => {
    const {
      result,
      rerender,
    } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const previousContext = result.current

    rerender()

    expect(
      result.current,
    ).toBe(previousContext)
  })
})

/* ========================================
   SHARED CONSUMERS
   ======================================== */

describe('useHomeData shared consumers', () => {
  it('should expose the same state to multiple consumers', () => {
    const { result } = renderHook(
      () => ({
        first: useHomeData(),

        second: useHomeData(),
      }),

      {
        wrapper: TestWrapper,
      },
    )

    expect(
      result.current.first.state,
    ).toBe(result.current.second.state)

    expect(
      result.current.first.executeAction,
    ).toBe(result.current.second.executeAction)
  })

  it('should synchronize multiple consumers after mutations', () => {
    const { result } = renderHook(
      () => ({
        first: useHomeData(),

        second: useHomeData(),
      }),

      {
        wrapper: TestWrapper,
      },
    )

    act(() => {
      requireMutationSuccess(
        result.current.first.executeAction(
          createStockAction(2),
        ),
      )
    })

    expect(
      getMilkStock(result.current.first.state),
    ).toBe(3)

    expect(
      getMilkStock(result.current.second.state),
    ).toBe(3)

    expect(
      result.current.first.state,
    ).toBe(result.current.second.state)
  })

  it('should isolate hooks using different providers', () => {
    const first = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const second = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    act(() => {
      requireMutationSuccess(
        first.result.current.executeAction(
          createStockAction(2),
        ),
      )
    })

    expect(
      getMilkStock(first.result.current.state),
    ).toBe(3)

    expect(
      getMilkStock(second.result.current.state),
    ).toBe(1)
  })
})

/* ========================================
   DEMO RESET
   ======================================== */

describe('useHomeData demo reset', () => {
  it('should restore the initial state', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    act(() => {
      requireMutationSuccess(
        result.current.executeAction(
          createStockAction(2),
        ),
      )
    })

    act(() => {
      requireMutationSuccess(
        result.current.resetDemo(),
      )
    })

    expect(result.current.state).toEqual({
      ...createHomeDataFixture(),

      demoVersion: 1,
    })
  })

  it('should preserve action functions after reset', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    const {
      executeAction,
      resetDemo,
    } = result.current

    act(() => {
      requireMutationSuccess(
        resetDemo(),
      )
    })

    expect(
      result.current.executeAction,
    ).toBe(executeAction)

    expect(
      result.current.resetDemo,
    ).toBe(resetDemo)
  })

  it('should continue accepting mutations after reset', () => {
    const { result } = renderHook(
      () => useHomeData(),

      {
        wrapper: TestWrapper,
      },
    )

    act(() => {
      requireMutationSuccess(
        result.current.resetDemo(),
      )

      requireMutationSuccess(
        result.current.executeAction(
          createStockAction(2),
        ),
      )
    })

    expect(
      getMilkStock(result.current.state),
    ).toBe(3)

    expect(
      result.current.state.demoVersion,
    ).toBe(1)
  })
})
