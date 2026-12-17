
import {
    describe,
    expect,
    it,
    vi,
} from 'vitest'

import {
    createHomeDataStore,
} from '../homeData.store'

import {
    createDemoHomeDataState,
} from '../homeData.initialState'

import type {
    HomeInventoryAction,
    HomeShoppingAction,
    HomePurchaseAction,
} from '../homeData.types'

import {
    createHomeDataFixture,
    createTestMetadata,
    requireMutationSuccess,
    requireMutationError,
    deepFreeze,
    TEST_INVENTORY_IDS,
    TEST_SHOPPING_IDS,
    TEST_PRODUCT_IDS,
} from './homeData.fixture'

/* ========================================
   IDUNN - HOME DATA STORE TESTS
   ======================================== */

/* ========================================
   TEST HELPERS
   ======================================== */

function createStockAction(
    delta: number,
    movementId = 'test-store-movement-1',
): HomeInventoryAction {
    return {
        type: 'inventory/adjust-stock',

        payload: {
            adjustment: {
                homeProductId: TEST_INVENTORY_IDS.milk,

                delta,

                reason: 'manual',
            },

            movementId,

            metadata: createTestMetadata(),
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

function createDuplicateAction(
    mergeId?: string,
): HomeShoppingAction {
    return {
        type: 'shopping/add',

        payload: {
            itemId: 'test-store-shopping-1',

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

function createPurchaseAction(
    applicationId = 'test-store-application-1',
    movementId = 'test-store-purchase-1',
): HomePurchaseAction {
    return {
        type: 'purchase/apply',

        payload: {
            shoppingItemId: TEST_SHOPPING_IDS.rice,

            applicationId,

            movementId,

            metadata: createTestMetadata(),
        },
    }
}

/* ========================================
   INITIALIZATION
   ======================================== */

describe('HomeDataStore initialization', () => {
    it('should initialize the provided state', () => {
        const initialState = createHomeDataFixture()

        const store = createHomeDataStore(initialState)

        expect(store.getSnapshot()).toEqual(initialState)
    })

    it('should initialize the demo state', () => {
        const initialState = createDemoHomeDataState()

        const store = createHomeDataStore(initialState)

        expect(store.getSnapshot()).toEqual(initialState)
    })

    it('should clone the provided initial state', () => {
        const initialState = createHomeDataFixture()

        const store = createHomeDataStore(initialState)

        expect(store.getSnapshot()).not.toBe(initialState)

        expect(store.getSnapshot().homeProducts).not.toBe(
            initialState.homeProducts,
        )

        expect(store.getSnapshot().catalog).not.toBe(
            initialState.catalog,
        )
    })

    it('should keep independent initial and current snapshots', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        expect(store.getSnapshot()).toEqual(
            store.getInitialSnapshot(),
        )

        expect(store.getSnapshot()).not.toBe(
            store.getInitialSnapshot(),
        )

        expect(store.getSnapshot().homeProducts).not.toBe(
            store.getInitialSnapshot().homeProducts,
        )
    })

    it('should initialize from a frozen state', () => {
        const initialState = deepFreeze(
            createHomeDataFixture(),
        )

        const store = createHomeDataStore(initialState)

        expect(store.getSnapshot()).toEqual(initialState)
    })
})

/* ========================================
   SNAPSHOT STABILITY
   ======================================== */

describe('HomeDataStore snapshots', () => {
    it('should return a stable current snapshot', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const first = store.getSnapshot()

        expect(store.getSnapshot()).toBe(first)

        expect(store.getSnapshot()).toBe(first)
    })

    it('should return a stable initial snapshot', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const first = store.getInitialSnapshot()

        expect(store.getInitialSnapshot()).toBe(first)
    })

    it('should replace the current snapshot after a mutation', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(store.getSnapshot()).not.toBe(previous)
    })

    it('should preserve the initial snapshot after a mutation', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const initial = store.getInitialSnapshot()

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(store.getInitialSnapshot()).toBe(initial)

        expect(initial).toEqual(createHomeDataFixture())
    })

    it('should preserve previous snapshots', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = deepFreeze(
            store.getSnapshot(),
        )

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        const previousMilk = previous.homeProducts.find(
            (item) => item.id === TEST_INVENTORY_IDS.milk,
        )

        expect(previousMilk?.stock).toBe(1)

        expect(previous.stockMovements).toHaveLength(5)
    })
})

/* ========================================
   SUBSCRIPTIONS
   ======================================== */

describe('HomeDataStore subscriptions', () => {
    it('should not notify when subscribing', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        store.subscribe(listener)

        expect(listener).not.toHaveBeenCalled()
    })

    it('should notify after a successful mutation', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(listener).toHaveBeenCalledTimes(1)
    })

    it('should update the state before notifying', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn(() => {
            const milk = store.getSnapshot().homeProducts.find(
                (item) => item.id === TEST_INVENTORY_IDS.milk,
            )

            expect(milk?.stock).toBe(3)
        })

        store.subscribe(listener)

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(listener).toHaveBeenCalledTimes(1)
    })

    it('should notify multiple subscribers', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const first = vi.fn()

        const second = vi.fn()

        store.subscribe(first)

        store.subscribe(second)

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(first).toHaveBeenCalledTimes(1)

        expect(second).toHaveBeenCalledTimes(1)
    })

    it('should stop notifying unsubscribed listeners', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        const unsubscribe = store.subscribe(listener)

        unsubscribe()

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(listener).not.toHaveBeenCalled()
    })

    it('should allow repeated unsubscription', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        const unsubscribe = store.subscribe(listener)

        expect(() => {
            unsubscribe()

            unsubscribe()
        }).not.toThrow()

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(listener).not.toHaveBeenCalled()
    })

    it('should preserve other active subscriptions', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const first = vi.fn()

        const second = vi.fn()

        const unsubscribe = store.subscribe(first)

        store.subscribe(second)

        unsubscribe()

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(first).not.toHaveBeenCalled()

        expect(second).toHaveBeenCalledTimes(1)
    })

    it('should skip listeners removed during notification', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const second = vi.fn()

        let unsubscribeSecond: () => void = () => { }

        const first = vi.fn(() => {
            unsubscribeSecond()
        })

        store.subscribe(first)

        unsubscribeSecond = store.subscribe(second)

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(first).toHaveBeenCalledTimes(1)

        expect(second).not.toHaveBeenCalled()
    })

    it('should notify newly subscribed listeners on subsequent changes', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const second = vi.fn()

        const first = vi.fn(() => {
            store.subscribe(second)
        })

        store.subscribe(first)

        requireMutationSuccess(
            store.executeAction(
                createStockAction(1, 'movement-first'),
            ),
        )

        expect(second).not.toHaveBeenCalled()

        requireMutationSuccess(
            store.executeAction(
                createStockAction(1, 'movement-second'),
            ),
        )

        expect(second).toHaveBeenCalledTimes(1)
    })
})

/* ========================================
   ACTION EXECUTION
   ======================================== */

describe('HomeDataStore action execution', () => {
    it('should return the committed state immediately', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const result = store.executeAction(
            createStockAction(2),
        )

        const nextState = requireMutationSuccess(result)

        expect(nextState).toBe(store.getSnapshot())
    })

    it('should apply a stock adjustment exactly once', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const initialMovementCount =
            store.getSnapshot().stockMovements.length

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        const state = store.getSnapshot()

        const milk = state.homeProducts.find(
            (item) => item.id === TEST_INVENTORY_IDS.milk,
        )

        expect(milk?.stock).toBe(3)

        expect(state.stockMovements).toHaveLength(
            initialMovementCount + 1,
        )
    })

    it('should use the latest state for consecutive actions', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationSuccess(
            store.executeAction(
                createStockAction(2, 'movement-first'),
            ),
        )

        requireMutationSuccess(
            store.executeAction(
                createStockAction(3, 'movement-second'),
            ),
        )

        const state = store.getSnapshot()

        const milk = state.homeProducts.find(
            (item) => item.id === TEST_INVENTORY_IDS.milk,
        )

        expect(milk?.stock).toBe(6)

        expect(state.stockMovements).toHaveLength(7)

        expect(listener).toHaveBeenCalledTimes(2)
    })

    it('should validate consecutive actions against updated stock', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        requireMutationSuccess(
            store.executeAction(
                createStockAction(-1, 'movement-consume'),
            ),
        )

        const previous = store.getSnapshot()

        const result = store.executeAction(
            createStockAction(-1, 'movement-invalid'),
        )

        requireMutationError(
            result,
            'INVALID_STOCK',
        )

        expect(store.getSnapshot()).toBe(previous)
    })

    it('should preserve state after a rejected action', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationError(
            store.executeAction(createStockAction(-100)),
            'INVALID_STOCK',
        )

        expect(store.getSnapshot()).toBe(previous)

        expect(listener).not.toHaveBeenCalled()
    })

    it('should not notify after a successful no-op', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        const listener = vi.fn()

        store.subscribe(listener)

        const result = store.executeAction(
            createToggleAction(false),
        )

        expect(
            requireMutationSuccess(result),
        ).toBe(previous)

        expect(store.getSnapshot()).toBe(previous)

        expect(listener).not.toHaveBeenCalled()
    })

    it('should allow valid actions after a rejected action', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        requireMutationError(
            store.executeAction(createStockAction(-100)),
            'INVALID_STOCK',
        )

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        const milk = store.getSnapshot().homeProducts.find(
            (item) => item.id === TEST_INVENTORY_IDS.milk,
        )

        expect(milk?.stock).toBe(3)
    })
})

/* ========================================
   SHOPPING DUPLICATES
   ======================================== */

describe('HomeDataStore shopping duplicates', () => {
    it('should return duplicates without changing state', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        const listener = vi.fn()

        store.subscribe(listener)

        const result = store.executeAction(
            createDuplicateAction(),
        )

        expect(result.status).toBe('duplicate')

        if (result.status === 'duplicate') {
            expect(result.item.id).toBe(
                TEST_SHOPPING_IDS.milk,
            )
        }

        expect(store.getSnapshot()).toBe(previous)

        expect(listener).not.toHaveBeenCalled()
    })

    it('should merge a confirmed duplicate', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationSuccess(
            store.executeAction(
                createDuplicateAction(TEST_SHOPPING_IDS.milk),
            ),
        )

        const state = store.getSnapshot()

        const milk = state.shoppingItems.find(
            (item) => item.id === TEST_SHOPPING_IDS.milk,
        )

        expect(milk?.quantity).toBe(5)

        expect(state.shoppingItems).toHaveLength(6)

        expect(listener).toHaveBeenCalledTimes(1)
    })

    it('should reject a stale duplicate confirmation', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationError(
            store.executeAction(
                createDuplicateAction('invalid-merge-id'),
            ),
            'STALE_CONFIRMATION',
        )

        expect(store.getSnapshot()).toBe(previous)

        expect(listener).not.toHaveBeenCalled()
    })
})

/* ========================================
   PURCHASE APPLICATION
   ======================================== */

describe('HomeDataStore purchase application', () => {
    it('should not update inventory when marking an item as purchased', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        requireMutationSuccess(
            store.executeAction(createToggleAction(true)),
        )

        const state = store.getSnapshot()

        expect(state.homeProducts).toBe(
            previous.homeProducts,
        )

        expect(state.stockMovements).toBe(
            previous.stockMovements,
        )

        expect(state.purchaseApplications).toHaveLength(0)
    })

    it('should apply a purchase atomically', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn(() => {
            const state = store.getSnapshot()

            const rice = state.homeProducts.find(
                (item) => item.id === TEST_INVENTORY_IDS.rice,
            )

            expect(rice?.stock).toBe(2)

            expect(state.stockMovements).toHaveLength(6)

            expect(state.purchaseApplications).toHaveLength(1)
        })

        store.subscribe(listener)

        requireMutationSuccess(
            store.executeAction(createPurchaseAction()),
        )

        expect(listener).toHaveBeenCalledTimes(1)
    })

    it('should prevent repeated purchase application', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationSuccess(
            store.executeAction(createPurchaseAction()),
        )

        const previous = store.getSnapshot()

        requireMutationError(
            store.executeAction(
                createPurchaseAction(
                    'test-store-application-2',
                    'test-store-purchase-2',
                ),
            ),
            'PURCHASE_ALREADY_APPLIED',
        )

        expect(store.getSnapshot()).toBe(previous)

        expect(listener).toHaveBeenCalledTimes(1)

        expect(
            store.getSnapshot().purchaseApplications,
        ).toHaveLength(1)
    })
})

/* ========================================
   STORE ISOLATION
   ======================================== */

describe('HomeDataStore isolation', () => {
    it('should create independent store instances', () => {
        const initialState = createHomeDataFixture()

        const first = createHomeDataStore(initialState)

        const second = createHomeDataStore(initialState)

        expect(first).not.toBe(second)

        expect(first.getSnapshot()).toEqual(
            second.getSnapshot(),
        )

        expect(first.getSnapshot()).not.toBe(
            second.getSnapshot(),
        )
    })

    it('should not share mutations between stores', () => {
        const initialState = createHomeDataFixture()

        const first = createHomeDataStore(initialState)

        const second = createHomeDataStore(initialState)

        const secondSnapshot = second.getSnapshot()

        requireMutationSuccess(
            first.executeAction(createStockAction(2)),
        )

        expect(second.getSnapshot()).toBe(secondSnapshot)

        expect(second.getSnapshot()).toEqual(initialState)

        expect(first.getSnapshot()).not.toEqual(
            second.getSnapshot(),
        )
    })

    it('should not share subscriptions between stores', () => {
        const first = createHomeDataStore(
            createHomeDataFixture(),
        )

        const second = createHomeDataStore(
            createHomeDataFixture(),
        )

        const firstListener = vi.fn()

        const secondListener = vi.fn()

        first.subscribe(firstListener)

        second.subscribe(secondListener)

        requireMutationSuccess(
            first.executeAction(createStockAction(2)),
        )

        expect(firstListener).toHaveBeenCalledTimes(1)

        expect(secondListener).not.toHaveBeenCalled()
    })
})

/* ========================================
   DEMO RESET
   ======================================== */

describe('HomeDataStore demo reset', () => {
    it('should restore all initial collections', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        requireMutationSuccess(
            store.executeAction(createToggleAction(true)),
        )

        requireMutationSuccess(
            store.executeAction(createPurchaseAction()),
        )

        const result = store.resetDemo()

        const state = requireMutationSuccess(result)

        expect(state).toEqual({
            ...createHomeDataFixture(),

            demoVersion: 1,
        })

        expect(state).toBe(store.getSnapshot())
    })

    it('should increment the demo version on every reset', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        requireMutationSuccess(store.resetDemo())

        requireMutationSuccess(store.resetDemo())

        requireMutationSuccess(store.resetDemo())

        expect(store.getSnapshot().demoVersion).toBe(3)
    })

    it('should notify once per reset', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationSuccess(store.resetDemo())

        expect(listener).toHaveBeenCalledTimes(1)
    })

    it('should preserve subscriptions after resetting', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const listener = vi.fn()

        store.subscribe(listener)

        requireMutationSuccess(store.resetDemo())

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        expect(listener).toHaveBeenCalledTimes(2)
    })

    it('should preserve the original initial snapshot', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const initial = store.getInitialSnapshot()

        requireMutationSuccess(
            store.executeAction(createStockAction(2)),
        )

        requireMutationSuccess(store.resetDemo())

        expect(store.getInitialSnapshot()).toBe(initial)

        expect(initial.demoVersion).toBe(0)

        expect(initial).toEqual(createHomeDataFixture())
    })

    it('should allow a purchase again after resetting the demo', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        requireMutationSuccess(
            store.executeAction(createPurchaseAction()),
        )

        requireMutationSuccess(store.resetDemo())

        requireMutationSuccess(
            store.executeAction(createPurchaseAction()),
        )

        expect(
            store.getSnapshot().purchaseApplications,
        ).toHaveLength(1)
    })

    it('should not reset another store instance', () => {
        const first = createHomeDataStore(
            createHomeDataFixture(),
        )

        const second = createHomeDataStore(
            createHomeDataFixture(),
        )

        requireMutationSuccess(
            second.executeAction(createStockAction(2)),
        )

        const secondSnapshot = second.getSnapshot()

        requireMutationSuccess(first.resetDemo())

        expect(second.getSnapshot()).toBe(secondSnapshot)

        expect(second.getSnapshot().demoVersion).toBe(0)
    })
})


/* ========================================
   BLOCK D.4.2
   INVENTORY ATOMICITY AND CONSISTENCY
   ======================================== */

describe('HomeDataStore inventory atomicity', () => {
    /* ======================================
       ATOMIC INCOMING MOVEMENT
       ====================================== */

    it('should publish incoming stock and its movement in the same snapshot', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        const movementId =
            'atomic-incoming-movement'

        const listener = vi.fn(() => {
            const snapshot = store.getSnapshot()

            const milk = snapshot.homeProducts.find(
                (item) =>
                    item.id === TEST_INVENTORY_IDS.milk,
            )

            const movement =
                snapshot.stockMovements.find(
                    (item) => item.id === movementId,
                )

            expect(snapshot).not.toBe(previous)

            expect(milk?.stock).toBe(4)

            expect(movement).toMatchObject({
                id: movementId,

                homeProductId: TEST_INVENTORY_IDS.milk,

                delta: 3,

                stockAfter: 4,

                reason: 'manual',
            })

            expect(
                snapshot.stockMovements,
            ).toHaveLength(
                previous.stockMovements.length + 1,
            )

            expect(milk?.stock).toBe(
                movement?.stockAfter,
            )

            return snapshot
        })

        const unsubscribe =
            store.subscribe(listener)

        const result = requireMutationSuccess(
            store.executeAction(
                createStockAction(3, movementId),
            ),
        )

        expect(listener).toHaveBeenCalledTimes(1)

        expect(
            listener.mock.results[0]?.value,
        ).toBe(result)

        expect(result).toBe(store.getSnapshot())

        unsubscribe()
    })

    /* ======================================
       ATOMIC OUTGOING MOVEMENT
       ====================================== */

    it('should publish outgoing stock and its movement in the same snapshot', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const previous = store.getSnapshot()

        const movementId =
            'atomic-outgoing-movement'

        const listener = vi.fn(() => {
            const snapshot = store.getSnapshot()

            const milk = snapshot.homeProducts.find(
                (item) =>
                    item.id === TEST_INVENTORY_IDS.milk,
            )

            const movement =
                snapshot.stockMovements.find(
                    (item) => item.id === movementId,
                )

            expect(snapshot).not.toBe(previous)

            expect(milk?.stock).toBe(0)

            expect(movement).toMatchObject({
                id: movementId,

                homeProductId: TEST_INVENTORY_IDS.milk,

                delta: -1,

                stockAfter: 0,

                reason: 'manual',
            })

            expect(
                snapshot.stockMovements,
            ).toHaveLength(
                previous.stockMovements.length + 1,
            )

            expect(milk?.stock).toBe(
                movement?.stockAfter,
            )

            return snapshot
        })

        const unsubscribe =
            store.subscribe(listener)

        const result = requireMutationSuccess(
            store.executeAction(
                createStockAction(-1, movementId),
            ),
        )

        expect(listener).toHaveBeenCalledTimes(1)

        expect(
            listener.mock.results[0]?.value,
        ).toBe(result)

        expect(result).toBe(store.getSnapshot())

        unsubscribe()
    })

    /* ======================================
       CONSECUTIVE ATOMIC SNAPSHOTS
       ====================================== */

    it('should publish a consistent snapshot for every consecutive stock adjustment', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const initialSnapshot =
            store.getSnapshot()

        const operations = [
            {
                id: 'atomic-sequence-1',
                delta: 3,
                expectedStock: 4,
            },
            {
                id: 'atomic-sequence-2',
                delta: -2,
                expectedStock: 2,
            },
            {
                id: 'atomic-sequence-3',
                delta: 4,
                expectedStock: 6,
            },
        ]

        const snapshots: ReturnType<
            typeof store.getSnapshot
        >[] = []

        const listener = vi.fn(() => {
            snapshots.push(store.getSnapshot())
        })

        const unsubscribe =
            store.subscribe(listener)

        for (const [index, operation] of
            operations.entries()) {
            const previous = store.getSnapshot()

            const previousMilk =
                previous.homeProducts.find(
                    (item) =>
                        item.id === TEST_INVENTORY_IDS.milk,
                )

            const result = requireMutationSuccess(
                store.executeAction(
                    createStockAction(
                        operation.delta,
                        operation.id,
                    ),
                ),
            )

            expect(listener).toHaveBeenCalledTimes(
                index + 1,
            )

            expect(snapshots).toHaveLength(
                index + 1,
            )

            const published = snapshots[index]!

            expect(published).toBe(result)

            expect(published).not.toBe(previous)

            const milk = published.homeProducts.find(
                (item) =>
                    item.id === TEST_INVENTORY_IDS.milk,
            )

            const movement =
                published.stockMovements.find(
                    (item) => item.id === operation.id,
                )

            expect(milk?.stock).toBe(
                operation.expectedStock,
            )

            expect(movement).toMatchObject({
                id: operation.id,

                homeProductId: TEST_INVENTORY_IDS.milk,

                delta: operation.delta,

                stockAfter: operation.expectedStock,

                reason: 'manual',
            })

            expect(previousMilk).toBeDefined()

            expect(movement?.stockAfter).toBe(
                previousMilk!.stock + operation.delta,
            )

            expect(
                published.stockMovements,
            ).toHaveLength(
                initialSnapshot.stockMovements.length +
                index +
                1,
            )

            const newMovements =
                published.stockMovements.filter(
                    (item) =>
                        !previous.stockMovements.some(
                            (oldItem) =>
                                oldItem.id === item.id,
                        ),
                )

            expect(newMovements).toHaveLength(1)

            expect(newMovements[0]?.id).toBe(
                operation.id,
            )
        }

        expect(snapshots).toHaveLength(3)

        expect(new Set(snapshots).size).toBe(3)

        expect(snapshots[2]).toBe(
            store.getSnapshot(),
        )

        unsubscribe()
    })

    /* ======================================
       MULTIPLE SUBSCRIBER CONSISTENCY
       ====================================== */

    it('should expose the same committed inventory snapshot to every subscriber', () => {
        const store = createHomeDataStore(
            createHomeDataFixture(),
        )

        const movementId =
            'atomic-multiple-subscribers'

        const firstListener = vi.fn(() =>
            store.getSnapshot(),
        )

        const secondListener = vi.fn(() =>
            store.getSnapshot(),
        )

        const thirdListener = vi.fn(() =>
            store.getSnapshot(),
        )

        const unsubscribeFirst =
            store.subscribe(firstListener)

        const unsubscribeSecond =
            store.subscribe(secondListener)

        const unsubscribeThird =
            store.subscribe(thirdListener)

        const result = requireMutationSuccess(
            store.executeAction(
                createStockAction(5, movementId),
            ),
        )

        const listeners = [
            firstListener,
            secondListener,
            thirdListener,
        ]


        for (const listener of listeners) {
            expect(listener).toHaveBeenCalledTimes(1)

            const published: ReturnType<
                typeof store.getSnapshot
            > | undefined =
                listener.mock.results[0]?.value

            expect(published).toBe(result)

            expect(published).toBe(
                store.getSnapshot(),
            )

            const milk = published?.homeProducts.find(
                (item) =>
                    item.id === TEST_INVENTORY_IDS.milk,
            )

            const movement =
                published?.stockMovements.find(
                    (item) => item.id === movementId,
                )

            expect(milk?.stock).toBe(6)

            expect(movement).toMatchObject({
                id: movementId,

                homeProductId: TEST_INVENTORY_IDS.milk,

                delta: 5,

                stockAfter: 6,
            })
        }


        unsubscribeFirst()
        unsubscribeSecond()
        unsubscribeThird()
    })
})


/* ========================================
   BLOCK D.4.3
   INVENTORY TRACEABILITY AND IMMUTABILITY
   ======================================== */

describe('HomeDataStore inventory traceability', () => {
  /* ======================================
     HISTORICAL SNAPSHOT IMMUTABILITY
     ====================================== */

  it('should preserve every historical snapshot after consecutive inventory mutations', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    type Snapshot = ReturnType<
      typeof store.getSnapshot
    >

    const historicalSnapshots: {
      snapshot: Snapshot
      expected: Snapshot
    }[] = []

    const initialSnapshot = deepFreeze(
      store.getSnapshot(),
    )

    historicalSnapshots.push({
      snapshot: initialSnapshot,

      expected: structuredClone(
        initialSnapshot,
      ),
    })

    const operations = [
      {
        id: 'immutable-movement-1',
        delta: 5,
        expectedStock: 6,
      },
      {
        id: 'immutable-movement-2',
        delta: -2,
        expectedStock: 4,
      },
      {
        id: 'immutable-movement-3',
        delta: 3,
        expectedStock: 7,
      },
    ]

    for (const operation of operations) {
      const previous = store.getSnapshot()

      const next = requireMutationSuccess(
        store.executeAction(
          createStockAction(
            operation.delta,
            operation.id,
          ),
        ),
      )

      expect(next).not.toBe(previous)

      expect(next).toBe(
        store.getSnapshot(),
      )

      const milk = next.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

      expect(milk?.stock).toBe(
        operation.expectedStock,
      )

      // Every previously committed snapshot
      // must retain its complete original data.

      for (const historical of
        historicalSnapshots) {
        expect(
          historical.snapshot,
        ).toEqual(
          historical.expected,
        )
      }

      const frozenSnapshot =
        deepFreeze(next)

      historicalSnapshots.push({
        snapshot: frozenSnapshot,

        expected: structuredClone(
          frozenSnapshot,
        ),
      })
    }

    expect(
      historicalSnapshots,
    ).toHaveLength(4)

    const stockHistory =
      historicalSnapshots.map(
        ({ snapshot }) =>
          snapshot.homeProducts.find(
            (item) =>
              item.id ===
              TEST_INVENTORY_IDS.milk,
          )?.stock,
      )

    expect(stockHistory).toEqual([
      1,
      6,
      4,
      7,
    ])

    const movementCounts =
      historicalSnapshots.map(
        ({ snapshot }) =>
          snapshot.stockMovements.length,
      )

    expect(movementCounts).toEqual([
      5,
      6,
      7,
      8,
    ])

    expect(
      new Set(
        historicalSnapshots.map(
          ({ snapshot }) => snapshot,
        ),
      ).size,
    ).toBe(4)

    for (const historical of
      historicalSnapshots) {
      expect(
        historical.snapshot,
      ).toEqual(
        historical.expected,
      )
    }
  })

  /* ======================================
     COMPLETE MOVEMENT TRACEABILITY
     ====================================== */

  it('should preserve the complete traceability chain of consecutive stock movements', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initial = deepFreeze(
      store.getSnapshot(),
    )

    const initialMovements =
      structuredClone(
        initial.stockMovements,
      )

    const operations = [
      {
        id: 'traceability-purchase',
        delta: 5,
        stockAfter: 6,
        reason: 'purchase',
        timestamp:
          '2026-12-16T10:00:00.000Z',
        userId: 'test-user-1',
      },
      {
        id: 'traceability-consumption',
        delta: -2,
        stockAfter: 4,
        reason: 'consumption',
        timestamp:
          '2026-12-16T11:00:00.000Z',
        userId: 'test-user-2',
      },
      {
        id: 'traceability-adjustment',
        delta: 3,
        stockAfter: 7,
        reason: 'adjustment',
        timestamp:
          '2026-12-16T12:00:00.000Z',
        userId: 'test-user-1',
      },
    ] as const

    let expectedStock = 1

    for (const operation of operations) {
      const action: HomeInventoryAction = {
        type: 'inventory/adjust-stock',

        payload: {
          adjustment: {
            homeProductId:
              TEST_INVENTORY_IDS.milk,

            delta: operation.delta,

            reason: operation.reason,
          },

          movementId: operation.id,

          metadata: createTestMetadata({
            timestamp: operation.timestamp,

            userId: operation.userId,
          }),
        },
      }

      const next = requireMutationSuccess(
        store.executeAction(action),
      )

      expectedStock += operation.delta

      const milk = next.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

      const movement =
        next.stockMovements.find(
          (item) =>
            item.id === operation.id,
        )

      expect(expectedStock).toBe(
        operation.stockAfter,
      )

      expect(milk?.stock).toBe(
        expectedStock,
      )

      expect(milk?.updatedAt).toBe(
        operation.timestamp,
      )

      expect(movement).toEqual({
        id: operation.id,

        homeProductId:
          TEST_INVENTORY_IDS.milk,

        delta: operation.delta,

        stockAfter: operation.stockAfter,

        reason: operation.reason,

        userId: operation.userId,

        createdAt: operation.timestamp,
      })

      deepFreeze(next)
    }

    const final = store.getSnapshot()

    const milk = final.homeProducts.find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(milk?.stock).toBe(7)

    expect(milk?.updatedAt).toBe(
      operations[2].timestamp,
    )

    const newMovements =
      final.stockMovements.filter(
        (movement) =>
          !initialMovements.some(
            (previous) =>
              previous.id === movement.id,
          ),
      )

    expect(newMovements).toHaveLength(3)

    // Verify every movement again after
    // all subsequent mutations.

    for (const operation of operations) {
      const movement =
        final.stockMovements.find(
          (item) =>
            item.id === operation.id,
        )

      expect(movement).toEqual({
        id: operation.id,

        homeProductId:
          TEST_INVENTORY_IDS.milk,

        delta: operation.delta,

        stockAfter: operation.stockAfter,

        reason: operation.reason,

        userId: operation.userId,

        createdAt: operation.timestamp,
      })
    }

    // Existing movements must remain intact.

    for (const previous of
      initialMovements) {
      expect(
        final.stockMovements.find(
          (movement) =>
            movement.id === previous.id,
        ),
      ).toEqual(previous)
    }

    const movementIds =
      final.stockMovements.map(
        (movement) => movement.id,
      )

    expect(
      new Set(movementIds).size,
    ).toBe(movementIds.length)

    const milkMovements =
      final.stockMovements.filter(
        (movement) =>
          movement.homeProductId ===
          TEST_INVENTORY_IDS.milk,
      )

    const reconstructedStock =
      milkMovements.reduce(
        (total, movement) =>
          total + movement.delta,
        0,
      )

    expect(reconstructedStock).toBe(7)

    expect(reconstructedStock).toBe(
      milk?.stock,
    )
  })

  /* ======================================
     STRUCTURAL SHARING
     ====================================== */

  it('should preserve references of unaffected collections and entities during stock adjustments', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const previous = deepFreeze(
      store.getSnapshot(),
    )

    const previousMilk =
      previous.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

    expect(previousMilk).toBeDefined()

    const next = requireMutationSuccess(
      store.executeAction(
        createStockAction(
          2,
          'structural-sharing-movement',
        ),
      ),
    )

    // Changed state and collections.

    expect(next).not.toBe(previous)

    expect(next.homeProducts).not.toBe(
      previous.homeProducts,
    )

    expect(next.stockMovements).not.toBe(
      previous.stockMovements,
    )

    const nextMilk = next.homeProducts.find(
      (item) =>
        item.id === TEST_INVENTORY_IDS.milk,
    )

    expect(nextMilk).not.toBe(
      previousMilk,
    )

    expect(previousMilk?.stock).toBe(1)

    expect(nextMilk?.stock).toBe(3)

    // Unaffected shared collections.

    expect(next.catalog).toBe(
      previous.catalog,
    )

    expect(next.categories).toBe(
      previous.categories,
    )

    expect(next.shoppingItems).toBe(
      previous.shoppingItems,
    )

    expect(next.purchaseApplications).toBe(
      previous.purchaseApplications,
    )

    expect(next.homeId).toBe(
      previous.homeId,
    )

    expect(next.demoVersion).toBe(
      previous.demoVersion,
    )

    // Unaffected inventory entities.

    const unaffectedProducts =
      previous.homeProducts.filter(
        (item) =>
          item.id !== TEST_INVENTORY_IDS.milk,
      )

    expect(
      unaffectedProducts,
    ).toHaveLength(
      previous.homeProducts.length - 1,
    )

    for (const previousProduct of
      unaffectedProducts) {
      const nextProduct =
        next.homeProducts.find(
          (item) =>
            item.id === previousProduct.id,
        )

      expect(nextProduct).toBe(
        previousProduct,
      )
    }

    // Previously registered movements
    // must retain their references.

    for (const previousMovement of
      previous.stockMovements) {
      const nextMovement =
        next.stockMovements.find(
          (item) =>
            item.id === previousMovement.id,
        )

      expect(nextMovement).toBe(
        previousMovement,
      )
    }

    expect(
      next.homeProducts,
    ).toHaveLength(
      previous.homeProducts.length,
    )

    expect(
      next.stockMovements,
    ).toHaveLength(
      previous.stockMovements.length + 1,
    )

    expect(
      next.stockMovements.find(
        (movement) =>
          movement.id ===
          'structural-sharing-movement',
      ),
    ).toMatchObject({
      homeProductId:
        TEST_INVENTORY_IDS.milk,

      delta: 2,

      stockAfter: 3,

      reason: 'manual',
    })
  })
})


/* ========================================
   BLOCK D.4.4
   INVENTORY ISOLATION AND SAFE REJECTION
   ======================================== */

describe('HomeDataStore inventory isolation and safe rejection', () => {
  /* ======================================
     REJECTION BETWEEN VALID MUTATIONS
     ====================================== */

  it('should preserve consistent snapshots when rejected stock adjustments occur between valid mutations', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    type Snapshot = ReturnType<
      typeof store.getSnapshot
    >

    const initial = deepFreeze(
      store.getSnapshot(),
    )

    const snapshots: Snapshot[] = []

    const listener = vi.fn(() => {
      snapshots.push(store.getSnapshot())
    })

    const unsubscribe =
      store.subscribe(listener)

    const operations = [
      {
        id: 'safe-rejection-valid-1',
        delta: 3,
        accepted: true,
        expectedStock: 4,
      },
      {
        id: 'safe-rejection-invalid-1',
        delta: -5,
        accepted: false,
        expectedStock: 4,
      },
      {
        id: 'safe-rejection-valid-2',
        delta: -2,
        accepted: true,
        expectedStock: 2,
      },
      {
        id: 'safe-rejection-invalid-2',
        delta: -3,
        accepted: false,
        expectedStock: 2,
      },
      {
        id: 'safe-rejection-valid-3',
        delta: 4,
        accepted: true,
        expectedStock: 6,
      },
    ]

    let successfulMutations = 0

    for (const operation of operations) {
      const previous = deepFreeze(
        store.getSnapshot(),
      )

      const previousValues =
        structuredClone(previous)

      const result = store.executeAction(
        createStockAction(
          operation.delta,
          operation.id,
        ),
      )

      if (operation.accepted) {
        const next =
          requireMutationSuccess(result)

        successfulMutations += 1

        expect(next).not.toBe(previous)

        expect(next).toBe(
          store.getSnapshot(),
        )

        expect(
          snapshots[successfulMutations - 1],
        ).toBe(next)

        expect(
          next.stockMovements.find(
            (movement) =>
              movement.id === operation.id,
          ),
        ).toMatchObject({
          homeProductId:
            TEST_INVENTORY_IDS.milk,

          delta: operation.delta,

          stockAfter:
            operation.expectedStock,
        })
      } else {
        requireMutationError(
          result,
          'INVALID_STOCK',
        )

        expect(
          store.getSnapshot(),
        ).toBe(previous)

        expect(
          store.getSnapshot(),
        ).toEqual(previousValues)

        expect(
          store.getSnapshot().stockMovements
            .some(
              (movement) =>
                movement.id === operation.id,
            ),
        ).toBe(false)
      }

      const current = store.getSnapshot()

      const milk = current.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

      expect(milk?.stock).toBe(
        operation.expectedStock,
      )

      expect(
        current.stockMovements,
      ).toHaveLength(
        initial.stockMovements.length +
          successfulMutations,
      )

      expect(listener).toHaveBeenCalledTimes(
        successfulMutations,
      )

      expect(snapshots).toHaveLength(
        successfulMutations,
      )

      expect(previous).toEqual(
        previousValues,
      )
    }

    const final = store.getSnapshot()

    expect(successfulMutations).toBe(3)

    expect(snapshots).toHaveLength(3)

    expect(new Set(snapshots).size).toBe(3)

    expect(
      snapshots.map(
        (snapshot) =>
          snapshot.homeProducts.find(
            (item) =>
              item.id ===
              TEST_INVENTORY_IDS.milk,
          )?.stock,
      ),
    ).toEqual([4, 2, 6])

    const newMovements =
      final.stockMovements.filter(
        (movement) =>
          !initial.stockMovements.some(
            (previous) =>
              previous.id === movement.id,
          ),
      )

    expect(newMovements).toHaveLength(3)

    expect(
      newMovements
        .map((movement) => movement.id)
        .sort(),
    ).toEqual([
      'safe-rejection-valid-1',
      'safe-rejection-valid-2',
      'safe-rejection-valid-3',
    ])

    expect(
      final.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )?.stock,
    ).toBe(6)

    unsubscribe()
  })

  /* ======================================
     ISOLATION BETWEEN INVENTORY PRODUCTS
     ====================================== */

  it('should isolate rejected stock adjustments from successful mutations of other products', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initial = deepFreeze(
      store.getSnapshot(),
    )

    const listener = vi.fn()

    const unsubscribe =
      store.subscribe(listener)

    // Milk: 1 -> 4.

    const afterMilk = requireMutationSuccess(
      store.executeAction(
        createStockAction(
          3,
          'isolation-milk-valid',
        ),
      ),
    )

    expect(listener).toHaveBeenCalledTimes(1)

    const milkAfterAdjustment =
      afterMilk.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

    expect(
      milkAfterAdjustment?.stock,
    ).toBe(4)

    deepFreeze(afterMilk)

    // Eggs: reject a withdrawal of 3
    // because the current stock is 2.

    const invalidEggsAction:
      HomeInventoryAction = {
        type: 'inventory/adjust-stock',

        payload: {
          adjustment: {
            homeProductId:
              TEST_INVENTORY_IDS.eggs,

            delta: -3,

            reason: 'consumption',
          },

          movementId:
            'isolation-eggs-invalid',

          metadata: createTestMetadata(),
        },
      }

    requireMutationError(
      store.executeAction(
        invalidEggsAction,
      ),
      'INVALID_STOCK',
    )

    expect(
      store.getSnapshot(),
    ).toBe(afterMilk)

    expect(listener).toHaveBeenCalledTimes(1)

    // Eggs: 2 -> 6.

    const validEggsAction:
      HomeInventoryAction = {
        type: 'inventory/adjust-stock',

        payload: {
          adjustment: {
            homeProductId:
              TEST_INVENTORY_IDS.eggs,

            delta: 4,

            reason: 'purchase',
          },

          movementId:
            'isolation-eggs-valid',

          metadata: createTestMetadata(),
        },
      }

    const final = requireMutationSuccess(
      store.executeAction(validEggsAction),
    )

    expect(listener).toHaveBeenCalledTimes(2)

    const finalMilk =
      final.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )

    const finalEggs =
      final.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.eggs,
      )

    expect(finalMilk).toBe(
      milkAfterAdjustment,
    )

    expect(finalMilk?.stock).toBe(4)

    expect(finalEggs?.stock).toBe(6)

    expect(
      final.stockMovements,
    ).toHaveLength(
      initial.stockMovements.length + 2,
    )

    expect(
      final.stockMovements.find(
        (movement) =>
          movement.id ===
          'isolation-milk-valid',
      ),
    ).toMatchObject({
      homeProductId:
        TEST_INVENTORY_IDS.milk,

      delta: 3,

      stockAfter: 4,
    })

    expect(
      final.stockMovements.find(
        (movement) =>
          movement.id ===
          'isolation-eggs-valid',
      ),
    ).toMatchObject({
      homeProductId:
        TEST_INVENTORY_IDS.eggs,

      delta: 4,

      stockAfter: 6,

      reason: 'purchase',
    })

    expect(
      final.stockMovements.some(
        (movement) =>
          movement.id ===
          'isolation-eggs-invalid',
      ),
    ).toBe(false)

    // All remaining inventory products
    // must preserve their original references.

    for (const previousProduct of
      initial.homeProducts) {
      if (
        previousProduct.id ===
          TEST_INVENTORY_IDS.milk ||
        previousProduct.id ===
          TEST_INVENTORY_IDS.eggs
      ) {
        continue
      }

      expect(
        final.homeProducts.find(
          (item) =>
            item.id === previousProduct.id,
        ),
      ).toBe(previousProduct)
    }

    expect(final.catalog).toBe(
      initial.catalog,
    )

    expect(final.categories).toBe(
      initial.categories,
    )

    expect(final.shoppingItems).toBe(
      initial.shoppingItems,
    )

    expect(final.purchaseApplications).toBe(
      initial.purchaseApplications,
    )

    unsubscribe()
  })

  /* ======================================
     CROSS-MODULE ISOLATION
     ====================================== */

  it('should preserve shopping changes and purchase applications when an inventory mutation is rejected', () => {
    const store = createHomeDataStore(
      createHomeDataFixture(),
    )

    const initial = deepFreeze(
      store.getSnapshot(),
    )

    const listener = vi.fn()

    const unsubscribe =
      store.subscribe(listener)

    // Apply the purchased rice item.
    // This creates a purchase application
    // and updates the rice inventory.

    const afterPurchase =
      requireMutationSuccess(
        store.executeAction(
          createPurchaseAction(
            'isolation-purchase-application',
            'isolation-purchase-movement',
          ),
        ),
      )

    expect(
      afterPurchase.purchaseApplications,
    ).toHaveLength(1)

    expect(
      afterPurchase.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.rice,
      )?.stock,
    ).toBe(2)

    expect(listener).toHaveBeenCalledTimes(1)

    deepFreeze(afterPurchase)

    // Mark milk as purchased.
    // This must not update inventory.

    const afterShopping =
      requireMutationSuccess(
        store.executeAction(
          createToggleAction(
            true,
            TEST_SHOPPING_IDS.milk,
          ),
        ),
      )

    expect(
      afterShopping.shoppingItems.find(
        (item) =>
          item.id === TEST_SHOPPING_IDS.milk,
      )?.purchased,
    ).toBe(true)

    expect(
      afterShopping.homeProducts,
    ).toBe(afterPurchase.homeProducts)

    expect(
      afterShopping.stockMovements,
    ).toBe(afterPurchase.stockMovements)

    expect(
      afterShopping.purchaseApplications,
    ).toBe(
      afterPurchase.purchaseApplications,
    )

    expect(listener).toHaveBeenCalledTimes(2)

    deepFreeze(afterShopping)

    const shoppingValues =
      structuredClone(
        afterShopping.shoppingItems,
      )

    const applicationValues =
      structuredClone(
        afterShopping.purchaseApplications,
      )

    // Reject an invalid inventory operation.

    requireMutationError(
      store.executeAction(
        createStockAction(
          -100,
          'isolation-cross-module-invalid',
        ),
      ),
      'INVALID_STOCK',
    )

    expect(
      store.getSnapshot(),
    ).toBe(afterShopping)

    expect(listener).toHaveBeenCalledTimes(2)

    expect(
      store.getSnapshot().shoppingItems,
    ).toEqual(shoppingValues)

    expect(
      store.getSnapshot().purchaseApplications,
    ).toEqual(applicationValues)

    // A subsequent valid inventory mutation
    // must preserve the shopping state.

    const final = requireMutationSuccess(
      store.executeAction(
        createStockAction(
          2,
          'isolation-cross-module-valid',
        ),
      ),
    )

    expect(listener).toHaveBeenCalledTimes(3)

    expect(final.shoppingItems).toBe(
      afterShopping.shoppingItems,
    )

    expect(final.shoppingItems).toEqual(
      shoppingValues,
    )

    expect(final.purchaseApplications).toBe(
      afterShopping.purchaseApplications,
    )

    expect(final.purchaseApplications).toEqual(
      applicationValues,
    )

    expect(
      final.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.milk,
      )?.stock,
    ).toBe(3)

    expect(
      final.homeProducts.find(
        (item) =>
          item.id === TEST_INVENTORY_IDS.rice,
      )?.stock,
    ).toBe(2)

    expect(
      final.stockMovements,
    ).toHaveLength(
      initial.stockMovements.length + 2,
    )

    expect(
      final.stockMovements.some(
        (movement) =>
          movement.id ===
          'isolation-cross-module-invalid',
      ),
    ).toBe(false)

    expect(
      final.stockMovements.find(
        (movement) =>
          movement.id ===
          'isolation-purchase-movement',
      ),
    ).toMatchObject({
      homeProductId:
        TEST_INVENTORY_IDS.rice,

      delta: 2,

      stockAfter: 2,

      reason: 'purchase',
    })

    expect(
      final.stockMovements.find(
        (movement) =>
          movement.id ===
          'isolation-cross-module-valid',
      ),
    ).toMatchObject({
      homeProductId:
        TEST_INVENTORY_IDS.milk,

      delta: 2,

      stockAfter: 3,
    })

    expect(final.catalog).toBe(
      initial.catalog,
    )

    expect(final.categories).toBe(
      initial.categories,
    )

    expect(final.demoVersion).toBe(
      initial.demoVersion,
    )

    unsubscribe()
  })
})
