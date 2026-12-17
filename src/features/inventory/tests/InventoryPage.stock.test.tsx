
// @vitest-environment jsdom

import {
    describe,
    expect,
    it,
} from 'vitest'

import {
    act,
    render,
    renderHook,
    screen,
    within,
} from '@testing-library/react'

import type { ReactNode } from 'react'

import type {
    StockAdjustment,
} from '../types/inventory.types'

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

import type {
    StockMovement,
} from '../types/inventory.types'

import {
    getProductStockMovements,
} from '../utils/stockHistory.utils'

import { StockHistory } from '../components/StockHistory'

import {
    selectInventoryItems,
} from '../utils/inventory.selectors'

import { Dialog } from '../../../shared/components/Dialog'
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


/* =========================================
   BLOCK D.2.1
   STOCK MOVEMENT FORM CONFIGURATION
   ========================================= */

/* =========================================
   MOVEMENT FORM HELPERS
   ========================================= */

function getMovementDialog() {
    return screen.getByRole('dialog', {
        name: 'Registrar movimiento',
    })
}

async function openMovementDialog(
    user: TestUser,
    productName = MILK_PRODUCT_NAME,
) {
    const card = getProductCard(productName)

    await user.click(
        within(card).getByRole('button', {
            name: `Opciones de ${productName}`,
        }),
    )

    const operations = within(card)
        .getByRole('group', {
            name: `Operaciones de ${productName}`,
        })

    await user.click(
        within(operations).getByRole('button', {
            name: 'Registrar movimiento',
        }),
    )

    return getMovementDialog()
}

function getMovementDirectionButton(
    direction: 'in' | 'out',
) {
    return within(
        getMovementDialog(),
    ).getByRole('button', {
        name: direction === 'in'
            ? /^Entrada/
            : /^Salida/,
    })
}

async function selectMovementDirection(
    user: TestUser,
    direction: 'in' | 'out',
) {
    await user.click(
        getMovementDirectionButton(direction),
    )
}

function getMovementQuantityInput() {
    return within(
        getMovementDialog(),
    ).getByRole('textbox', {
        name: /^Cantidad \(/,
    })
}

function getMovementReasonSelect() {
    return within(
        getMovementDialog(),
    ).getByRole('combobox', {
        name: 'Motivo del movimiento',
    })
}

async function selectMovementReason(
    user: TestUser,
    reason:
        | 'manual'
        | 'purchase'
        | 'consumption'
        | 'adjustment',
) {
    await user.selectOptions(
        getMovementReasonSelect(),
        reason,
    )
}

function getQuickQuantityButton(
    quantity: number | 'Máx.',
) {
    const group = within(
        getMovementDialog(),
    ).getByRole('group', {
        name: 'Cantidades rápidas',
    })

    return within(group).getByRole('button', {
        name: String(quantity),
    })
}

function getMovementSubmitButton() {
    return within(
        getMovementDialog(),
    ).getByRole('button', {
        name: 'Confirmar movimiento',
    })
}

/* =========================================
   BLOCK D.2.1
   MOVEMENT FORM INITIALIZATION
   4 TESTS
   ========================================= */

describe('InventoryPage movement form initialization', () => {
    it('should open the movement dialog from the product operations menu', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        expect(
            getMovementDialog(),
        ).toBeInTheDocument()

        expect(
            within(
                getMovementDialog(),
            ).getByText(
                'Actualiza las existencias de tu despensa.',
            ),
        ).toBeInTheDocument()
    })

    it('should display the selected product and its available stock', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(
            user,
            MILK_PRODUCT_NAME,
        )

        const dialog = within(
            getMovementDialog(),
        )

        expect(
            dialog.getByText(
                MILK_PRODUCT_NAME,
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            dialog.getByText(
                'Lácteos · Nevera',
            ),
        ).toBeInTheDocument()

        expect(
            dialog.getByText('Disponible'),
        ).toBeInTheDocument()

        expect(
            dialog.getAllByText('1 L', {
                exact: true,
            }).length,
        ).toBeGreaterThan(0)
    })

    it('should initialize the form with an incoming manual movement of one unit', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        expect(
            getMovementDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getMovementDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('1')

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('manual')

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()
    })

    it('should not modify shared state when opening the movement form', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})

/* =========================================
   BLOCK D.2.1
   MOVEMENT DIRECTION
   2 TESTS
   ========================================= */

describe('InventoryPage movement direction configuration', () => {
    it('should allow selecting an outgoing movement', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        expect(
            getMovementDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getMovementDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('1')
    })

    it('should allow returning to an incoming movement without losing the quantity', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await user.click(
            getQuickQuantityButton(5),
        )

        await selectMovementDirection(
            user,
            'out',
        )

        await selectMovementDirection(
            user,
            'in',
        )

        expect(
            getMovementDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getMovementDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('5')

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()
    })
})

/* =========================================
   BLOCK D.2.1
   MOVEMENT REASON CONFIGURATION
   5 TESTS
   ========================================= */

describe('InventoryPage movement reason configuration', () => {
    it('should expose only the allowed reasons for incoming movements', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        const options = within(
            getMovementReasonSelect(),
        ).getAllByRole('option')

        expect(options).toHaveLength(3)

        expect(
            options.map(
                (option) =>
                    option.getAttribute('value'),
            ),
        ).toEqual([
            'manual',
            'purchase',
            'adjustment',
        ])

        expect(
            within(
                getMovementReasonSelect(),
            ).queryByRole('option', {
                name: 'Consumo',
            }),
        ).not.toBeInTheDocument()
    })

    it('should expose only the allowed reasons for outgoing movements', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        const options = within(
            getMovementReasonSelect(),
        ).getAllByRole('option')

        expect(options).toHaveLength(3)

        expect(
            options.map(
                (option) =>
                    option.getAttribute('value'),
            ),
        ).toEqual([
            'manual',
            'consumption',
            'adjustment',
        ])

        expect(
            within(
                getMovementReasonSelect(),
            ).queryByRole('option', {
                name: 'Compra',
            }),
        ).not.toBeInTheDocument()
    })

    it('should reset purchase to manual when changing to an outgoing movement', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await selectMovementReason(
            user,
            'purchase',
        )

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('purchase')

        await selectMovementDirection(
            user,
            'out',
        )

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('manual')
    })

    it('should reset consumption to manual when changing to an incoming movement', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('consumption')

        await selectMovementDirection(
            user,
            'in',
        )

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('manual')
    })

    it('should preserve adjustment when switching between movement directions', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await selectMovementReason(
            user,
            'adjustment',
        )

        await selectMovementDirection(
            user,
            'out',
        )

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('adjustment')

        await selectMovementDirection(
            user,
            'in',
        )

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('adjustment')
    })
})

/* =========================================
   BLOCK D.2.1
   QUICK QUANTITY CONFIGURATION
   5 TESTS
   ========================================= */

describe('InventoryPage movement quick quantities', () => {
    it('should expose all predefined quantities and the maximum action', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        const quantities = [1, 2, 5, 10]

        for (const quantity of quantities) {
            expect(
                getQuickQuantityButton(quantity),
            ).toBeEnabled()
        }

        expect(
            getQuickQuantityButton('Máx.'),
        ).toBeEnabled()

        expect(
            getQuickQuantityButton(1),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it('should update the quantity and selected shortcut when clicking quick quantities', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        const quantities = [2, 5, 10, 1]

        for (const quantity of quantities) {
            await user.click(
                getQuickQuantityButton(quantity),
            )

            expect(
                getMovementQuantityInput(),
            ).toHaveValue(String(quantity))

            expect(
                getQuickQuantityButton(quantity),
            ).toHaveAttribute(
                'aria-pressed',
                'true',
            )

            for (const other of quantities) {
                if (other !== quantity) {
                    expect(
                        getQuickQuantityButton(other),
                    ).toHaveAttribute(
                        'aria-pressed',
                        'false',
                    )
                }
            }
        }
    })

    it('should disable quick quantities exceeding the available outgoing stock', async () => {
        const { user } = renderStockPage(
            createStockFixture(3),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        expect(
            getQuickQuantityButton(1),
        ).toBeEnabled()

        expect(
            getQuickQuantityButton(2),
        ).toBeEnabled()

        expect(
            getQuickQuantityButton(5),
        ).toBeDisabled()

        expect(
            getQuickQuantityButton(10),
        ).toBeDisabled()

        expect(
            getQuickQuantityButton('Máx.'),
        ).toBeEnabled()

        await user.click(
            getQuickQuantityButton(5),
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('1')
    })

    it('should select all available stock when using maximum for an outgoing movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(7),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await user.click(
            getQuickQuantityButton('Máx.'),
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('7')

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should select the remaining stock capacity when using maximum for an incoming movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await user.click(
            getQuickQuantityButton('Máx.'),
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue(
            String(MAX_INVENTORY_STOCK - 1),
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})


/* =========================================
   BLOCK D.2.2
   MOVEMENT VALIDATION AND STOCK PREVIEW
   ========================================= */

/* =========================================
   VALIDATION AND PREVIEW HELPERS
   ========================================= */

function getMovementValidationAlert() {
    return within(
        getMovementDialog(),
    ).getByRole('alert')
}

function expectUnavailableMovementResult() {
    expect(
        getMovementPreviewValue('Resultado'),
    ).toHaveTextContent(/^—$/)

    expect(
        getMovementSubmitButton(),
    ).toBeDisabled()
}

/* =========================================
   BLOCK D.2.2
   INVALID MOVEMENT QUANTITIES
   8 TESTS
   ========================================= */

describe('InventoryPage movement quantity validation', () => {
    it('should disable confirmation for an empty quantity without immediately displaying an error', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('')

        expectUnavailableMovementResult()

        expect(
            within(
                getMovementDialog(),
            ).queryByRole('alert'),
        ).not.toBeInTheDocument()

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it.each([
        '0',
        '-1',
        '1.5',
        '1,5',
        'abc',
        '1e3',
    ])(
        'should reject the invalid movement quantity "%s"',
        async (quantity) => {
            const {
                user,
                initialState,
            } = renderStockPage()

            await openMovementDialog(user)

            await changeMovementQuantity(
                user,
                quantity,
            )

            expect(
                getMovementQuantityInput(),
            ).toHaveValue(quantity)

            expectUnavailableMovementResult()

            expect(
                getMovementValidationAlert(),
            ).toHaveTextContent(
                'Introduce una cantidad entera mayor que cero.',
            )

            expect(
                getMovementPreviewValue(
                    'Movimiento',
                ),
            ).toHaveTextContent(/^—$/)

            await user.click(
                getMovementSubmitButton(),
            )

            expect(
                getHomeDataState(),
            ).toEqual(initialState)

            expect(
                getMovementDialog(),
            ).toBeInTheDocument()
        },
    )

    it('should reject a quantity exceeding the maximum permitted stock delta', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            String(MAX_INVENTORY_STOCK + 1),
        )

        expectUnavailableMovementResult()

        expect(
            getMovementValidationAlert(),
        ).toHaveTextContent(
            'La cantidad supera el máximo permitido.',
        )

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^—$/)

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})

/* =========================================
   BLOCK D.2.2
   QUANTITY NORMALIZATION AND RECOVERY
   3 TESTS
   ========================================= */

describe('InventoryPage movement quantity normalization', () => {
    it('should accept a positive integer with leading zeros', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '005',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('005')

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^\+5 L$/)

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^6 L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should accept a valid integer surrounded by whitespace', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            ' 5 ',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue(' 5 ')

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^\+5 L$/)

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^6 L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should recover from an invalid quantity when a valid quantity is entered', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '-5',
        )

        expectUnavailableMovementResult()

        expect(
            getMovementValidationAlert(),
        ).toBeInTheDocument()

        await changeMovementQuantity(
            user,
            '4',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            within(
                getMovementDialog(),
            ).queryByRole('alert'),
        ).not.toBeInTheDocument()

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^5 L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})

/* =========================================
   BLOCK D.2.2
   MOVEMENT STOCK BOUNDARIES
   4 TESTS
   ========================================= */

describe('InventoryPage movement stock boundaries', () => {
    it('should reject an outgoing quantity exceeding the available stock', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(3),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '4',
        )

        expectUnavailableMovementResult()

        expect(
            getMovementValidationAlert(),
        ).toBeInTheDocument()

        expect(
            getMovementPreviewValue(
                'Actual',
            ),
        ).toHaveTextContent(/^3 L$/)

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^−4 L$/)

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should reject an incoming quantity exceeding the remaining stock capacity', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(
                MAX_INVENTORY_STOCK - 2,
            ),
        )

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '3',
        )

        expectUnavailableMovementResult()

        expect(
            getMovementValidationAlert(),
        ).toBeInTheDocument()

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^\+3 L$/)

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should accept an outgoing quantity equal to all available stock', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '5',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^0 L$/)

        expect(
            within(
                getMovementPreview(),
            ).getByText(
                'Quedará agotado',
            ),
        ).toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should accept an incoming quantity reaching the exact maximum stock value', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(
                MAX_INVENTORY_STOCK - 2,
            ),
        )

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '2',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        const expectedStock =
            new Intl.NumberFormat('es-ES')
                .format(MAX_INVENTORY_STOCK)

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(
            `${expectedStock} L`,
        )

        expect(
            within(
                getMovementDialog(),
            ).queryByRole('alert'),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})

/* =========================================
   BLOCK D.2.2
   RESULTING STOCK PREVIEW
   5 TESTS
   ========================================= */

describe('InventoryPage movement stock preview', () => {
    it('should calculate the incoming stock preview correctly', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        expect(
            getMovementPreviewValue(
                'Actual',
            ),
        ).toHaveTextContent(/^1 L$/)

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^\+5 L$/)

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^6 L$/)

        expect(
            within(
                getMovementPreview(),
            ).getByText(
                'Stock suficiente',
            ),
        ).toBeInTheDocument()

        expect(
            within(
                getMovementPreview(),
            ).getByText(
                'Las existencias alcanzarán el mínimo establecido.',
            ),
        ).toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should calculate the outgoing stock preview correctly', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(8),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '3',
        )

        expect(
            getMovementPreviewValue(
                'Actual',
            ),
        ).toHaveTextContent(/^8 L$/)

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^−3 L$/)

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^5 L$/)

        expect(
            within(
                getMovementPreview(),
            ).getByText(
                'Stock suficiente',
            ),
        ).toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should display the low stock warning and remaining shortage', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '3',
        )

        const preview = within(
            getMovementPreview(),
        )

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^2 L$/)

        expect(
            preview.getByText(
                'Quedará bajo mínimos',
            ),
        ).toBeInTheDocument()

        expect(
            preview.getByText(
                'Faltarán 1 litro para alcanzar el mínimo.',
            ),
        ).toBeInTheDocument()

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should recalculate the preview and validity when changing movement direction', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '2',
        )

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^3 L$/)

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        await selectMovementDirection(
            user,
            'out',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('2')

        expect(
            getMovementPreviewValue(
                'Movimiento',
            ),
        ).toHaveTextContent(/^−2 L$/)

        expectUnavailableMovementResult()

        expect(
            getMovementValidationAlert(),
        ).toBeInTheDocument()

        await selectMovementDirection(
            user,
            'in',
        )

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^3 L$/)

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            within(
                getMovementDialog(),
            ).queryByRole('alert'),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should display the correct preview for a product without a required minimum', async () => {
        const fixture = createStockFixture(2)

        const initialState: HomeDataState = {
            ...fixture,

            homeProducts:
                fixture.homeProducts.map(
                    (item) =>
                        item.productId === MILK_PRODUCT_ID
                            ? {
                                ...item,
                                minStock: 0,
                            }
                            : item,
                ),
        }

        const { user } = renderStockPage(
            initialState,
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '1',
        )

        const preview = within(
            getMovementPreview(),
        )

        expect(
            getMovementPreviewValue(
                'Resultado',
            ),
        ).toHaveTextContent(/^1 L$/)

        expect(
            preview.getByText(
                'Stock suficiente',
            ),
        ).toBeInTheDocument()

        expect(
            preview.getByText(
                'Este producto no tiene un mínimo exigido.',
            ),
        ).toBeInTheDocument()

        expect(
            preview.queryByText(
                'Quedará bajo mínimos',
            ),
        ).not.toBeInTheDocument()

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})


/* =========================================
   BLOCK D.2.2
   MOVEMENT VALIDATION AND PREVIEW
   ========================================= */

/* =========================================
   VALIDATION AND PREVIEW HELPERS
   ========================================= */

async function changeMovementQuantity(
    user: TestUser,
    quantity: string,
) {
    const input = getMovementQuantityInput()

    await user.clear(input)

    if (quantity !== '') {
        await user.type(input, quantity)
    }
}

function getMovementPreview() {
    return within(
        getMovementDialog(),
    ).getByRole('region', {
        name: 'Previsión de existencias',
    })
}

function getMovementPreviewValue(
    label: 'Actual' | 'Movimiento' | 'Resultado',
) {
    const term = within(
        getMovementPreview(),
    ).getByText(label, {
        exact: true,
        selector: 'dt',
    })

    const value = term.nextElementSibling

    if (!value || value.tagName !== 'DD') {
        throw new Error(
            `Preview value not found: ${label}`,
        )
    }

    return value
}

function getMovementCancelButton() {
    return within(
        getMovementDialog(),
    ).getByRole('button', {
        name: 'Cancelar',
    })
}

/* =========================================
   BLOCK D.2.2
   QUANTITY VALIDATION
   8 TESTS
   ========================================= */

describe('InventoryPage movement quantity validation', () => {
    it.each([
        ['empty quantity', ''],
        ['zero quantity', '0'],
        ['negative quantity', '-1'],
        ['decimal quantity', '1.5'],
        ['decimal comma quantity', '1,5'],
        ['alphabetic quantity', 'abc'],
        ['scientific notation', '1e3'],
        ['quantity above integer limit', '2147483648'],
    ])(
        'should reject %s without modifying shared state',
        async (_description, quantity) => {
            const {
                user,
                initialState,
            } = renderStockPage()

            await openMovementDialog(user)

            await changeMovementQuantity(
                user,
                quantity,
            )

            expect(
                getMovementSubmitButton(),
            ).toBeDisabled()

            await user.click(
                getMovementSubmitButton(),
            )

            expect(
                getMovementDialog(),
            ).toBeInTheDocument()

            expect(
                getHomeDataState(),
            ).toEqual(initialState)

            expect(
                getNewMovements(initialState),
            ).toHaveLength(0)
        },
    )
})

/* =========================================
   BLOCK D.2.2
   MOVEMENT STOCK BOUNDARIES
   5 TESTS
   ========================================= */

describe('InventoryPage movement stock boundaries', () => {
    it('should reject an outgoing quantity greater than available stock', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '6',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeDisabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should allow an outgoing quantity equal to available stock', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '5',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^0\s*L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should prevent outgoing movements when available stock is zero', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(0),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeDisabled()

        for (const quantity of [1, 2, 5, 10]) {
            expect(
                getQuickQuantityButton(quantity),
            ).toBeDisabled()
        }

        expect(
            getQuickQuantityButton('Máx.'),
        ).toBeDisabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should reject incoming movements exceeding the maximum stock capacity', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(
                MAX_INVENTORY_STOCK - 2,
            ),
        )

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '3',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeDisabled()

        expect(
            getQuickQuantityButton(5),
        ).toBeDisabled()

        expect(
            getQuickQuantityButton(10),
        ).toBeDisabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should allow reaching the exact maximum stock capacity', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(
                MAX_INVENTORY_STOCK - 2,
            ),
        )

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '2',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(
            `${new Intl.NumberFormat('es-ES').format(
                MAX_INVENTORY_STOCK,
            )} L`,
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})

/* =========================================
   BLOCK D.2.2
   STOCK MOVEMENT PREVIEW
   5 TESTS
   ========================================= */

describe('InventoryPage movement stock preview', () => {
    it('should calculate the resulting stock for an incoming movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        expect(
            getMovementPreviewValue('Actual'),
        ).toHaveTextContent(/^1\s*L$/)

        expect(
            getMovementPreviewValue('Movimiento'),
        ).toHaveTextContent(/^\+\s*5\s*L$/)

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^6\s*L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should calculate the resulting stock for an outgoing movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '2',
        )

        expect(
            getMovementPreviewValue('Actual'),
        ).toHaveTextContent(/^5\s*L$/)

        expect(
            getMovementPreviewValue('Movimiento'),
        ).toHaveTextContent(/^[-−]\s*2\s*L$/)

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^3\s*L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should preview an empty stock status when consuming all available stock', async () => {
        const { user } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '5',
        )

        expect(
            within(
                getMovementPreview(),
            ).getByText(
                'Quedará agotado',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^0\s*L$/)

        expect(
            getInventoryProduct().stock,
        ).toBe(5)
    })

    it('should preview a low stock status when resulting stock is below the minimum', async () => {
        const { user } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '3',
        )

        expect(
            within(
                getMovementPreview(),
            ).getByText(
                'Quedará bajo mínimos',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^2\s*L$/)

        expect(
            getInventoryProduct().stock,
        ).toBe(5)
    })

    it('should preview sufficient stock when reaching the minimum requirement', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '2',
        )

        expect(
            within(
                getMovementPreview(),
            ).getByText(
                'Stock suficiente',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^3\s*L$/)

        expect(
            getInventoryProduct().stock,
        ).toBe(1)
    })
})

/* =========================================
   BLOCK D.2.2
   VALIDATION RECOVERY AND INTEGRITY
   2 TESTS
   ========================================= */

describe('InventoryPage movement validation recovery', () => {
    it('should recover a valid preview after correcting an invalid quantity', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '10',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeDisabled()

        await changeMovementQuantity(
            user,
            '2',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^3\s*L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)
    })

    it('should preserve the complete shared state after multiple previews and cancellation', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '10',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^15\s*L$/)

        await selectMovementDirection(
            user,
            'out',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeDisabled()

        await changeMovementQuantity(
            user,
            '4',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^1\s*L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        await user.click(
            getMovementCancelButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)
    })
})


/* =========================================
   BLOCK D.2.3
   MOVEMENT CONFIRMATION AND INTEGRITY
   ========================================= */

/* =========================================
   INCOMING MOVEMENT CONFIRMATION
   3 TESTS
   ========================================= */

describe('InventoryPage incoming movement confirmation', () => {
    it.each([
        ['manual', '2', 3],
        ['purchase', '5', 6],
        ['adjustment', '3', 4],
    ] as const)(
        'should confirm an incoming %s movement',
        async (reason, quantity, expectedStock) => {
            const {
                user,
                initialState,
            } = renderStockPage()

            const original =
                getInventoryProduct()

            await openMovementDialog(user)

            await selectMovementDirection(
                user,
                'in',
            )

            await changeMovementQuantity(
                user,
                quantity,
            )

            await selectMovementReason(
                user,
                reason,
            )

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            expect(
                getHomeDataState(),
            ).toEqual(initialState)

            await user.click(
                getMovementSubmitButton(),
            )

            expect(
                screen.queryByRole('dialog'),
            ).not.toBeInTheDocument()

            expect(
                getInventoryProduct().stock,
            ).toBe(expectedStock)

            const movements =
                getNewMovements(initialState)

            expect(movements).toHaveLength(1)

            expect(movements[0]).toMatchObject({
                homeProductId: original.id,
                delta: Number(quantity),
                stockAfter: expectedStock,
                reason,
                userId: null,
            })
        },
    )
})

/* =========================================
   OUTGOING MOVEMENT CONFIRMATION
   3 TESTS
   ========================================= */

describe('InventoryPage outgoing movement confirmation', () => {
    it.each([
        ['manual', '2', 3],
        ['consumption', '5', 0],
        ['adjustment', '3', 2],
    ] as const)(
        'should confirm an outgoing %s movement',
        async (reason, quantity, expectedStock) => {
            const {
                user,
                initialState,
            } = renderStockPage(
                createStockFixture(5),
            )

            const original =
                getInventoryProduct()

            await openMovementDialog(user)

            await selectMovementDirection(
                user,
                'out',
            )

            await changeMovementQuantity(
                user,
                quantity,
            )

            await selectMovementReason(
                user,
                reason,
            )

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            expect(
                getHomeDataState(),
            ).toEqual(initialState)

            await user.click(
                getMovementSubmitButton(),
            )

            expect(
                screen.queryByRole('dialog'),
            ).not.toBeInTheDocument()

            expect(
                getInventoryProduct().stock,
            ).toBe(expectedStock)

            const movements =
                getNewMovements(initialState)

            expect(movements).toHaveLength(1)

            expect(movements[0]).toMatchObject({
                homeProductId: original.id,
                delta: -Number(quantity),
                stockAfter: expectedStock,
                reason,
                userId: null,
            })
        },
    )
})

/* =========================================
   MOVEMENT REGISTRATION AND TRACEABILITY
   4 TESTS
   ========================================= */

describe('InventoryPage confirmed movement traceability', () => {
    it('should register exactly one movement for a confirmed quantity', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '10',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const state = getHomeDataState()

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        expect(
            state.stockMovements,
        ).toHaveLength(
            initialState.stockMovements.length + 1,
        )

        expect(movements[0]).toMatchObject({
            delta: 10,
            stockAfter: 11,
            reason: 'purchase',
        })

        expect(
            getInventoryProduct().stock,
        ).toBe(11)
    })

    it('should register a unique identifier and consistent timestamps', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '4',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        const before = Date.now()

        await user.click(
            getMovementSubmitButton(),
        )

        const after = Date.now()

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        const product =
            getInventoryProduct()

        expect(movement.id).not.toBe('')

        expect(
            initialState.stockMovements.some(
                (item) =>
                    item.id === movement.id,
            ),
        ).toBe(false)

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

        expect(product.updatedAt).toBe(
            movement.createdAt,
        )

        expect(movement.homeProductId).toBe(
            product.id,
        )
    })

    it('should preserve previous movements after confirming a new movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '2',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const state = getHomeDataState()

        const originalIds = new Set(
            initialState.stockMovements.map(
                (movement) => movement.id,
            ),
        )

        const preservedMovements =
            state.stockMovements.filter(
                (movement) =>
                    originalIds.has(movement.id),
            )

        expect(preservedMovements).toEqual(
            initialState.stockMovements,
        )

        expect(
            getNewMovements(initialState),
        ).toHaveLength(1)

        expect(
            getInventoryProduct().stock,
        ).toBe(3)
    })

    it('should register the latest stock balance for consecutive confirmed movements', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        const original =
            getInventoryProduct()

        // First movement: purchase +5.

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getInventoryProduct().stock,
        ).toBe(6)

        // Second movement: consumption -2.

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '2',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getInventoryProduct().stock,
        ).toBe(4)

        // Third movement: adjustment +3.

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '3',
        )

        await selectMovementReason(
            user,
            'adjustment',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getInventoryProduct().stock,
        ).toBe(7)

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(3)

        expect(movements).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    homeProductId: original.id,
                    delta: 5,
                    stockAfter: 6,
                    reason: 'purchase',
                }),
                expect.objectContaining({
                    homeProductId: original.id,
                    delta: -2,
                    stockAfter: 4,
                    reason: 'consumption',
                }),
                expect.objectContaining({
                    homeProductId: original.id,
                    delta: 3,
                    stockAfter: 7,
                    reason: 'adjustment',
                }),
            ]),
        )

        const netChange = movements.reduce(
            (total, movement) =>
                total + movement.delta,
            0,
        )

        expect(netChange).toBe(6)

        expect(
            original.stock + netChange,
        ).toBe(
            getInventoryProduct().stock,
        )

        expect(
            new Set(
                movements.map(
                    (movement) => movement.id,
                ),
            ).size,
        ).toBe(3)
    })
})

/* =========================================
   USER INTERFACE SYNCHRONIZATION
   3 TESTS
   ========================================= */

describe('InventoryPage confirmed movement interface', () => {
    it('should update the stock card after confirming an incoming movement', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        expect(
            getStockProgress(),
        ).toHaveAttribute(
            'aria-valuetext',
            'Stock actual: 6 litros. Mínimo: 3 litros.',
        )

        expect(
            getIncreaseButton(),
        ).toBeEnabled()

        expect(
            getDecreaseButton(),
        ).toBeEnabled()

        expect(
            getInventoryProduct().stock,
        ).toBe(6)
    })

    it('should disable quick stock decrease after consuming all available stock', async () => {
        const { user } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        await user.click(
            getQuickQuantityButton('Máx.'),
        )

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getInventoryProduct().stock,
        ).toBe(0)

        expect(
            getDecreaseButton(),
        ).toBeDisabled()

        expect(
            getIncreaseButton(),
        ).toBeEnabled()

        expect(
            getStockProgress(),
        ).toHaveAttribute(
            'aria-valuetext',
            'Stock actual: 0 litros. Mínimo: 3 litros.',
        )
    })

    it('should reopen the movement form with updated stock and default configuration', async () => {
        const { user } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        expect(
            getInventoryProduct().stock,
        ).toBe(6)

        await openMovementDialog(user)

        expect(
            getMovementDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getMovementQuantityInput(),
        ).toHaveValue('1')

        expect(
            getMovementReasonSelect(),
        ).toHaveValue('manual')

        expect(
            getMovementPreviewValue('Actual'),
        ).toHaveTextContent(/^6\s*L$/)

        expect(
            getMovementPreviewValue('Resultado'),
        ).toHaveTextContent(/^7\s*L$/)

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()
    })
})

/* =========================================
   CANCELLATION AND SHARED STATE INTEGRITY
   3 TESTS
   ========================================= */

describe('InventoryPage confirmed movement integrity', () => {
    it('should preserve a confirmed movement when cancelling a subsequent operation', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        // Confirm the first movement.

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const confirmedState =
            getHomeDataState()

        expect(
            getInventoryProduct().stock,
        ).toBe(6)

        // Prepare and cancel a second movement.

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '4',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        expect(
            getMovementSubmitButton(),
        ).toBeEnabled()

        await user.click(
            getMovementCancelButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(confirmedState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(1)

        expect(
            getInventoryProduct().stock,
        ).toBe(6)
    })

    it('should preserve product configuration and unrelated inventory records', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        const original =
            getInventoryProduct()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const state = getHomeDataState()

        const updated =
            getInventoryProduct()

        expect(updated).toMatchObject({
            id: original.id,
            homeId: original.homeId,
            productId: original.productId,
            minStock: original.minStock,
            location: original.location,
            createdBy: original.createdBy,
            stock: 6,
        })

        expect(
            state.homeProducts,
        ).toHaveLength(
            initialState.homeProducts.length,
        )

        expect(
            state.homeProducts.filter(
                (item) =>
                    item.id !== original.id,
            ),
        ).toEqual(
            initialState.homeProducts.filter(
                (item) =>
                    item.id !== original.id,
            ),
        )

        expect(
            state.stockMovements.filter(
                (movement) =>
                    movement.homeProductId !== original.id,
            ),
        ).toEqual(
            initialState.stockMovements.filter(
                (movement) =>
                    movement.homeProductId !== original.id,
            ),
        )
    })

    it('should preserve catalog, shopping data and purchase application records after confirming a purchase movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const state = getHomeDataState()

        expect(
            getInventoryProduct().stock,
        ).toBe(6)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(1)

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


/* =========================================
   BLOCK D.3.1
   STOCK HISTORY OPENING AND RENDERING
   ========================================= */

/* =========================================
   STOCK HISTORY HELPERS
   ========================================= */

function getHistoryDialog() {
    return screen.getByRole('dialog', {
        name: 'Historial de movimientos',
    })
}

async function openHistoryDialog(
    user: TestUser,
    productName = MILK_PRODUCT_NAME,
) {
    const card = getProductCard(productName)

    await user.click(
        within(card).getByRole('button', {
            name: `Opciones de ${productName}`,
        }),
    )

    const operations = within(card).getByRole(
        'group',
        {
            name: `Operaciones de ${productName}`,
        },
    )

    await user.click(
        within(operations).getByRole('button', {
            name: 'Ver historial',
        }),
    )

    return getHistoryDialog()
}

function getHistoryRegion(
    productName = MILK_PRODUCT_NAME,
) {
    return within(
        getHistoryDialog(),
    ).getByRole('region', {
        name: productName,
    })
}

function getHistoryList() {
    return within(
        getHistoryDialog(),
    ).getByRole('list', {
        name: 'Historial cronológico de existencias',
    })
}

function getHistoryRows() {
    return within(
        getHistoryList(),
    ).getAllByRole('listitem')
}

function getHistoryCount() {
    return within(
        getHistoryDialog(),
    ).getByRole('status')
}

function getHistoryCloseButton() {
    return within(
        getHistoryDialog(),
    ).getByRole('button', {
        name: 'Cerrar historial',
    })
}

function getHistoryDefinition(
    container: HTMLElement,
    label: string,
) {
    const term = within(container).getByText(
        (_content, element) =>
            element?.tagName === 'DT' &&
            element.textContent?.trim() === label,
    );

    const definition = term.nextElementSibling;

    if (!(definition instanceof HTMLElement)) {
        throw new Error(
            `Definition not found for "${label}".`,
        );
    }

    if (definition.tagName !== 'DD') {
        throw new Error(
            `Invalid definition element for "${label}".`,
        );
    }

    return definition;
}

/* =========================================
   HISTORY OPENING AND PRODUCT IDENTITY
   4 TESTS
   ========================================= */

describe('InventoryPage history opening', () => {
    it('should open the stock history from the product contextual menu', async () => {
        const { user } = renderStockPage()

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        await openHistoryDialog(user)

        expect(
            getHistoryDialog(),
        ).toBeInTheDocument()

        expect(
            getHistoryDialog(),
        ).toHaveAccessibleName(
            'Historial de movimientos',
        )
    })

    it('should display the selected product identity', async () => {
        const { user } = renderStockPage()

        await openHistoryDialog(user)

        const region = getHistoryRegion()

        expect(region).toBeInTheDocument()

        expect(
            within(region).getByRole('heading', {
                name: MILK_PRODUCT_NAME,
                level: 3,
            }),
        ).toBeInTheDocument()
    })

    it('should display the category and storage location of the selected product', async () => {
        const { user } = renderStockPage()

        await openHistoryDialog(user)

        expect(
            within(
                getHistoryRegion(),
            ).getByText('Lácteos · Nevera', {
                exact: true,
            }),
        ).toBeInTheDocument()
    })

    it('should display the current stock of the selected product', async () => {
        const { user } = renderStockPage(
            createStockFixture(5),
        )

        await openHistoryDialog(user)

        const currentLabel = within(
            getHistoryRegion(),
        ).getByText('Existencias actuales', {
            exact: true,
        })

        const currentValue =
            currentLabel.nextElementSibling

        expect(currentValue).not.toBeNull()

        expect(currentValue).toHaveTextContent(
            /^5\s*L$/,
        )

        expect(
            getInventoryProduct().stock,
        ).toBe(5)
    })
})

/* =========================================
   INITIAL MOVEMENT RENDERING
   4 TESTS
   ========================================= */

describe('InventoryPage history initial rendering', () => {
    it('should render the initial movement in the chronological history list', async () => {
        const { user } = renderStockPage()

        await openHistoryDialog(user)

        expect(
            within(
                getHistoryRegion(),
            ).getByRole('heading', {
                name: 'Movimientos registrados',
                level: 4,
            }),
        ).toBeInTheDocument()

        expect(
            getHistoryList(),
        ).toBeInTheDocument()

        const rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        expect(
            within(rows[0]!).getByText(
                'Stock inicial',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 1$/)
    })

    it('should display the signed quantity of the initial movement', async () => {
        const { user } = renderStockPage()

        await openHistoryDialog(user)

        const rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        expect(
            within(rows[0]!).getByText(
                /^\+\s*1\s*L$/,
            ),
        ).toBeInTheDocument()
    })

    it('should display the resulting stock of the initial movement', async () => {
        const { user } = renderStockPage()

        await openHistoryDialog(user)

        const rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        expect(
            getHistoryDefinition(
                rows[0]!,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^1\s*L$/)
    })

    it('should display the movement timestamp and unregistered user information', async () => {
        const { user } = renderStockPage()

        const initialMovement =
            getProductMovements()[0]

        expect(initialMovement).toBeDefined()

        await openHistoryDialog(user)

        const rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        const row = rows[0]!

        const time = row.querySelector('time')

        expect(time).toBeInTheDocument()

        expect(time).toHaveAttribute(
            'datetime',
            initialMovement!.createdAt,
        )

        expect(time?.textContent?.trim())
            .not.toBe('')

        expect(time).not.toHaveTextContent(
            'Fecha no disponible',
        )

        expect(
            within(row).getByText(
                'Usuario no registrado',
                { exact: true },
            ),
        ).toBeInTheDocument()
    })
})

/* =========================================
   HISTORY PRODUCT ISOLATION
   2 TESTS
   ========================================= */

describe('InventoryPage history product isolation', () => {
    it('should display only movements belonging to the selected inventory product', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        // Register a movement for another product.

        await increaseStock(
            user,
            EGGS_PRODUCT_NAME,
        )

        expect(
            getNewMovements(initialState),
        ).toHaveLength(1)

        expect(
            getProductMovements(
                EGGS_PRODUCT_ID,
            ),
        ).toHaveLength(2)

        // Open the milk history.

        await openHistoryDialog(
            user,
            MILK_PRODUCT_NAME,
        )

        const rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 1$/)

        expect(
            within(rows[0]!).getByText(
                'Stock inicial',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).queryByText(
                'Movimiento manual',
                { exact: true },
            ),
        ).not.toBeInTheDocument()
    })

    it('should display independent histories when switching between inventory products', async () => {
        const { user } = renderStockPage()

        await openHistoryDialog(
            user,
            MILK_PRODUCT_NAME,
        )

        expect(
            getHistoryRegion(
                MILK_PRODUCT_NAME,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                getHistoryRows()[0]!,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^1\s*L$/)

        await user.click(
            getHistoryCloseButton(),
        )

        await openHistoryDialog(
            user,
            EGGS_PRODUCT_NAME,
        )

        expect(
            getHistoryRegion(
                EGGS_PRODUCT_NAME,
            ),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryDialog(),
            ).queryByRole('region', {
                name: MILK_PRODUCT_NAME,
            }),
        ).not.toBeInTheDocument()

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryDefinition(
                getHistoryRows()[0]!,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^2\s*ud\.$/)
    })
})

/* =========================================
   HISTORY CLOSING AND STATE PRESERVATION
   2 TESTS
   ========================================= */

describe('InventoryPage history closing and preservation', () => {
    it('should close the history and preserve the inventory page', async () => {
        const { user } = renderStockPage()

        await openHistoryDialog(user)

        expect(
            getHistoryCloseButton(),
        ).toBeEnabled()

        await user.click(
            getHistoryCloseButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        expect(
            screen.getByRole('heading', {
                name: 'Mi despensa',
            }),
        ).toBeInTheDocument()

        expect(
            getProductCard(),
        ).toBeInTheDocument()

        expect(
            getInventoryProduct().stock,
        ).toBe(1)
    })

    it('should preserve the complete shared state when consulting the read-only history', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openHistoryDialog(user)

        expect(
            within(
                getHistoryRegion(),
            ).getByText(
                'Historial de solo lectura',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryRegion(),
            ).getByText(
                'Los movimientos registrados no se modifican desde esta pantalla.',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        await user.click(
            getHistoryCloseButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        await openHistoryDialog(
            user,
            EGGS_PRODUCT_NAME,
        )

        await user.click(
            getHistoryCloseButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)
    })
})


/* =========================================
   BLOCK D.3.2
   STOCK HISTORY SUMMARY AND FILTERS
   ========================================= */

/* =========================================
   STOCK HISTORY FILTER FIXTURE
   ========================================= */

function createHistoryFilterFixture(): HomeDataState {
    const state = createHomeDataFixture()

    const product = state.homeProducts.find(
        (item) =>
            item.productId === MILK_PRODUCT_ID,
    )

    if (!product) {
        throw new Error(
            'Milk inventory product not found',
        )
    }

    const movements: HomeDataState['stockMovements'] = [
        {
            id: 'history-filter-initial',
            homeProductId: product.id,
            delta: 1,
            stockAfter: 1,
            reason: 'initial',
            userId: null,
            createdAt: '2026-12-01T10:00:00.000Z',
        },
        {
            id: 'history-filter-purchase',
            homeProductId: product.id,
            delta: 5,
            stockAfter: 6,
            reason: 'purchase',
            userId: null,
            createdAt: '2026-12-02T10:00:00.000Z',
        },
        {
            id: 'history-filter-consumption',
            homeProductId: product.id,
            delta: -2,
            stockAfter: 4,
            reason: 'consumption',
            userId: null,
            createdAt: '2026-12-03T10:00:00.000Z',
        },
        {
            id: 'history-filter-adjustment-in',
            homeProductId: product.id,
            delta: 3,
            stockAfter: 7,
            reason: 'adjustment',
            userId: null,
            createdAt: '2026-12-04T10:00:00.000Z',
        },
        {
            id: 'history-filter-manual',
            homeProductId: product.id,
            delta: -1,
            stockAfter: 6,
            reason: 'manual',
            userId: null,
            createdAt: '2026-12-05T10:00:00.000Z',
        },
        {
            id: 'history-filter-adjustment-out',
            homeProductId: product.id,
            delta: -2,
            stockAfter: 4,
            reason: 'adjustment',
            userId: null,
            createdAt: '2026-12-06T10:00:00.000Z',
        },
    ]

    return {
        ...state,

        homeProducts: state.homeProducts.map(
            (item) =>
                item.id === product.id
                    ? {
                        ...item,
                        stock: 4,
                        updatedAt:
                            '2026-12-06T10:00:00.000Z',
                    }
                    : item,
        ),

        stockMovements: [
            ...state.stockMovements.filter(
                (movement) =>
                    movement.homeProductId !== product.id,
            ),
            ...movements,
        ],
    }
}

/* =========================================
   STOCK HISTORY FILTER HELPERS
   ========================================= */

function getHistoryDirectionGroup() {
    return within(
        getHistoryDialog(),
    ).getByRole('group', {
        name: 'Dirección del movimiento',
    })
}

function getHistoryDirectionButton(
    direction: 'all' | 'in' | 'out',
) {
    const labels = {
        all: 'Todos',
        in: 'Entradas',
        out: 'Salidas',
    }

    return within(
        getHistoryDirectionGroup(),
    ).getByRole('button', {
        name: labels[direction],
    })
}

async function selectHistoryDirection(
    user: TestUser,
    direction: 'all' | 'in' | 'out',
) {
    await user.click(
        getHistoryDirectionButton(direction),
    )
}

function getHistoryReasonSelect() {
    return within(
        getHistoryDialog(),
    ).getByRole('combobox', {
        name: 'Motivo del movimiento',
    })
}

async function selectHistoryReason(
    user: TestUser,
    reason:
        | 'all'
        | 'initial'
        | 'manual'
        | 'purchase'
        | 'consumption'
        | 'adjustment',
) {
    await user.selectOptions(
        getHistoryReasonSelect(),
        reason,
    )
}

function getHistoryClearFiltersButton() {
    return within(
        getHistoryDialog(),
    ).getByRole('button', {
        name: 'Limpiar filtros',
    })
}

function getHistorySummaryMetric(
    label: 'Entradas' | 'Salidas' | 'Movimientos',
) {
    return getHistoryDefinition(
        getHistoryRegion(),
        label,
    )
}

/* =========================================
   STOCK HISTORY SUMMARY
   3 TESTS
   ========================================= */

describe('InventoryPage history summary', () => {
    it('should calculate the total incoming stock quantity', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(
            /^\+\s*9\s*L$/,
        )
    })

    it('should calculate the total outgoing stock quantity', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(
            /^−\s*5\s*L$/,
        )
    })

    it('should display the complete movement count and current stock', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent(/^6$/)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^6 de 6$/)

        expect(
            getHistoryRows(),
        ).toHaveLength(6)

        const currentLabel = within(
            getHistoryRegion(),
        ).getByText('Existencias actuales', {
            exact: true,
        })

        expect(
            currentLabel.nextElementSibling,
        ).toHaveTextContent(/^4\s*L$/)

        expect(
            getInventoryProduct().stock,
        ).toBe(4)
    })
})

/* =========================================
   STOCK HISTORY DIRECTION FILTERS
   3 TESTS
   ========================================= */

describe('InventoryPage history direction filters', () => {
    it('should display all movements with the default filter configuration', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        expect(
            getHistoryDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('all')

        expect(
            getHistoryRows(),
        ).toHaveLength(6)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^6 de 6$/)

        expect(
            within(
                getHistoryDialog(),
            ).queryByRole('button', {
                name: 'Limpiar filtros',
            }),
        ).not.toBeInTheDocument()
    })

    it('should display only incoming movements when filtering entries', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await selectHistoryDirection(
            user,
            'in',
        )

        expect(
            getHistoryDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        const rows = getHistoryRows()

        expect(rows).toHaveLength(3)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^3 de 6$/)

        for (const row of rows) {
            expect(
                within(row).getByText(
                    /^\+\s*\d+\s*L$/,
                ),
            ).toBeInTheDocument()
        }

        expect(
            within(
                getHistoryList(),
            ).getByText('Stock inicial', {
                exact: true,
            }),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).getByText('Compra', {
                exact: true,
            }),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).queryByText('Consumo', {
                exact: true,
            }),
        ).not.toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).queryByText('Movimiento manual', {
                exact: true,
            }),
        ).not.toBeInTheDocument()
    })

    it('should display only outgoing movements when filtering exits', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await selectHistoryDirection(
            user,
            'out',
        )

        expect(
            getHistoryDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        const rows = getHistoryRows()

        expect(rows).toHaveLength(3)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^3 de 6$/)

        for (const row of rows) {
            expect(
                within(row).getByText(
                    /^−\s*\d+\s*L$/,
                ),
            ).toBeInTheDocument()
        }

        expect(
            within(
                getHistoryList(),
            ).getByText('Consumo', {
                exact: true,
            }),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).getByText('Movimiento manual', {
                exact: true,
            }),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).queryByText('Compra', {
                exact: true,
            }),
        ).not.toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).queryByText('Stock inicial', {
                exact: true,
            }),
        ).not.toBeInTheDocument()
    })
})

/* =========================================
   STOCK HISTORY REASON FILTERS
   3 TESTS
   ========================================= */

describe('InventoryPage history reason filters', () => {
    it('should provide all supported movement reason options', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        const select =
            getHistoryReasonSelect()

        const options = within(
            select,
        ).getAllByRole('option')

        expect(options).toHaveLength(6)

        expect(
            options.map(
                (option) =>
                    (option as HTMLOptionElement).value,
            ),
        ).toEqual([
            'all',
            'initial',
            'manual',
            'purchase',
            'consumption',
            'adjustment',
        ])

        expect(
            options.map(
                (option) =>
                    option.textContent?.trim(),
            ),
        ).toEqual([
            'Todos los motivos',
            'Stock inicial',
            'Movimiento manual',
            'Compra',
            'Consumo',
            'Ajuste de existencias',
        ])
    })

    it('should display only purchase movements when filtering by purchase reason', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await selectHistoryReason(
            user,
            'purchase',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('purchase')

        const rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 6$/)

        expect(
            within(rows[0]!).getByText(
                'Compra',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(rows[0]!).getByText(
                /^\+\s*5\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                rows[0]!,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^6\s*L$/)
    })

    it('should display positive and negative adjustments when filtering by adjustment reason', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await selectHistoryReason(
            user,
            'adjustment',
        )

        const rows = getHistoryRows()

        expect(rows).toHaveLength(2)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^2 de 6$/)

        for (const row of rows) {
            expect(
                within(row).getByText(
                    'Ajuste de existencias',
                    { exact: true },
                ),
            ).toBeInTheDocument()
        }

        expect(
            within(
                getHistoryList(),
            ).getByText(/^\+\s*3\s*L$/),
        ).toBeInTheDocument()

        expect(
            within(
                getHistoryList(),
            ).getByText(/^−\s*2\s*L$/),
        ).toBeInTheDocument()

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })
})

/* =========================================
   STOCK HISTORY COMBINED FILTERS
   1 TEST
   ========================================= */

describe('InventoryPage history combined filters', () => {
    it('should combine direction and reason filters without losing the selected reason', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await selectHistoryReason(
            user,
            'adjustment',
        )

        await selectHistoryDirection(
            user,
            'in',
        )

        let rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 6$/)

        expect(
            within(rows[0]!).getByText(
                'Ajuste de existencias',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(rows[0]!).getByText(
                /^\+\s*3\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                rows[0]!,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^7\s*L$/)

        await selectHistoryDirection(
            user,
            'out',
        )

        rows = getHistoryRows()

        expect(rows).toHaveLength(1)

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('adjustment')

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 6$/)

        expect(
            within(rows[0]!).getByText(
                'Ajuste de existencias',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(rows[0]!).getByText(
                /^−\s*2\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                rows[0]!,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^4\s*L$/)

        await selectHistoryDirection(
            user,
            'all',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('adjustment')

        expect(
            getHistoryRows(),
        ).toHaveLength(2)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^2 de 6$/)
    })
})

/* =========================================
   STOCK HISTORY FILTER RESET
   1 TEST
   ========================================= */

describe('InventoryPage history filter reset', () => {
    it('should restore all movements and default values when clearing combined filters', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await selectHistoryDirection(
            user,
            'in',
        )

        await selectHistoryReason(
            user,
            'purchase',
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 6$/)

        expect(
            getHistoryClearFiltersButton(),
        ).toBeEnabled()

        await user.click(
            getHistoryClearFiltersButton(),
        )

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        expect(
            getHistoryDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('all')

        expect(
            getHistoryRows(),
        ).toHaveLength(6)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^6 de 6$/)

        expect(
            within(
                getHistoryDialog(),
            ).queryByRole('button', {
                name: 'Limpiar filtros',
            }),
        ).not.toBeInTheDocument()
    })
})

/* =========================================
   STOCK HISTORY FILTER INTEGRITY
   1 TEST
   ========================================= */

describe('InventoryPage history filter integrity', () => {
    it('should preserve global history metrics and shared state while filtering movements', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        const originalState =
            getHomeDataState()

        expect(originalState).toEqual(
            initialState,
        )

        await selectHistoryDirection(
            user,
            'out',
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(3)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(
            /^\+\s*9\s*L$/,
        )

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(
            /^−\s*5\s*L$/,
        )

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent(/^6$/)

        expect(
            getHomeDataState(),
        ).toEqual(originalState)

        await selectHistoryReason(
            user,
            'consumption',
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 6$/)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(
            /^\+\s*9\s*L$/,
        )

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(
            /^−\s*5\s*L$/,
        )

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent(/^6$/)

        expect(
            getHomeDataState(),
        ).toEqual(originalState)

        await user.click(
            getHistoryClearFiltersButton(),
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(6)

        expect(
            getHomeDataState(),
        ).toEqual(originalState)

        await user.click(
            getHistoryCloseButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(originalState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)

        expect(
            getInventoryProduct().stock,
        ).toBe(4)
    })
})

/* =========================================
   BLOCK D.3.3
   STOCK HISTORY SYNCHRONIZATION
   ========================================= */

/* =========================================
   HISTORY SYNCHRONIZATION HELPERS
   ========================================= */

function getHistoryRowByTimestamp(
    timestamp: string,
) {
    const matchingRows = getHistoryRows().filter(
        (row) =>
            row
                .querySelector('time')
                ?.getAttribute('datetime') === timestamp,
    )

    if (matchingRows.length !== 1) {
        throw new Error(
            `Expected one history row for timestamp ${timestamp}, found ${matchingRows.length}`,
        )
    }

    return matchingRows[0]!
}

function getHistoryCurrentStock() {
    const label = within(
        getHistoryRegion(),
    ).getByText('Existencias actuales', {
        exact: true,
    })

    const value = label.nextElementSibling

    if (!value) {
        throw new Error(
            'Current history stock not found',
        )
    }

    return value
}

/* =========================================
   QUICK ADJUSTMENT SYNCHRONIZATION
   3 TESTS
   ========================================= */

describe('InventoryPage history quick adjustment synchronization', () => {
    it('should display a new incoming manual movement after increasing stock', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await increaseStock(user)

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        expect(movement.delta).toBe(1)
        expect(movement.stockAfter).toBe(2)
        expect(movement.reason).toBe('manual')

        await openHistoryDialog(user)

        expect(
            getHistoryRows(),
        ).toHaveLength(2)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^2 de 2$/)

        const row = getHistoryRowByTimestamp(
            movement.createdAt,
        )

        expect(
            within(row).getByText(
                'Movimiento manual',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(row).getByText(
                /^\+\s*1\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                row,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^2\s*L$/)
    })

    it('should display a new outgoing manual movement after decreasing stock', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await decreaseStock(user)

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        expect(movement.delta).toBe(-1)
        expect(movement.stockAfter).toBe(4)
        expect(movement.reason).toBe('manual')

        await openHistoryDialog(user)

        const row = getHistoryRowByTimestamp(
            movement.createdAt,
        )

        expect(
            within(row).getByText(
                'Movimiento manual',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(row).getByText(
                /^−\s*1\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                row,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^4\s*L$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^4\s*L$/)
    })

    it('should display the complete history after consecutive quick adjustments', async () => {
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

        expect(
            getInventoryProduct().stock,
        ).toBe(2)

        await openHistoryDialog(user)

        expect(
            getHistoryRows(),
        ).toHaveLength(4)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^4 de 4$/)

        expect(
            within(
                getHistoryList(),
            ).getAllByText(
                'Movimiento manual',
                { exact: true },
            ),
        ).toHaveLength(3)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(/^\+\s*3\s*L$/)

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(/^−\s*1\s*L$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^2\s*L$/)
    })
})

/* =========================================
   FORM MOVEMENT SYNCHRONIZATION
   4 TESTS
   ========================================= */

describe('InventoryPage history form synchronization', () => {
    it('should display a confirmed purchase movement in the history', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        expect(movement.reason).toBe('purchase')
        expect(movement.delta).toBe(5)
        expect(movement.stockAfter).toBe(6)

        await openHistoryDialog(user)

        const row = getHistoryRowByTimestamp(
            movement.createdAt,
        )

        expect(
            within(row).getByText(
                'Compra',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(row).getByText(
                /^\+\s*5\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                row,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^6\s*L$/)
    })

    it('should display a confirmed consumption movement in the history', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '2',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        expect(movement.reason).toBe('consumption')
        expect(movement.delta).toBe(-2)
        expect(movement.stockAfter).toBe(3)

        await openHistoryDialog(user)

        const row = getHistoryRowByTimestamp(
            movement.createdAt,
        )

        expect(
            within(row).getByText(
                'Consumo',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(row).getByText(
                /^−\s*2\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                row,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^3\s*L$/)
    })

    it('should display a confirmed positive adjustment in the history', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '3',
        )

        await selectMovementReason(
            user,
            'adjustment',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        expect(movement.reason).toBe('adjustment')
        expect(movement.delta).toBe(3)
        expect(movement.stockAfter).toBe(4)

        await openHistoryDialog(user)

        const row = getHistoryRowByTimestamp(
            movement.createdAt,
        )

        expect(
            within(row).getByText(
                'Ajuste de existencias',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(row).getByText(
                /^\+\s*3\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                row,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^4\s*L$/)
    })

    it('should display a confirmed negative adjustment in the history', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(5),
        )

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '3',
        )

        await selectMovementReason(
            user,
            'adjustment',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        expect(movement.reason).toBe('adjustment')
        expect(movement.delta).toBe(-3)
        expect(movement.stockAfter).toBe(2)

        await openHistoryDialog(user)

        const row = getHistoryRowByTimestamp(
            movement.createdAt,
        )

        expect(
            within(row).getByText(
                'Ajuste de existencias',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(row).getByText(
                /^−\s*3\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                row,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^2\s*L$/)
    })
})

/* =========================================
   HISTORY ORDER AND TRACEABILITY
   3 TESTS
   ========================================= */

describe('InventoryPage history synchronization traceability', () => {
    it('should display movements in descending chronological order', async () => {
        const state =
            createHistoryFilterFixture()

        // Reverse the source collection to ensure
        // the UI does not rely on insertion order.

        const initialState: HomeDataState = {
            ...state,
            stockMovements: [
                ...state.stockMovements,
            ].reverse(),
        }

        const { user } = renderStockPage(
            initialState,
        )

        await openHistoryDialog(user)

        const timestamps = getHistoryRows().map(
            (row) =>
                row
                    .querySelector('time')
                    ?.getAttribute('datetime'),
        )

        expect(timestamps).toEqual([
            '2026-12-06T10:00:00.000Z',
            '2026-12-05T10:00:00.000Z',
            '2026-12-04T10:00:00.000Z',
            '2026-12-03T10:00:00.000Z',
            '2026-12-02T10:00:00.000Z',
            '2026-12-01T10:00:00.000Z',
        ])

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should display a newly registered movement before previous historical movements', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await increaseStock(user)

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        await openHistoryDialog(user)

        const rows = getHistoryRows()

        expect(rows).toHaveLength(7)

        expect(
            rows[0]!.querySelector('time'),
        ).toHaveAttribute(
            'datetime',
            movement.createdAt,
        )

        expect(
            within(rows[0]!).getByText(
                'Movimiento manual',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                rows[0]!,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^5\s*L$/)

        expect(
            rows[6]!.querySelector('time'),
        ).toHaveAttribute(
            'datetime',
            '2026-12-01T10:00:00.000Z',
        )
    })

    it('should preserve previous movement details after registering a new movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createHistoryFilterFixture(),
        )

        const previousMovements =
            getProductMovements()

        expect(
            previousMovements,
        ).toHaveLength(6)

        await increaseStock(user)

        const currentMovements =
            getProductMovements()

        expect(
            currentMovements,
        ).toHaveLength(7)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(1)

        await openHistoryDialog(user)

        for (
            const movement of previousMovements
        ) {
            expect(
                currentMovements.find(
                    (item) =>
                        item.id === movement.id,
                ),
            ).toEqual(movement)

            const row = getHistoryRowByTimestamp(
                movement.createdAt,
            )

            expect(
                getHistoryDefinition(
                    row,
                    'Stock resultante',
                ),
            ).toHaveTextContent(
                new RegExp(
                    `^${movement.stockAfter}\\s*L$`,
                ),
            )

            expect(
                row.querySelector('time'),
            ).toHaveAttribute(
                'datetime',
                movement.createdAt,
            )

            expect(
                within(row).getByText(
                    'Usuario no registrado',
                    { exact: true },
                ),
            ).toBeInTheDocument()
        }
    })
})

/* =========================================
   HISTORY SUMMARY AND REOPENING
   2 TESTS
   ========================================= */

describe('InventoryPage history synchronization summary', () => {
    it('should update all history metrics after combined inventory operations', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        // Initial stock: 1 L.
        // Purchase: +5 L.

        await openMovementDialog(user)

        await changeMovementQuantity(
            user,
            '5',
        )

        await selectMovementReason(
            user,
            'purchase',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        // Consumption: -2 L.

        await openMovementDialog(user)

        await selectMovementDirection(
            user,
            'out',
        )

        await changeMovementQuantity(
            user,
            '2',
        )

        await selectMovementReason(
            user,
            'consumption',
        )

        await user.click(
            getMovementSubmitButton(),
        )

        // Quick adjustment: +1 L.

        await increaseStock(user)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(3)

        expect(
            getInventoryProduct().stock,
        ).toBe(5)

        await openHistoryDialog(user)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^5\s*L$/)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(/^\+\s*7\s*L$/)

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(/^−\s*2\s*L$/)

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent(/^4$/)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^4 de 4$/)

        expect(
            getHistoryRows(),
        ).toHaveLength(4)

        await selectHistoryReason(
            user,
            'purchase',
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 4$/)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(/^\+\s*7\s*L$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^5\s*L$/)
    })

    it('should refresh the history after closing it and registering another movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage()

        await openHistoryDialog(user)

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^1\s*L$/)

        await user.click(
            getHistoryCloseButton(),
        )

        await increaseStock(user)

        await openHistoryDialog(user)

        expect(
            getHistoryRows(),
        ).toHaveLength(2)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^2\s*L$/)

        await user.click(
            getHistoryCloseButton(),
        )

        await decreaseStock(user)

        const committedState =
            getHomeDataState()

        await openHistoryDialog(user)

        expect(
            getHistoryRows(),
        ).toHaveLength(3)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^3 de 3$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^1\s*L$/)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(/^\+\s*2\s*L$/)

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(/^−\s*1\s*L$/)

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent(/^3$/)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(2)

        expect(
            getHomeDataState(),
        ).toEqual(committedState)

        await user.click(
            getHistoryCloseButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(committedState)
    })
})


/* =========================================
   BLOCK D.3.4
   STOCK HISTORY EMPTY STATES AND INTEGRITY
   ========================================= */

/* =========================================
   EMPTY HISTORY HELPERS
   ========================================= */

function getHistoryEmptyClearButtons() {
    return within(
        getHistoryDialog(),
    ).getAllByRole('button', {
        name: 'Limpiar filtros',
    })
}

async function applyUnmatchedHistoryFilters(
    user: TestUser,
) {
    await selectHistoryDirection(
        user,
        'out',
    )

    await selectHistoryReason(
        user,
        'purchase',
    )
}

/* =========================================
   EMPTY STOCK HISTORY
   3 TESTS
   ========================================= */

describe('InventoryPage history empty state', () => {
    it('should display the empty history when a product has no registered movements', async () => {
        const { user } = renderStockPage(
            createStockFixture(0),
        )

        expect(
            getProductMovements(),
        ).toHaveLength(0)

        await openHistoryDialog(user)

        const region = getHistoryRegion()

        expect(
            within(region).getByRole('heading', {
                name: 'Todavía no hay movimientos',
                level: 4,
            }),
        ).toBeInTheDocument()

        expect(
            within(region).getByText(
                'Las entradas, salidas y ajustes de este producto aparecerán aquí.',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(region).queryByRole('list', {
                name: 'Historial cronológico de existencias',
            }),
        ).not.toBeInTheDocument()

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^0 de 0$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^0\s*L$/)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(/^0\s*L$/)

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(/^0\s*L$/)

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent(/^0$/)
    })

    it('should hide history filters when there are no registered movements', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(0),
        )

        await openHistoryDialog(user)

        const dialog = getHistoryDialog()

        expect(
            within(dialog).queryByRole('group', {
                name: 'Dirección del movimiento',
            }),
        ).not.toBeInTheDocument()

        expect(
            within(dialog).queryByRole('combobox', {
                name: 'Motivo del movimiento',
            }),
        ).not.toBeInTheDocument()

        expect(
            within(dialog).queryByRole('button', {
                name: 'Limpiar filtros',
            }),
        ).not.toBeInTheDocument()

        expect(
            within(dialog).getByText(
                'Historial de solo lectura',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryCloseButton(),
        ).toBeEnabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should replace the empty history with the first registered movement', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createStockFixture(0),
        )

        await openHistoryDialog(user)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^0 de 0$/)

        await user.click(
            getHistoryCloseButton(),
        )

        await increaseStock(user)

        const movements =
            getNewMovements(initialState)

        expect(movements).toHaveLength(1)

        const movement = movements[0]!

        expect(movement.delta).toBe(1)
        expect(movement.stockAfter).toBe(1)
        expect(movement.reason).toBe('manual')

        await openHistoryDialog(user)

        expect(
            within(
                getHistoryRegion(),
            ).queryByRole('heading', {
                name: 'Todavía no hay movimientos',
            }),
        ).not.toBeInTheDocument()

        expect(
            getHistoryDirectionGroup(),
        ).toBeInTheDocument()

        expect(
            getHistoryReasonSelect(),
        ).toBeInTheDocument()

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 1$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^1\s*L$/)

        const row = getHistoryRowByTimestamp(
            movement.createdAt,
        )

        expect(
            within(row).getByText(
                'Movimiento manual',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(row).getByText(
                /^\+\s*1\s*L$/,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDefinition(
                row,
                'Stock resultante',
            ),
        ).toHaveTextContent(/^1\s*L$/)
    })
})

/* =========================================
   HISTORY FILTERS WITHOUT MATCHES
   2 TESTS
   ========================================= */

describe('InventoryPage history unmatched filters', () => {
    it('should display the no matches state when direction and reason filters are incompatible', async () => {
        const { user } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await applyUnmatchedHistoryFilters(
            user,
        )

        const region = getHistoryRegion()

        expect(
            within(region).getByRole('heading', {
                name: 'No hay coincidencias',
                level: 4,
            }),
        ).toBeInTheDocument()

        expect(
            within(region).getByText(
                'Prueba con otros filtros para consultar el historial.',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(region).queryByRole('heading', {
                name: 'Todavía no hay movimientos',
            }),
        ).not.toBeInTheDocument()

        expect(
            within(region).queryByRole('list', {
                name: 'Historial cronológico de existencias',
            }),
        ).not.toBeInTheDocument()

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^0 de 6$/)

        expect(
            getHistoryDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('purchase')

        expect(
            getHistoryEmptyClearButtons(),
        ).toHaveLength(2)
    })

    it('should preserve complete history metrics when filters return no matches', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await applyUnmatchedHistoryFilters(
            user,
        )

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^0 de 6$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^4\s*L$/)

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent(
            /^\+\s*9\s*L$/,
        )

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent(
            /^−\s*5\s*L$/,
        )

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent(/^6$/)

        expect(
            getProductMovements(),
        ).toHaveLength(6)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)
    })
})

/* =========================================
   EMPTY FILTER RECOVERY
   2 TESTS
   ========================================= */

describe('InventoryPage history empty filter recovery', () => {
    it('should restore all movements using the clear action in the filter controls', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await applyUnmatchedHistoryFilters(
            user,
        )

        const clearButtons =
            getHistoryEmptyClearButtons()

        expect(clearButtons).toHaveLength(2)

        // The filter controls precede
        // the empty state in StockHistory.

        await user.click(clearButtons[0]!)

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('all')

        expect(
            getHistoryRows(),
        ).toHaveLength(6)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^6 de 6$/)

        expect(
            within(
                getHistoryRegion(),
            ).queryByRole('heading', {
                name: 'No hay coincidencias',
            }),
        ).not.toBeInTheDocument()

        expect(
            within(
                getHistoryDialog(),
            ).queryByRole('button', {
                name: 'Limpiar filtros',
            }),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should restore all movements using the clear action in the empty state', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await applyUnmatchedHistoryFilters(
            user,
        )

        const clearButtons =
            getHistoryEmptyClearButtons()

        expect(clearButtons).toHaveLength(2)

        // The second clear action belongs
        // to the empty state card.

        await user.click(clearButtons[1]!)

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('all')

        expect(
            getHistoryRows(),
        ).toHaveLength(6)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^6 de 6$/)

        expect(
            within(
                getHistoryRegion(),
            ).queryByRole('heading', {
                name: 'No hay coincidencias',
            }),
        ).not.toBeInTheDocument()

        expect(
            within(
                getHistoryDialog(),
            ).queryByRole('button', {
                name: 'Limpiar filtros',
            }),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)
    })
})

/* =========================================
   EMPTY HISTORY INTEGRITY
   1 TEST
   ========================================= */

describe('InventoryPage history empty state integrity', () => {
    it('should reset local history filters on reopening without modifying shared data', async () => {
        const {
            user,
            initialState,
        } = renderStockPage(
            createHistoryFilterFixture(),
        )

        await openHistoryDialog(user)

        await applyUnmatchedHistoryFilters(
            user,
        )

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^0 de 6$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        // Close the history without
        // manually clearing the filters.

        await user.click(
            getHistoryCloseButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        // Reopen the same product.

        await openHistoryDialog(user)

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('all')

        expect(
            getHistoryRows(),
        ).toHaveLength(6)

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^6 de 6$/)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent(/^4\s*L$/)

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        await user.click(
            getHistoryCloseButton(),
        )

        // Consult a different product.

        await openHistoryDialog(
            user,
            EGGS_PRODUCT_NAME,
        )

        expect(
            getHistoryRegion(
                EGGS_PRODUCT_NAME,
            ),
        ).toBeInTheDocument()

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('all')

        expect(
            getHistoryCount(),
        ).toHaveTextContent(/^1 de 1$/)

        await user.click(
            getHistoryCloseButton(),
        )

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)
    })
})


/* ========================================
   BLOCK D.5.2
   EXTERNAL INVENTORY MUTATIONS
   ======================================== */

function renderReactiveStockPage(
    initialState: HomeDataState =
        createHomeDataFixture(),
) {
    const user = userEvent.setup()

    function Wrapper({
        children,
    }: {
        children: ReactNode
    }) {
        return (
            <HomeDataProvider
                initialState={initialState}
            >
                <InventoryPage />

                <HomeDataObserver />

                {children}
            </HomeDataProvider>
        )
    }

    const home = renderHook(
        () => useHomeData(),
        {
            wrapper: Wrapper,
        },
    )

    return {
        user,
        home,
        initialState,
    }
}

/* ========================================
   EXTERNAL STOCK ADJUSTMENT
   ======================================== */

function executeExternalStockAdjustment(
    page: ReturnType<
        typeof renderReactiveStockPage
    >,

    delta: number,

    movementId: string,

    reason: StockAdjustment['reason'] =
        'manual',
) {
    const product = getInventoryProduct(
        MILK_PRODUCT_ID,
    )

    act(() => {
        const result =
            page.home.result.current.executeAction({
                type: 'inventory/adjust-stock',

                payload: {
                    adjustment: {
                        homeProductId: product.id,
                        delta,
                        reason,
                    },

                    movementId,

                    metadata: {
                        timestamp:
                            '2026-12-17T10:00:00.000Z',

                        userId: 'external-test-user',
                    },
                },
            })

        expect(result.status).toBe('success')
    })
}

/* ========================================
   EXTERNAL MINIMUM STOCK CHANGE
   ======================================== */

function executeExternalMinimumStockChange(
    page: ReturnType<
        typeof renderReactiveStockPage
    >,

    minStock: number,
) {
    const product = getInventoryProduct(
        MILK_PRODUCT_ID,
    )

    act(() => {
        const result =
            page.home.result.current.executeAction({
                type: 'inventory/edit',

                payload: {
                    homeProductId: product.id,

                    changes: {
                        minStock,
                        location: product.location,
                    },

                    metadata: {
                        timestamp:
                            '2026-12-17T11:00:00.000Z',

                        userId: 'external-test-user',
                    },
                },
            })

        expect(result.status).toBe('success')
    })
}



/* ========================================
   REACTIVE STOCK MOVEMENT FORM
   ======================================== */

describe(
    'InventoryPage reactive stock movement form',
    () => {
        /* ====================================
           01. EXTERNAL STOCK INCREASE
           ==================================== */

        it('should recalculate the movement preview after an external stock increase', async () => {
            const page = renderReactiveStockPage(
                createStockFixture(5),
            )

            await openMovementDialog(page.user)

            await changeMovementQuantity(
                page.user,
                '2',
            )

            await selectMovementReason(
                page.user,
                'purchase',
            )

            expect(
                getMovementPreviewValue('Actual'),
            ).toHaveTextContent('5 L')

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('7 L')

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            executeExternalStockAdjustment(
                page,
                3,
                'reactive-external-increase',
                'purchase',
            )

            expect(
                getMovementDialog(),
            ).toBeVisible()

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('2')

            expect(
                getMovementReasonSelect(),
            ).toHaveValue('purchase')

            expect(
                getMovementPreviewValue('Actual'),
            ).toHaveTextContent('8 L')

            expect(
                getMovementPreviewValue('Movimiento'),
            ).toHaveTextContent('+2 L')

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('10 L')

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            expect(
                getInventoryProduct().stock,
            ).toBe(8)

            expect(
                getNewMovements(page.initialState),
            ).toHaveLength(1)
        })

        /* ====================================
           02. EXTERNAL STOCK REDUCTION
           ==================================== */

        it('should invalidate a pending withdrawal after an external stock reduction', async () => {
            const page = renderReactiveStockPage(
                createStockFixture(5),
            )

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            await changeMovementQuantity(
                page.user,
                '3',
            )

            await selectMovementReason(
                page.user,
                'consumption',
            )

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('2 L')

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            executeExternalStockAdjustment(
                page,
                -3,
                'reactive-external-reduction',
                'consumption',
            )

            expect(
                getMovementDialog(),
            ).toBeVisible()

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('3')

            expect(
                getMovementReasonSelect(),
            ).toHaveValue('consumption')

            expect(
                getMovementDirectionButton('out'),
            ).toHaveAttribute(
                'aria-pressed',
                'true',
            )

            expect(
                getMovementSubmitButton(),
            ).toBeDisabled()

            expect(
                getInventoryProduct().stock,
            ).toBe(2)

            const beforeAttempt =
                getHomeDataState()

            await page.user.click(
                getMovementSubmitButton(),
            )

            expect(
                getHomeDataState(),
            ).toEqual(beforeAttempt)

            expect(
                getNewMovements(page.initialState),
            ).toHaveLength(1)
        })

        /* ====================================
           03. RECOVERY OF VALIDITY
           ==================================== */

        it('should restore movement validity when external stock becomes sufficient again', async () => {
            const page = renderReactiveStockPage(
                createStockFixture(5),
            )

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            await changeMovementQuantity(
                page.user,
                '4',
            )

            await selectMovementReason(
                page.user,
                'consumption',
            )

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            executeExternalStockAdjustment(
                page,
                -3,
                'reactive-validity-reduction',
                'consumption',
            )

            expect(
                getMovementSubmitButton(),
            ).toBeDisabled()

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('4')

            executeExternalStockAdjustment(
                page,
                4,
                'reactive-validity-recovery',
                'purchase',
            )

            expect(
                getMovementDialog(),
            ).toBeVisible()

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('4')

            expect(
                getMovementReasonSelect(),
            ).toHaveValue('consumption')

            expect(
                getMovementPreviewValue('Actual'),
            ).toHaveTextContent('6 L')

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('2 L')

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            expect(
                getNewMovements(page.initialState),
            ).toHaveLength(2)
        })

        /* ====================================
           04. REACTIVE QUICK QUANTITIES
           ==================================== */

        it('should update available quick quantities after external stock changes', async () => {
            const page = renderReactiveStockPage(
                createStockFixture(5),
            )

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            expect(
                getQuickQuantityButton(5),
            ).toBeEnabled()

            expect(
                getQuickQuantityButton(10),
            ).toBeDisabled()

            executeExternalStockAdjustment(
                page,
                -3,
                'reactive-quick-quantity-reduction',
                'consumption',
            )

            expect(
                getQuickQuantityButton(1),
            ).toBeEnabled()

            expect(
                getQuickQuantityButton(2),
            ).toBeEnabled()

            expect(
                getQuickQuantityButton(5),
            ).toBeDisabled()

            expect(
                getQuickQuantityButton(10),
            ).toBeDisabled()

            await page.user.click(
                getQuickQuantityButton('Máx.'),
            )

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('2')

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('0 L')

            executeExternalStockAdjustment(
                page,
                8,
                'reactive-quick-quantity-increase',
                'purchase',
            )

            expect(
                getQuickQuantityButton(5),
            ).toBeEnabled()

            expect(
                getQuickQuantityButton(10),
            ).toBeEnabled()

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('2')

            await page.user.click(
                getQuickQuantityButton('Máx.'),
            )

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('10')

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('0 L')

            expect(
                getInventoryProduct().stock,
            ).toBe(10)

            expect(
                getNewMovements(page.initialState),
            ).toHaveLength(2)
        })

        /* ====================================
           05. EXTERNAL MINIMUM STOCK CHANGE
           ==================================== */

        it('should update the preview status after an external minimum stock change', async () => {
            const page = renderReactiveStockPage(
                createStockFixture(5),
            )

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            await changeMovementQuantity(
                page.user,
                '1',
            )

            await selectMovementReason(
                page.user,
                'consumption',
            )

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('4 L')

            expect(
                within(
                    getMovementPreview(),
                ).getByText('Stock suficiente'),
            ).toBeVisible()

            executeExternalMinimumStockChange(
                page,
                6,
            )

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('4 L')

            expect(
                within(
                    getMovementPreview(),
                ).getByText('Quedará bajo mínimos'),
            ).toBeVisible()

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('1')

            expect(
                getMovementReasonSelect(),
            ).toHaveValue('consumption')

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            executeExternalMinimumStockChange(
                page,
                2,
            )

            expect(
                within(
                    getMovementPreview(),
                ).getByText('Stock suficiente'),
            ).toBeVisible()

            expect(
                getInventoryProduct().stock,
            ).toBe(5)

            expect(
                getInventoryProduct().minStock,
            ).toBe(2)

            expect(
                getNewMovements(page.initialState),
            ).toHaveLength(0)
        })

        /* ====================================
           06. SUBMIT AGAINST CURRENT STOCK
           ==================================== */

        it('should confirm a pending movement against the latest shared stock without losing form values', async () => {
            const page = renderReactiveStockPage(
                createStockFixture(5),
            )

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            await changeMovementQuantity(
                page.user,
                '3',
            )

            await selectMovementReason(
                page.user,
                'consumption',
            )

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('2 L')

            executeExternalStockAdjustment(
                page,
                4,
                'reactive-before-confirmation',
                'purchase',
            )

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('3')

            expect(
                getMovementReasonSelect(),
            ).toHaveValue('consumption')

            expect(
                getMovementPreviewValue('Actual'),
            ).toHaveTextContent('9 L')

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('6 L')

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            await page.user.click(
                getMovementSubmitButton(),
            )

            expect(
                screen.queryByRole('dialog', {
                    name: 'Registrar movimiento',
                }),
            ).not.toBeInTheDocument()

            expect(
                getInventoryProduct().stock,
            ).toBe(6)

            const newMovements =
                getNewMovements(page.initialState)

            expect(newMovements).toHaveLength(2)

            const externalMovement =
                newMovements.find(
                    (movement) =>
                        movement.id ===
                        'reactive-before-confirmation',
                )

            expect(
                externalMovement,
            ).toMatchObject({
                homeProductId:
                    getInventoryProduct().id,

                delta: 4,

                stockAfter: 9,

                reason: 'purchase',

                userId: 'external-test-user',
            })

            const confirmedMovement =
                newMovements.find(
                    (movement) =>
                        movement.id !==
                        'reactive-before-confirmation',
                )

            expect(
                confirmedMovement,
            ).toMatchObject({
                homeProductId:
                    getInventoryProduct().id,

                delta: -3,

                stockAfter: 6,

                reason: 'consumption',

                userId: null,
            })

            expect(
                confirmedMovement?.id,
            ).not.toBe(externalMovement?.id)

            expect(
                getInventoryProduct().updatedAt,
            ).toBe(
                confirmedMovement?.createdAt,
            )
        })
    },
)


/* ========================================
   BLOCK D.5.3
   STALE STATE AND EXTERNAL RESET
   ======================================== */

function executeExternalReset(
    page: ReturnType<
        typeof renderReactiveStockPage
    >,
) {
    act(() => {
        const result =
            page.home.result.current.resetDemo()

        expect(result.status).toBe('success')
    })
}

/* ========================================
   EXTERNAL INVENTORY PRODUCT CREATION
   ======================================== */

function addExternalInventoryProduct(
    page: ReturnType<
        typeof renderReactiveStockPage
    >,
) {
    act(() => {
        const result =
            page.home.result.current.executeAction({
                type: 'inventory/add',

                payload: {
                    values: {
                        productId: 'product-8',
                        stock: 3,
                        minStock: 1,
                        location: 'pantry',
                    },

                    homeProductId:
                        'stale-state-coffee-inventory',

                    movementId:
                        'stale-state-coffee-initial',

                    metadata: {
                        timestamp:
                            '2026-12-17T12:00:00.000Z',

                        userId: 'external-test-user',
                    },
                },
            })

        expect(result.status).toBe('success')
    })
}


/* ========================================
   STALE STATE AND EXTERNAL RESET
   REGRESSION TESTS
   ======================================== */

describe(
    'InventoryPage stale state and external reset',
    () => {
        /* ====================================
           01. STALE STOCK ADJUSTMENT
           ==================================== */

        it('should reject a stock adjustment prepared against obsolete inventory stock', async () => {
            const page = renderReactiveStockPage(
                createStockFixture(5),
            )

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            await changeMovementQuantity(
                page.user,
                '4',
            )

            await selectMovementReason(
                page.user,
                'consumption',
            )

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            const product = getInventoryProduct()

            // Prepare an action while the
            // available stock is still 5.

            const staleAdjustment:
                StockAdjustment = {
                homeProductId: product.id,
                delta: -4,
                reason: 'consumption',
            }

            // Capture the action executor before
            // the external stock modification.

            const executePreparedAction =
                page.home.result.current.executeAction

            executeExternalStockAdjustment(
                page,
                -3,
                'stale-state-external-consumption',
                'consumption',
            )

            expect(
                getInventoryProduct().stock,
            ).toBe(2)

            expect(
                getMovementSubmitButton(),
            ).toBeDisabled()

            const beforeRejection =
                page.home.result.current.state

            const beforeValues =
                getHomeDataState()

            // Attempt to execute the previously
            // prepared action against current stock.

            act(() => {
                const result =
                    executePreparedAction({
                        type: 'inventory/adjust-stock',

                        payload: {
                            adjustment: staleAdjustment,

                            movementId:
                                'stale-state-rejected-movement',

                            metadata: {
                                timestamp:
                                    '2026-12-17T13:00:00.000Z',

                                userId: 'external-test-user',
                            },
                        },
                    })

                expect(result).toMatchObject({
                    status: 'error',
                    code: 'INVALID_STOCK',
                })
            })

            expect(
                page.home.result.current.state,
            ).toBe(beforeRejection)

            expect(
                getHomeDataState(),
            ).toEqual(beforeValues)

            expect(
                getInventoryProduct().stock,
            ).toBe(2)

            expect(
                getNewMovements(page.initialState),
            ).toHaveLength(1)

            expect(
                getHomeDataState().stockMovements.some(
                    (movement) =>
                        movement.id ===
                        'stale-state-rejected-movement',
                ),
            ).toBe(false)

            expect(
                getMovementDialog(),
            ).toBeVisible()

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('4')

            expect(
                getMovementSubmitButton(),
            ).toBeDisabled()
        })

        /* ====================================
           02. EXTERNAL RESET WITH OPEN FORM
           ==================================== */

        it('should close an open stock movement form after an external demonstration reset', async () => {
            const page = renderReactiveStockPage()

            executeExternalStockAdjustment(
                page,
                4,
                'stale-reset-before-open',
                'purchase',
            )

            expect(
                getInventoryProduct().stock,
            ).toBe(5)

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            await changeMovementQuantity(
                page.user,
                '3',
            )

            await selectMovementReason(
                page.user,
                'consumption',
            )

            expect(
                getMovementDialog(),
            ).toBeVisible()

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            const previousVersion =
                getHomeDataState().demoVersion

            executeExternalReset(page)

            expect(
                getHomeDataState().demoVersion,
            ).toBe(previousVersion + 1)

            expect(
                getInventoryProduct().stock,
            ).toBe(1)

            expect(
                getHomeDataState().stockMovements,
            ).toEqual(
                page.initialState.stockMovements,
            )

            expect(
                screen.queryByRole('dialog', {
                    name: 'Registrar movimiento',
                }),
            ).not.toBeInTheDocument()

            expect(
                screen.getByRole('button', {
                    name: 'Restablecer demostración',
                }),
            ).toBeEnabled()
        })

        /* ====================================
           03. ORPHANED PRODUCT DIALOG
           ==================================== */

        it('should clear an orphaned movement dialog when its selected product disappears after an external reset', async () => {
            const page = renderReactiveStockPage()

            expect(
                screen.queryByRole('article', {
                    name: 'Café molido',
                }),
            ).not.toBeInTheDocument()

            addExternalInventoryProduct(page)

            expect(
                getInventoryProduct('product-8').stock,
            ).toBe(3)

            expect(
                getProductCard('Café molido'),
            ).toBeVisible()

            await openMovementDialog(
                page.user,
                'Café molido',
            )

            await changeMovementQuantity(
                page.user,
                '2',
            )

            expect(
                getMovementDialog(),
            ).toBeVisible()

            expect(
                screen.getByRole('button', {
                    name: 'Restablecer demostración',
                }),
            ).toBeDisabled()

            executeExternalReset(page)

            expect(
                getHomeDataState().homeProducts.some(
                    (item) =>
                        item.productId === 'product-8',
                ),
            ).toBe(false)

            expect(
                screen.queryByRole('article', {
                    name: 'Café molido',
                }),
            ).not.toBeInTheDocument()

            expect(
                screen.queryByRole('dialog', {
                    name: 'Registrar movimiento',
                }),
            ).not.toBeInTheDocument()

            // The dialog must not remain active
            // internally after its product is gone.

            expect(
                screen.getByRole('button', {
                    name: 'Restablecer demostración',
                }),
            ).toBeEnabled()

            expect(
                getHomeDataState().stockMovements,
            ).toEqual(
                page.initialState.stockMovements,
            )
        })

        /* ====================================
           04. INTERFACE RECOVERY AFTER RESET
           ==================================== */

        it('should recover the inventory interface and allow a fresh movement after an external reset', async () => {
            const page = renderReactiveStockPage()

            executeExternalStockAdjustment(
                page,
                4,
                'stale-recovery-initial-increase',
                'purchase',
            )

            await openMovementDialog(page.user)

            await selectMovementDirection(
                page.user,
                'out',
            )

            await changeMovementQuantity(
                page.user,
                '3',
            )

            await selectMovementReason(
                page.user,
                'consumption',
            )

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('3')

            expect(
                getMovementReasonSelect(),
            ).toHaveValue('consumption')

            executeExternalReset(page)

            expect(
                screen.queryByRole('dialog', {
                    name: 'Registrar movimiento',
                }),
            ).not.toBeInTheDocument()

            expect(
                getInventoryProduct().stock,
            ).toBe(1)

            expect(
                screen.getByRole('button', {
                    name: 'Restablecer demostración',
                }),
            ).toBeEnabled()

            // Open a new movement form.
            // No previous form values may survive.

            await openMovementDialog(page.user)

            expect(
                getMovementQuantityInput(),
            ).toHaveValue('1')

            expect(
                getMovementReasonSelect(),
            ).toHaveValue('manual')

            expect(
                getMovementDirectionButton('in'),
            ).toHaveAttribute(
                'aria-pressed',
                'true',
            )

            expect(
                getMovementPreviewValue('Actual'),
            ).toHaveTextContent('1 L')

            expect(
                getMovementPreviewValue('Resultado'),
            ).toHaveTextContent('2 L')

            expect(
                getMovementSubmitButton(),
            ).toBeEnabled()

            await page.user.click(
                getMovementSubmitButton(),
            )

            expect(
                screen.queryByRole('dialog', {
                    name: 'Registrar movimiento',
                }),
            ).not.toBeInTheDocument()

            expect(
                getInventoryProduct().stock,
            ).toBe(2)

            const newMovements =
                getNewMovements(page.initialState)

            expect(newMovements).toHaveLength(1)

            expect(
                newMovements[0],
            ).toMatchObject({
                homeProductId:
                    getInventoryProduct().id,

                delta: 1,

                stockAfter: 2,

                reason: 'manual',

                userId: null,
            })

            expect(
                getHomeDataState().stockMovements.some(
                    (movement) =>
                        movement.id ===
                        'stale-recovery-initial-increase',
                ),
            ).toBe(false)

            expect(
                screen.getByRole('button', {
                    name: 'Restablecer demostración',
                }),
            ).toBeEnabled()
        })
    },
)


/* =========================================
   BLOCK D.5.3.3
   INTERFACE RECOVERY
   ========================================= */

function expectInventoryInterfaceRecovered() {
    expect(
        screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()

    expect(
        screen.getByRole('button', {
            name: 'Restablecer demostración',
        }),
    ).toBeEnabled()

    expect(
        screen.getByRole('heading', {
            name: 'Mi despensa',
        }),
    ).toBeVisible()

    expect(
        getHomeDataState().homeProducts,
    ).toHaveLength(7)

    expect(
        getHomeDataState().stockMovements,
    ).toHaveLength(5)
}


/* =========================================
   EXTERNAL RESET INTERFACE RECOVERY
   ========================================= */

describe(
    'InventoryPage external reset interface recovery',
    () => {

        /* =====================================
           04. ADD PRODUCT DIALOG
           ===================================== */

        it('should close the add product dialog after an external reset', async () => {
            const page = renderReactiveStockPage()

            await page.user.click(
                screen.getByRole('button', {
                    name: 'Añadir producto',
                }),
            )

            expect(
                screen.getByRole('dialog', {
                    name: 'Añadir a mi despensa',
                }),
            ).toBeVisible()

            const previousVersion =
                getHomeDataState().demoVersion

            executeExternalReset(page)

            expectInventoryInterfaceRecovered()

            expect(
                getHomeDataState().demoVersion,
            ).toBe(previousVersion + 1)

            expect(
                getHomeDataState().homeProducts,
            ).toEqual(
                page.initialState.homeProducts,
            )

            // The add dialog can be opened again.

            await page.user.click(
                screen.getByRole('button', {
                    name: 'Añadir producto',
                }),
            )

            expect(
                screen.getByRole('dialog', {
                    name: 'Añadir a mi despensa',
                }),
            ).toBeVisible()
        })

        /* =====================================
           05. EDIT PRODUCT DIALOG
           ===================================== */

        it('should close the edit product dialog after an external reset', async () => {
            const page = renderReactiveStockPage()

            const card = getProductCard(
                MILK_PRODUCT_NAME,
            )

            await page.user.click(
                within(card).getByRole('button', {
                    name: `Opciones de ${MILK_PRODUCT_NAME}`,
                }),
            )

            const operations = within(card).getByRole(
                'group',

                {
                    name: `Operaciones de ${MILK_PRODUCT_NAME}`,
                },
            )

            await page.user.click(
                within(operations).getByRole('button', {
                    name: 'Configurar producto',
                }),
            )

            expect(
                screen.getByRole('dialog', {
                    name: 'Configurar producto',
                }),
            ).toBeVisible()

            executeExternalReset(page)

            expectInventoryInterfaceRecovered()

            expect(
                getInventoryProduct().stock,
            ).toBe(1)

            expect(
                getInventoryProduct().minStock,
            ).toBe(3)

            expect(
                getInventoryProduct().location,
            ).toBe('fridge')

            expect(
                getHomeDataState().homeProducts,
            ).toEqual(
                page.initialState.homeProducts,
            )
        })

        /* =====================================
           06. STOCK HISTORY DIALOG
           ===================================== */

        it('should close the stock history dialog and restore its initial movements after an external reset', async () => {
            const page = renderReactiveStockPage()

            executeExternalStockAdjustment(
                page,

                4,

                'recovery-history-external-purchase',

                'purchase',
            )

            expect(
                getInventoryProduct().stock,
            ).toBe(5)

            await openHistoryDialog(page.user)

            expect(
                getHistoryDialog(),
            ).toBeVisible()

            expect(
                getHistoryRows(),
            ).toHaveLength(2)

            await selectHistoryDirection(
                page.user,

                'in',
            )

            await selectHistoryReason(
                page.user,

                'purchase',
            )

            expect(
                getHistoryRows(),
            ).toHaveLength(1)

            executeExternalReset(page)

            expectInventoryInterfaceRecovered()

            expect(
                getInventoryProduct().stock,
            ).toBe(1)

            expect(
                getHomeDataState().stockMovements,
            ).toEqual(
                page.initialState.stockMovements,
            )

            // Reopen the history with fresh filters.

            await openHistoryDialog(page.user)

            expect(
                getHistoryDialog(),
            ).toBeVisible()

            expect(
                getHistoryDirectionButton('all'),
            ).toHaveAttribute(
                'aria-pressed',

                'true',
            )

            expect(
                getHistoryReasonSelect(),
            ).toHaveValue('all')

            expect(
                getHistoryRows(),
            ).toHaveLength(1)

            expect(
                getHistoryCount(),
            ).toHaveTextContent('1 de 1')
        })

        /* =====================================
           07. STALE RESET CONFIRMATION
           ===================================== */

        it('should invalidate an open reset confirmation after another consumer resets the demonstration', async () => {
            const page = renderReactiveStockPage()

            executeExternalStockAdjustment(
                page,

                4,

                'recovery-before-reset-confirmation',

                'purchase',
            )

            await page.user.click(
                screen.getByRole('button', {
                    name: 'Restablecer demostración',
                }),
            )

            expect(
                screen.getByRole('dialog', {
                    name: 'Restablecer demostración',
                }),
            ).toBeVisible()

            const previousVersion =
                getHomeDataState().demoVersion

            executeExternalReset(page)

            expectInventoryInterfaceRecovered()

            expect(
                getHomeDataState().demoVersion,
            ).toBe(previousVersion + 1)

            expect(
                getInventoryProduct().stock,
            ).toBe(1)

            // A new confirmation must belong to
            // the current demonstration version.

            await page.user.click(
                screen.getByRole('button', {
                    name: 'Restablecer demostración',
                }),
            )

            const newDialog =
                screen.getByRole('dialog', {
                    name: 'Restablecer demostración',
                })

            expect(newDialog).toBeVisible()

            await page.user.click(
                within(newDialog).getByRole('button', {
                    name: 'Cancelar',
                }),
            )

            expectInventoryInterfaceRecovered()

            // Cancelling must not execute a
            // second demonstration reset.

            expect(
                getHomeDataState().demoVersion,
            ).toBe(previousVersion + 1)
        })

        /* =====================================
           08. FILTER AND LIST RECOVERY
           ===================================== */

        it('should restore the visible inventory and clear active filters after an external reset', async () => {
            const page = renderReactiveStockPage()

            const searchInput =
                screen.getByRole('searchbox', {
                    name: 'Buscar productos de la despensa',
                })

            await page.user.type(
                searchInput,

                'leche entera',
            )

            expect(
                searchInput,
            ).toHaveValue('leche entera')

            const locationGroup =
                screen.getByRole('group', {
                    name: 'Filtrar por ubicación',
                })

            await page.user.click(
                within(locationGroup).getByRole(
                    'button',

                    {
                        name: /^Nevera/,
                    },
                ),
            )

            const stockGroup =
                screen.getByRole('group', {
                    name: 'Filtrar por estado de existencias',
                })

            await page.user.click(
                within(stockGroup).getByRole(
                    'button',

                    {
                        name: /^Stock bajo/,
                    },
                ),
            )

            const categorySelect =
                screen.getByRole('combobox', {
                    name: 'Categoría',
                })

            await page.user.selectOptions(
                categorySelect,

                'category:demo-category-1',
            )

            const filteredList =
                screen.getByRole('list', {
                    name: 'Productos de la despensa',
                })

            expect(
                within(filteredList).getAllByRole(
                    'article',
                ),
            ).toHaveLength(1)

            expect(
                getProductCard(MILK_PRODUCT_NAME),
            ).toBeVisible()

            const previousVersion =
                getHomeDataState().demoVersion

            executeExternalReset(page)

            expectInventoryInterfaceRecovered()

            expect(
                screen.getByRole('searchbox', {
                    name: 'Buscar productos de la despensa',
                }),
            ).toHaveValue('')

            expect(
                screen.getByRole('combobox', {
                    name: 'Categoría',
                }),
            ).toHaveValue('all')

            expect(
                screen.queryByRole('button', {
                    name: /^Limpiar todos los filtros/,
                }),
            ).not.toBeInTheDocument()

            const restoredList =
                screen.getByRole('list', {
                    name: 'Productos de la despensa',
                })

            expect(
                within(restoredList).getAllByRole(
                    'article',
                ),
            ).toHaveLength(7)

            expect(
                getHomeDataState().demoVersion,
            ).toBe(previousVersion + 1)

            expect(
                getHomeDataState().homeProducts,
            ).toEqual(
                page.initialState.homeProducts,
            )
        })
    },
)

/* =========================================
   BLOCK D.5.4.1
   REACTIVE STOCK HISTORY
   ========================================= */

describe('InventoryPage reactive stock history', () => {

    /* =======================================
       01. LIVE HISTORY UPDATE
       ======================================= */

    it('should update an open stock history after an external stock movement', async () => {
        const page = renderReactiveStockPage()

        await openHistoryDialog(page.user)

        const originalDialog = getHistoryDialog()

        expect(
            originalDialog,
        ).toBeVisible()

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('1 L')

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('1 de 1')

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+1 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('1')

        /* EXTERNAL PURCHASE */

        executeExternalStockAdjustment(
            page,
            3,
            'reactive-history-external-purchase',
            'purchase',
        )

        // The existing dialog must remain mounted.

        expect(
            getHistoryDialog(),
        ).toBe(originalDialog)

        expect(
            getHistoryDialog(),
        ).toBeVisible()

        expect(
            getInventoryProduct().stock,
        ).toBe(4)

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('4 L')

        expect(
            getHistoryRows(),
        ).toHaveLength(2)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('2 de 2')

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+4 L')

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent('0 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('2')

        /* VERIFY NEW HISTORY ENTRY */

        const newMovementRow =
            getHistoryRowByTimestamp(
                '2026-12-17T10:00:00.000Z',
            )

        expect(
            within(newMovementRow).getByText(
                'Compra',
            ),
        ).toBeVisible()

        expect(
            within(newMovementRow).getByText(
                '+3 L',
            ),
        ).toBeVisible()

        expect(
            getHistoryDefinition(
                newMovementRow,
                'Stock resultante',
            ),
        ).toHaveTextContent('4 L')

        expect(
            getHistoryRows()[0],
        ).toBe(newMovementRow)

        /* VERIFY SHARED STATE */

        const newMovements =
            getNewMovements(page.initialState)

        expect(
            newMovements,
        ).toHaveLength(1)

        expect(
            newMovements[0],
        ).toMatchObject({
            id: 'reactive-history-external-purchase',

            homeProductId:
                getInventoryProduct().id,

            delta: 3,

            stockAfter: 4,

            reason: 'purchase',

            userId: 'external-test-user',
        })

        expect(
            getHomeDataState().demoVersion,
        ).toBe(page.initialState.demoVersion)
    })

    /* =======================================
       02. PRESERVE ACTIVE HISTORY FILTERS
       ======================================= */

    it('should preserve active history filters while receiving external stock movements', async () => {
        const page = renderReactiveStockPage()

        executeExternalStockAdjustment(
            page,
            3,
            'reactive-history-initial-purchase',
            'purchase',
        )

        await openHistoryDialog(page.user)

        const originalDialog = getHistoryDialog()

        await selectHistoryDirection(
            page.user,
            'in',
        )

        await selectHistoryReason(
            page.user,
            'purchase',
        )

        expect(
            getHistoryDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('purchase')

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('1 de 2')

        /* EXTERNAL CONSUMPTION */

        executeExternalStockAdjustment(
            page,
            -1,
            'reactive-history-hidden-consumption',
            'consumption',
        )

        expect(
            getHistoryDialog(),
        ).toBe(originalDialog)

        expect(
            getHistoryDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('purchase')

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('1 de 3')

        expect(
            within(getHistoryList()).queryByText(
                'Consumo',
            ),
        ).not.toBeInTheDocument()

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('3 L')

        /* EXTERNAL PURCHASE MATCHING FILTERS */

        executeExternalStockAdjustment(
            page,
            2,
            'reactive-history-visible-purchase',
            'purchase',
        )

        expect(
            getHistoryDialog(),
        ).toBe(originalDialog)

        expect(
            getHistoryDirectionButton('in'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('purchase')

        expect(
            getHistoryRows(),
        ).toHaveLength(2)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('2 de 4')

        expect(
            within(getHistoryList()).getAllByText(
                'Compra',
            ),
        ).toHaveLength(2)

        expect(
            within(getHistoryList()).queryByText(
                'Consumo',
            ),
        ).not.toBeInTheDocument()

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('5 L')

        /* CLEAR FILTERS */

        await page.user.click(
            getHistoryClearFiltersButton(),
        )

        expect(
            getHistoryDirectionButton('all'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('all')

        expect(
            getHistoryRows(),
        ).toHaveLength(4)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('4 de 4')

        expect(
            within(getHistoryList()).getByText(
                'Consumo',
            ),
        ).toBeVisible()

        expect(
            getNewMovements(page.initialState),
        ).toHaveLength(3)
    })

    /* =======================================
       03. GLOBAL METRICS WITH ACTIVE FILTERS
       ======================================= */

    it('should update global history metrics independently of the active movement filters', async () => {
        const page = renderReactiveStockPage()

        executeExternalStockAdjustment(
            page,
            5,
            'reactive-metrics-initial-purchase',
            'purchase',
        )

        executeExternalStockAdjustment(
            page,
            -2,
            'reactive-metrics-initial-consumption',
            'consumption',
        )

        await openHistoryDialog(page.user)

        await selectHistoryDirection(
            page.user,
            'out',
        )

        await selectHistoryReason(
            page.user,
            'consumption',
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('1 de 3')

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('4 L')

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+6 L')

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent('−2 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('3')

        /* EXTERNAL ENTRY HIDDEN BY FILTERS */

        executeExternalStockAdjustment(
            page,
            3,
            'reactive-metrics-hidden-purchase',
            'purchase',
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(1)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('1 de 4')

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('7 L')

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+9 L')

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent('−2 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('4')

        /* EXTERNAL EXIT MATCHING FILTERS */

        executeExternalStockAdjustment(
            page,
            -1,
            'reactive-metrics-visible-consumption',
            'consumption',
        )

        expect(
            getHistoryRows(),
        ).toHaveLength(2)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('2 de 5')

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('6 L')

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+9 L')

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent('−3 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('5')

        expect(
            getHistoryDirectionButton('out'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getHistoryReasonSelect(),
        ).toHaveValue('consumption')

        expect(
            within(getHistoryList()).getAllByText(
                'Consumo',
            ),
        ).toHaveLength(2)

        /* VERIFY STOCK AND MOVEMENT INTEGRITY */

        expect(
            getInventoryProduct().stock,
        ).toBe(6)

        const productMovements =
            getProductMovements()

        expect(
            productMovements,
        ).toHaveLength(5)

        const netChange = productMovements.reduce(
            (total, movement) =>
                total + movement.delta,
            0,
        )

        expect(netChange).toBe(6)

        expect(
            getNewMovements(page.initialState),
        ).toHaveLength(4)

        expect(
            getHomeDataState().demoVersion,
        ).toBe(page.initialState.demoVersion)
    })
})


/* =========================================
   BLOCK D.5.4.2
   STOCK HISTORY CHRONOLOGY
   ========================================= */

function createChronologyFixture(
    includeInvalidDates = false,
): HomeDataState {
    const state = createHomeDataFixture()

    const product = state.homeProducts.find(
        (item) => item.productId === MILK_PRODUCT_ID,
    )

    if (!product) {
        throw new Error(
            'Milk inventory product not found',
        )
    }

    const sameTimestamp =
        '2026-12-17T10:00:00.000Z'

    const movements: StockMovement[] = [
        {
            id: 'chronology-initial',

            homeProductId: product.id,

            delta: 1,

            stockAfter: 1,

            reason: 'initial',

            userId: null,

            createdAt:
                '2026-12-01T10:00:00.000Z',
        },

        {
            id: 'chronology-manual',

            homeProductId: product.id,

            delta: 2,

            stockAfter: 3,

            reason: 'manual',

            userId: null,

            createdAt: includeInvalidDates
                ? 'invalid-date-first'
                : '2026-12-05T10:00:00.000Z',
        },

        {
            id: 'chronology-z-purchase',

            homeProductId: product.id,

            delta: 3,

            stockAfter: 6,

            reason: 'purchase',

            userId: null,

            createdAt: sameTimestamp,
        },

        {
            id: 'chronology-a-consumption',

            homeProductId: product.id,

            delta: -2,

            stockAfter: 4,

            reason: 'consumption',

            userId: null,

            createdAt: sameTimestamp,
        },

        {
            id: 'chronology-adjustment',

            homeProductId: product.id,

            delta: 2,

            stockAfter: 6,

            reason: 'adjustment',

            userId: null,

            createdAt: includeInvalidDates
                ? 'invalid-date-second'
                : '2026-12-17T11:00:00.000Z',
        },

        {
            id: 'chronology-latest',

            homeProductId: product.id,

            delta: 1,

            stockAfter: 7,

            reason: 'purchase',

            userId: null,

            createdAt:
                '2026-12-17T12:00:00.000Z',
        },
    ]

    return {
        ...state,

        homeProducts: state.homeProducts.map(
            (item) =>
                item.id === product.id
                    ? {
                        ...item,

                        stock: 7,

                        updatedAt:
                            '2026-12-17T12:00:00.000Z',
                    }
                    : item,
        ),

        stockMovements: [
            ...state.stockMovements.filter(
                (movement) =>
                    movement.homeProductId !== product.id,
            ),

            ...movements,
        ],
    }
}


/* =========================================
   STOCK HISTORY CHRONOLOGY TESTS
   ========================================= */

describe('InventoryPage stock history chronology', () => {

    /* =======================================
       01. STABLE TIMESTAMP ORDERING
       ======================================= */

    it('should preserve the original relative order of movements with identical timestamps without mutating the source array', async () => {
        const initialState =
            createChronologyFixture()

        const product =
            initialState.homeProducts.find(
                (item) =>
                    item.productId === MILK_PRODUCT_ID,
            )

        if (!product) {
            throw new Error(
                'Milk inventory product not found',
            )
        }

        const sourceMovements =
            initialState.stockMovements

        const originalSnapshot =
            structuredClone(sourceMovements)

        const orderedMovements =
            getProductStockMovements(
                sourceMovements,
                product.id,
            )

        expect(
            orderedMovements.map(
                (movement) => movement.id,
            ),
        ).toEqual([
            'chronology-latest',

            'chronology-adjustment',

            'chronology-z-purchase',

            'chronology-a-consumption',

            'chronology-manual',

            'chronology-initial',
        ])

        expect(
            sourceMovements,
        ).toEqual(originalSnapshot)

        expect(
            orderedMovements,
        ).not.toBe(sourceMovements)

        expect(
            orderedMovements,
        ).toHaveLength(6)

        expect(
            orderedMovements.every(
                (movement) =>
                    movement.homeProductId === product.id,
            ),
        ).toBe(true)

        /* VERIFY THE RENDERED HISTORY */

        const page =
            renderReactiveStockPage(initialState)

        await openHistoryDialog(page.user)

        const rows = getHistoryRows()

        expect(rows).toHaveLength(6)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('6 de 6')

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('7 L')

        const timestamps = rows.map(
            (row) =>
                row
                    .querySelector('time')
                    ?.getAttribute('datetime'),
        )

        expect(timestamps).toEqual([
            '2026-12-17T12:00:00.000Z',

            '2026-12-17T11:00:00.000Z',

            '2026-12-17T10:00:00.000Z',

            '2026-12-17T10:00:00.000Z',

            '2026-12-05T10:00:00.000Z',

            '2026-12-01T10:00:00.000Z',
        ])

        /* VERIFY STABLE RELATIVE ORDER */

        expect(
            within(rows[2]).getByText('Compra'),
        ).toBeVisible()

        expect(
            within(rows[3]).getByText('Consumo'),
        ).toBeVisible()

        expect(
            getHistoryDefinition(
                rows[2],
                'Stock resultante',
            ),
        ).toHaveTextContent('6 L')

        expect(
            getHistoryDefinition(
                rows[3],
                'Stock resultante',
            ),
        ).toHaveTextContent('4 L')

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    /* =======================================
       02. INVALID DATE ORDERING AND DISPLAY
       ======================================= */

    it('should place invalid movement dates after valid dates while preserving all movements and their original data', async () => {
        const initialState =
            createChronologyFixture(true)

        const product =
            initialState.homeProducts.find(
                (item) =>
                    item.productId === MILK_PRODUCT_ID,
            )

        if (!product) {
            throw new Error(
                'Milk inventory product not found',
            )
        }

        const sourceMovements =
            initialState.stockMovements

        const originalSnapshot =
            structuredClone(sourceMovements)

        const orderedMovements =
            getProductStockMovements(
                sourceMovements,
                product.id,
            )

        /* VALID DATES FIRST */

        expect(
            orderedMovements.map(
                (movement) => movement.id,
            ),
        ).toEqual([
            'chronology-latest',

            'chronology-z-purchase',

            'chronology-a-consumption',

            'chronology-initial',

            'chronology-manual',

            'chronology-adjustment',
        ])

        expect(
            sourceMovements,
        ).toEqual(originalSnapshot)

        expect(
            orderedMovements,
        ).not.toBe(sourceMovements)

        expect(
            orderedMovements,
        ).toHaveLength(6)

        /* INVALID DATES MUST BE PRESERVED */

        const invalidMovements =
            orderedMovements.filter(
                (movement) =>
                    !Number.isFinite(
                        Date.parse(movement.createdAt),
                    ),
            )

        expect(
            invalidMovements.map(
                (movement) => movement.createdAt,
            ),
        ).toEqual([
            'invalid-date-first',

            'invalid-date-second',
        ])

        /* VERIFY THE RENDERED HISTORY */

        const page =
            renderReactiveStockPage(initialState)

        await openHistoryDialog(page.user)

        const rows = getHistoryRows()

        expect(rows).toHaveLength(6)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('6 de 6')

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('7 L')

        const timestamps = rows.map(
            (row) =>
                row
                    .querySelector('time')
                    ?.getAttribute('datetime'),
        )

        expect(timestamps).toEqual([
            '2026-12-17T12:00:00.000Z',

            '2026-12-17T10:00:00.000Z',

            '2026-12-17T10:00:00.000Z',

            '2026-12-01T10:00:00.000Z',

            null,

            null,
        ])

        /* INVALID DATE PRESENTATION */

        const invalidDateLabels =
            within(getHistoryList()).getAllByText(
                'Fecha no disponible',
            )

        expect(
            invalidDateLabels,
        ).toHaveLength(2)

        expect(
            within(rows[4]).getByText(
                'Fecha no disponible',
            ),
        ).toBeVisible()

        expect(
            within(rows[5]).getByText(
                'Fecha no disponible',
            ),
        ).toBeVisible()

        expect(
            rows[4].querySelector('time'),
        ).not.toHaveAttribute('datetime')

        expect(
            rows[5].querySelector('time'),
        ).not.toHaveAttribute('datetime')

        /* STABLE INVALID DATE ORDER */

        expect(
            within(rows[4]).getByText(
                'Movimiento manual',
            ),
        ).toBeVisible()

        expect(
            within(rows[5]).getByText(
                'Ajuste de existencias',
            ),
        ).toBeVisible()

        /* ALL MOVEMENTS CONTRIBUTE TO TOTALS */

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+9 L')

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent('−2 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('6')

        /* NO SHARED STATE MUTATIONS */

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        expect(
            getNewMovements(initialState),
        ).toHaveLength(0)
    })
})


/* =========================================
   BLOCK D.5.4.3
   STOCK HISTORY USER IDENTIFICATION
   ========================================= */

function createHistoryUsersFixture(): HomeDataState {
    const state = createHomeDataFixture()

    const product = state.homeProducts.find(
        (item) => item.productId === MILK_PRODUCT_ID,
    )

    if (!product) {
        throw new Error(
            'Milk inventory product not found',
        )
    }

    const movements: StockMovement[] = [
        {
            id: 'history-user-initial',
            homeProductId: product.id,
            delta: 1,
            stockAfter: 1,
            reason: 'initial',
            userId: null,
            createdAt: '2026-12-01T10:00:00.000Z',
        },

        {
            id: 'history-user-purchase',
            homeProductId: product.id,
            delta: 4,
            stockAfter: 5,
            reason: 'purchase',
            userId: 'history-known-user',
            createdAt: '2026-12-02T10:00:00.000Z',
        },

        {
            id: 'history-user-consumption',
            homeProductId: product.id,
            delta: -1,
            stockAfter: 4,
            reason: 'consumption',
            userId: 'history-unknown-user',
            createdAt: '2026-12-03T10:00:00.000Z',
        },
    ]

    return {
        ...state,

        homeProducts: state.homeProducts.map(
            (item) =>
                item.id === product.id
                    ? {
                        ...item,
                        stock: 4,
                        updatedAt:
                            '2026-12-03T10:00:00.000Z',
                    }
                    : item,
        ),

        stockMovements: [
            ...state.stockMovements.filter(
                (movement) =>
                    movement.homeProductId !== product.id,
            ),

            ...movements,
        ],
    }
}


/* =========================================
   STOCK HISTORY USER IDENTIFICATION TEST
   ========================================= */

describe('StockHistory responsible user identification', () => {

    it('should distinguish known, unknown and unregistered users without exposing internal identifiers or modifying movements', () => {
        const initialState =
            createHistoryUsersFixture()

        const originalSnapshot =
            structuredClone(initialState)

        const item = selectInventoryItems(
            initialState,
        ).find(
            (entry) =>
                entry.productId === MILK_PRODUCT_ID,
        )

        if (!item) {
            throw new Error(
                'Milk inventory item not found',
            )
        }

        const userNames: Readonly<
            Record<string, string>
        > = Object.freeze({
            'history-known-user': 'Ana García',
        })

        const { rerender } = render(
            <Dialog
                open
                title="Historial de movimientos"
                onClose={() => { }}
            >
                <StockHistory
                    item={item}
                    movements={initialState.stockMovements}
                    userNames={userNames}
                />
            </Dialog>,
        )

        /* =====================================
           INITIAL HISTORY
           ===================================== */

        expect(
            getHistoryRows(),
        ).toHaveLength(3)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('3 de 3')

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('4 L')

        const initialRow =
            getHistoryRowByTimestamp(
                '2026-12-01T10:00:00.000Z',
            )

        const purchaseRow =
            getHistoryRowByTimestamp(
                '2026-12-02T10:00:00.000Z',
            )

        const consumptionRow =
            getHistoryRowByTimestamp(
                '2026-12-03T10:00:00.000Z',
            )

        /* =====================================
           01. UNREGISTERED USER
           ===================================== */

        expect(
            within(initialRow).getByText(
                'Usuario no registrado',
            ),
        ).toBeVisible()

        expect(
            getHistoryDefinition(
                initialRow,
                'Usuario responsable',
            ),
        ).toHaveTextContent(
            'Usuario no registrado',
        )

        /* =====================================
           02. KNOWN USER
           ===================================== */

        expect(
            within(purchaseRow).getByText(
                'Ana García',
            ),
        ).toBeVisible()

        expect(
            getHistoryDefinition(
                purchaseRow,
                'Usuario responsable',
            ),
        ).toHaveTextContent('Ana García')

        /* =====================================
           03. UNKNOWN USER
           ===================================== */

        expect(
            within(consumptionRow).getByText(
                'Usuario no identificado',
            ),
        ).toBeVisible()

        expect(
            getHistoryDefinition(
                consumptionRow,
                'Usuario responsable',
            ),
        ).toHaveTextContent(
            'Usuario no identificado',
        )

        /* =====================================
           04. INTERNAL IDENTIFIERS
           ===================================== */

        expect(
            getHistoryList(),
        ).not.toHaveTextContent(
            'history-known-user',
        )

        expect(
            getHistoryList(),
        ).not.toHaveTextContent(
            'history-unknown-user',
        )

        /* =====================================
           05. MOVEMENT INTEGRITY
           ===================================== */

        expect(
            getHistoryDefinition(
                initialRow,
                'Stock resultante',
            ),
        ).toHaveTextContent('1 L')

        expect(
            getHistoryDefinition(
                purchaseRow,
                'Stock resultante',
            ),
        ).toHaveTextContent('5 L')

        expect(
            getHistoryDefinition(
                consumptionRow,
                'Stock resultante',
            ),
        ).toHaveTextContent('4 L')

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+5 L')

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent('−1 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('3')

        /* =====================================
           06. USER DIRECTORY BECOMES AVAILABLE
           ===================================== */

        const updatedUserNames: Readonly<
            Record<string, string>
        > = Object.freeze({
            ...userNames,
            'history-unknown-user': 'Carlos Ruiz',
        })

        rerender(
            <Dialog
                open
                title="Historial de movimientos"
                onClose={() => { }}
            >
                <StockHistory
                    item={item}
                    movements={initialState.stockMovements}
                    userNames={updatedUserNames}
                />
            </Dialog>,
        )

        const updatedConsumptionRow =
            getHistoryRowByTimestamp(
                '2026-12-03T10:00:00.000Z',
            )

        expect(
            within(updatedConsumptionRow).getByText(
                'Carlos Ruiz',
            ),
        ).toBeVisible()

        expect(
            within(getHistoryList()).queryByText(
                'Usuario no identificado',
            ),
        ).not.toBeInTheDocument()

        expect(
            within(getHistoryList()).getByText(
                'Ana García',
            ),
        ).toBeVisible()

        expect(
            within(getHistoryList()).getByText(
                'Usuario no registrado',
            ),
        ).toBeVisible()

        /* =====================================
           07. NO USER DIRECTORY AVAILABLE
           ===================================== */

        rerender(
            <Dialog
                open
                title="Historial de movimientos"
                onClose={() => { }}
            >
                <StockHistory
                    item={item}
                    movements={initialState.stockMovements}
                />
            </Dialog>,
        )

        expect(
            within(getHistoryList()).getAllByText(
                'Usuario no identificado',
            ),
        ).toHaveLength(2)

        expect(
            within(getHistoryList()).getByText(
                'Usuario no registrado',
            ),
        ).toBeVisible()

        expect(
            within(getHistoryList()).queryByText(
                'Ana García',
            ),
        ).not.toBeInTheDocument()

        expect(
            within(getHistoryList()).queryByText(
                'Carlos Ruiz',
            ),
        ).not.toBeInTheDocument()

        /* =====================================
           08. FINAL INTEGRITY
           ===================================== */

        expect(
            getHistoryRows(),
        ).toHaveLength(3)

        expect(
            getHistoryCount(),
        ).toHaveTextContent('3 de 3')

        expect(
            getHistoryCurrentStock(),
        ).toHaveTextContent('4 L')

        expect(
            getHistorySummaryMetric('Entradas'),
        ).toHaveTextContent('+5 L')

        expect(
            getHistorySummaryMetric('Salidas'),
        ).toHaveTextContent('−1 L')

        expect(
            getHistorySummaryMetric('Movimientos'),
        ).toHaveTextContent('3')

        expect(
            initialState,
        ).toEqual(originalSnapshot)

        expect(userNames).toEqual({
            'history-known-user': 'Ana García',
        })
    })
})

