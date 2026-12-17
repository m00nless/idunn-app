// @vitest-environment jsdom

import {
    act,
    render,
    screen,
    within,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

import {
    describe,
    expect,
    it,
} from 'vitest'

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
    createHomeDataFixture,
    createTestMetadata,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import { ShoppingPage } from '../pages/ShoppingPage'

/* ========================================
   TEST CONSTANTS
   ======================================== */

const MILK_NAME = 'Leche entera'
const RICE_NAME = 'Arroz'
const YOGURT_NAME = 'Yogur natural'
const COFFEE_NAME = 'Café molido'

const MILK_PRODUCT_ID = 'product-1'
const RICE_PRODUCT_ID = 'product-5'
const COFFEE_PRODUCT_ID = 'product-8'

const MILK_INVENTORY_ID = 'inventory-1'
const RICE_INVENTORY_ID = 'inventory-5'
const YOGURT_INVENTORY_ID = 'inventory-12'

const MILK_SHOPPING_ID = 'demo-1'
const RICE_SHOPPING_ID = 'demo-4'

type TestUser = ReturnType<typeof userEvent.setup>

/* ========================================
   RENDER HELPER

   Uses the real shared home provider.
   No production hooks or reducers are mocked.
   ======================================== */

function renderShoppingPage(
    initialState: HomeDataState =
        createHomeDataFixture(),
) {
    const user = userEvent.setup()

    let currentContext:
        | HomeDataContextValue
        | undefined

    function HomeDataObserver() {
        currentContext = useHomeData()

        return null
    }

    const view = render(
        <HomeDataProvider initialState={initialState}>
            <ShoppingPage />
            <HomeDataObserver />
        </HomeDataProvider>,
    )

    function getContext(): HomeDataContextValue {
        if (!currentContext) {
            throw new Error(
                'HomeDataContext is not available.',
            )
        }

        return currentContext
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

    return {
        ...view,
        user,
        getState,
        executeAction,
    }
}

/* ========================================
   STATE HELPERS
   ======================================== */

function getInventoryStock(
    state: HomeDataState,
    homeProductId: string,
): number {
    const product = state.homeProducts.find(
        (entry) => entry.id === homeProductId,
    )

    if (!product) {
        throw new Error(
            `Inventory product not found: ${homeProductId}`,
        )
    }

    return product.stock
}

function getShoppingItem(
    state: HomeDataState,
    shoppingItemId: string,
) {
    const item = state.shoppingItems.find(
        (entry) => entry.id === shoppingItemId,
    )

    if (!item) {
        throw new Error(
            `Shopping item not found: ${shoppingItemId}`,
        )
    }

    return item
}

/* ========================================
   ACCESSIBLE UI HELPERS
   ======================================== */

function getPendingRegion() {
    return screen.getByRole('region', {
        name: 'Por comprar',
    })
}

function getRestockRegion() {
    return screen.getByRole('region', {
        name: 'Sugerencias de reposición',
    })
}

function getFiltersRegion() {
    return screen.getByRole('region', {
        name: 'Búsqueda y filtros de compra',
    })
}

function getShoppingTools() {
    return screen.getByRole('complementary', {
        name: 'Añadir productos y sugerencias',
    })
}

function getProductSearch() {
    return within(
        getShoppingTools(),
    ).getByRole('combobox', {
        name: 'Buscar o añadir un producto',
    })
}

function getListSearch() {
    return within(
        getFiltersRegion(),
    ).getByRole('searchbox', {
        name: 'Buscar artículos',
    })
}

function getPendingProduct(
    productName: string,
) {
    return within(
        getPendingRegion(),
    ).getByRole('heading', {
        name: productName,
        level: 3,
    })
}

function getRestockProduct(
    productName: string,
) {
    return within(
        getRestockRegion(),
    ).getByRole('heading', {
        name: productName,
        level: 3,
    })
}

function getRestockProductRow(
    productName: string,
) {
    const heading =
        getRestockProduct(productName)

    const row = heading.closest('li')

    if (!row) {
        throw new Error(
            `Restock row not found: ${productName}`,
        )
    }

    return within(row)
}

function expectShoppingProgress(
    completed: number,
    total: number,
) {
    expect(
        screen.getByRole('progressbar', {
            name: 'Progreso de la compra',
        }),
    ).toHaveAttribute(
        'aria-valuetext',
        `${completed} de ${total} productos comprados.`,
    )
}

/* ========================================
   SHOPPING INTERACTION HELPERS
   ======================================== */

async function selectCatalogProduct(
    user: TestUser,
    productName: string,
) {
    const search = getProductSearch()

    await user.clear(search)
    await user.type(search, productName)

    const productLabel = await within(
        getShoppingTools(),
    ).findByText(productName, {
        exact: true,
        selector: '.add-shopping-item__product-name',
    })

    const option = productLabel.closest(
        '[role="option"]',
    )

    if (!option) {
        throw new Error(
            `Catalog option not found: ${productName}`,
        )
    }

    await user.click(option)
}

async function setPurchaseQuantity(
    user: TestUser,
    quantity: number,
) {
    const input = within(
        getShoppingTools(),
    ).getByRole('spinbutton', {
        name: /cantidad/i,
    })

    await user.clear(input)

    await user.type(
        input,
        String(quantity),
    )
}

async function submitShoppingItem(
    user: TestUser,
) {
    await user.click(
        within(getShoppingTools()).getByRole(
            'button',
            {
                name: /^añadir(?: a la lista| producto| artículo)?$/i,
            },
        ),
    )
}

async function addCatalogProduct(
    user: TestUser,
    productName: string,
    quantity: number,
) {
    await selectCatalogProduct(
        user,
        productName,
    )

    await setPurchaseQuantity(
        user,
        quantity,
    )

    await submitShoppingItem(user)
}

async function increaseShoppingQuantity(
    user: TestUser,
    productName: string,
) {
    await user.click(
        within(getPendingRegion()).getByRole(
            'button',
            {
                name:
                    `Aumentar cantidad de ${productName}`,
            },
        ),
    )
}

async function markProductPurchased(
    user: TestUser,
    productName: string,
) {
    await user.click(
        within(getPendingRegion()).getByRole(
            'checkbox',
            {
                name:
                    `Marcar como comprado: ${productName}`,
            },
        ),
    )
}

async function openPurchasedItems(
    user: TestUser,
) {
    const button = screen.getByRole(
        'button',
        {
            name: /^Comprados/i,
            expanded: false,
        },
    )

    await user.click(button)

    expect(button).toHaveAttribute(
        'aria-expanded',
        'true',
    )
}

/* ========================================
   RESET INTERACTION HELPERS
   ======================================== */

async function openResetDialog(
    user: TestUser,
) {
    await user.click(
        screen.getByRole('button', {
            name: 'Restablecer demostración',
        }),
    )

    return screen.getByRole('dialog', {
        name: 'Restablecer demostración',
    })
}

/* ========================================
   SHOPPING PAGE INTEGRATION TESTS
   ======================================== */

describe('ShoppingPage integration', () => {
    /* ========================================
       SP01 - INITIAL RENDER
       ======================================== */

    it('SP01 - should render the shared shopping list and initial progress', () => {
        const { getState } =
            renderShoppingPage()

        expect(
            screen.getByRole('heading', {
                name: 'Lista de la compra',
                level: 1,
            }),
        ).toBeInTheDocument()

        expect(
            screen.getByText('4 pendientes'),
        ).toBeInTheDocument()

        expectShoppingProgress(2, 6)

        expect(
            within(getPendingRegion())
                .getAllByRole('checkbox'),
        ).toHaveLength(4)

        expect(
            getPendingProduct(MILK_NAME),
        ).toBeInTheDocument()

        expect(
            getPendingProduct('Huevos'),
        ).toBeInTheDocument()

        expect(
            getPendingProduct('Manzanas'),
        ).toBeInTheDocument()

        expect(
            getPendingProduct('Tomates'),
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', {
                name: /^Comprados/i,
                expanded: false,
            }),
        ).toHaveAttribute(
            'aria-expanded',
            'false',
        )

        expect(
            getState().shoppingItems,
        ).toHaveLength(6)
    })

    /* ========================================
       SP02 - ADD CATALOG PRODUCT
       ======================================== */

    it('SP02 - should search and add a linked catalog product without changing inventory', async () => {
        const {
            user,
            getState,
        } = renderShoppingPage()

        const initialInventory =
            getState().homeProducts

        const initialMovements =
            getState().stockMovements

        await addCatalogProduct(
            user,
            COFFEE_NAME,
            2,
        )

        expect(
            getPendingProduct(COFFEE_NAME),
        ).toBeInTheDocument()

        expectShoppingProgress(2, 7)

        const addedItem =
            getState().shoppingItems.find(
                (item) =>
                    item.productId ===
                    COFFEE_PRODUCT_ID,
            )

        expect(addedItem).toMatchObject({
            name: COFFEE_NAME,
            productId: COFFEE_PRODUCT_ID,
            quantity: 2,
            purchased: false,
        })

        expect(
            addedItem?.homeProductId,
        ).toBeUndefined()

        expect(
            getState().homeProducts,
        ).toEqual(initialInventory)

        expect(
            getState().stockMovements,
        ).toEqual(initialMovements)
    })

    /* ========================================
       SP03 - ADD CUSTOM PRODUCT
       ======================================== */

    it('SP03 - should add a free-text shopping item without creating a catalog product', async () => {
        const {
            user,
            getState,
        } = renderShoppingPage()

        const customName = 'Servilletas'

        const initialCatalog =
            getState().catalog

        const initialInventory =
            getState().homeProducts

        await user.type(
            getProductSearch(),
            customName,
        )

        await user.click(
            await within(getShoppingTools()).findByRole(
                'option',
                {
                    name: (accessibleName) =>
                        accessibleName.includes('Servilletas') &&
                        accessibleName.includes('Artículo de texto libre'),
                },
            ),
        )
        await setPurchaseQuantity(user, 3)

        await submitShoppingItem(user)

        expect(
            getPendingProduct(customName),
        ).toBeInTheDocument()

        expectShoppingProgress(2, 7)

        const customItem =
            getState().shoppingItems.find(
                (item) => item.name === customName,
            )

        expect(customItem).toMatchObject({
            name: customName,
            quantity: 3,
            purchased: false,
        })

        expect(
            customItem?.productId,
        ).toBeUndefined()

        expect(
            customItem?.homeProductId,
        ).toBeUndefined()

        expect(
            getState().catalog,
        ).toEqual(initialCatalog)

        expect(
            getState().homeProducts,
        ).toEqual(initialInventory)
    })

    /* ========================================
   SP04 - DUPLICATE CONFIRMATION
   ======================================== */

    it('SP04 - should merge duplicate pending quantities only after confirmation', async () => {
        const {
            user,
            getState,
        } = renderShoppingPage()

        const initialState = getState()

        await selectCatalogProduct(
            user,
            MILK_NAME,
        )

        await setPurchaseQuantity(
            user,
            2,
        )

        const addRegion = within(
            screen.getByRole('region', {
                name: 'Añadir artículos a la compra',
            }),
        )

        expect(
            addRegion.getByRole('heading', {
                name: 'Este artículo ya está en tu lista',
            }),
        ).toBeInTheDocument()

        // Selecting a duplicate must not modify shared data.

        expect(getState()).toBe(initialState)

        expect(
            getState().shoppingItems,
        ).toHaveLength(6)

        expect(
            getShoppingItem(
                getState(),
                MILK_SHOPPING_ID,
            ).quantity,
        ).toBe(3)

        // STEP 1: Request duplicate confirmation.

        const requestButton =
            addRegion.getByRole('button', {
                name: 'Sumar cantidad',
            })

        expect(requestButton).toBeEnabled()

        await user.click(requestButton)

        // Requesting confirmation must not mutate shared data.

        expect(getState()).toBe(initialState)

        expect(
            getState().shoppingItems,
        ).toHaveLength(6)

        expect(
            getShoppingItem(
                getState(),
                MILK_SHOPPING_ID,
            ).quantity,
        ).toBe(3)

        // STEP 2: Explicitly confirm the merge.

        const confirmButton =
            addRegion.getByRole('button', {
                name: 'Confirmar suma',
            })

        expect(confirmButton).toBeEnabled()

        await user.click(confirmButton)

        // The existing item must be updated.

        expect(
            getState().shoppingItems,
        ).toHaveLength(6)

        expect(
            getShoppingItem(
                getState(),
                MILK_SHOPPING_ID,
            ).quantity,
        ).toBe(5)

        const pendingMilkItems =
            getState().shoppingItems.filter(
                (item) =>
                    item.productId ===
                    MILK_PRODUCT_ID &&
                    !item.purchased,
            )

        expect(
            pendingMilkItems,
        ).toHaveLength(1)

        // Merging quantities must not affect inventory.

        expect(
            getState().homeProducts,
        ).toEqual(initialState.homeProducts)

        expect(
            getState().stockMovements,
        ).toEqual(initialState.stockMovements)

        expect(
            getState().purchaseApplications,
        ).toEqual(initialState.purchaseApplications)

        expectShoppingProgress(2, 6)
    })

    /* ========================================
       SP05 - PURCHASE WITHOUT STOCK UPDATE
       ======================================== */

    it('SP05 - should mark an item as purchased without modifying inventory or stock history', async () => {
        const {
            user,
            getState,
        } = renderShoppingPage()

        const initialInventory =
            getState().homeProducts

        const initialMovements =
            getState().stockMovements

        await markProductPurchased(
            user,
            MILK_NAME,
        )

        expect(
            getShoppingItem(
                getState(),
                MILK_SHOPPING_ID,
            ).purchased,
        ).toBe(true)

        expect(
            within(getPendingRegion())
                .queryByRole('heading', {
                    name: MILK_NAME,
                }),
        ).not.toBeInTheDocument()

        expectShoppingProgress(3, 6)

        await openPurchasedItems(user)

        expect(
            screen.getByRole('checkbox', {
                name:
                    `Volver a pendientes: ${MILK_NAME}`,
            }),
        ).toBeChecked()

        expect(
            getInventoryStock(
                getState(),
                MILK_INVENTORY_ID,
            ),
        ).toBe(1)

        expect(
            getState().homeProducts,
        ).toEqual(initialInventory)

        expect(
            getState().stockMovements,
        ).toEqual(initialMovements)

        expect(
            getState().purchaseApplications,
        ).toHaveLength(0)
    })

    /* ========================================
       SP06 - FILTER SHOPPING ITEMS
       ======================================== */

    it('SP06 - should filter shopping items without modifying shared data', async () => {
        const {
            user,
            getState,
        } = renderShoppingPage()

        const initialState = getState()

        await user.type(
            getListSearch(),
            'Leche',
        )

        expect(
            getPendingProduct(MILK_NAME),
        ).toBeInTheDocument()

        expect(
            within(getPendingRegion())
                .queryByRole('heading', {
                    name: 'Huevos',
                }),
        ).not.toBeInTheDocument()

        expect(
            within(getPendingRegion())
                .getAllByRole('checkbox'),
        ).toHaveLength(1)

        expectShoppingProgress(2, 6)

        await user.clear(getListSearch())

        await user.type(
            getListSearch(),
            'producto inexistente',
        )

        expect(
            screen.getByRole('heading', {
                name: 'No encontramos artículos',
            }),
        ).toBeInTheDocument()

        await user.click(
            screen.getByRole('button', {
                name: 'Limpiar filtros',
            }),
        )

        expect(
            getListSearch(),
        ).toHaveValue('')

        expect(
            within(getPendingRegion())
                .getAllByRole('checkbox'),
        ).toHaveLength(4)

        expect(getState()).toEqual(initialState)
    })

    /* ========================================
       SP07 - EXTERNAL INVENTORY UPDATE
       ======================================== */

    it('SP07 - should update restock suggestions when shared inventory changes', () => {
        const {
            getState,
            executeAction,
        } = renderShoppingPage()

        expect(
            getRestockProduct(YOGURT_NAME),
        ).toBeInTheDocument()

        expect(
            getRestockProductRow(YOGURT_NAME)
                .getByRole('button', {
                    name:
                        'Añadir 4 unidades de Yogur natural',
                }),
        ).toBeInTheDocument()

        executeAction({
            type: 'inventory/adjust-stock',
            payload: {
                adjustment: {
                    homeProductId:
                        YOGURT_INVENTORY_ID,
                    delta: 4,
                    reason: 'manual',
                },
                movementId:
                    'sp07-yogurt-stock-increase',
                metadata: createTestMetadata(),
            },
        })

        expect(
            getInventoryStock(
                getState(),
                YOGURT_INVENTORY_ID,
            ),
        ).toBe(4)

        expect(
            within(getRestockRegion())
                .queryByRole('heading', {
                    name: YOGURT_NAME,
                }),
        ).not.toBeInTheDocument()

        executeAction({
            type: 'inventory/adjust-stock',
            payload: {
                adjustment: {
                    homeProductId:
                        YOGURT_INVENTORY_ID,
                    delta: -2,
                    reason: 'consumption',
                },
                movementId:
                    'sp07-yogurt-consumption',
                metadata: createTestMetadata(),
            },
        })

        expect(
            getRestockProductRow(YOGURT_NAME)
                .getByRole('button', {
                    name:
                        'Añadir 2 unidades de Yogur natural',
                }),
        ).toBeInTheDocument()

        expect(
            getState().shoppingItems,
        ).toHaveLength(6)

        expectShoppingProgress(2, 6)
    })

    /* ========================================
       SP08 - APPLIED PURCHASE AND RESTOCK
       ======================================== */

    it('SP08 - should suggest replenishment after an applied purchase is consumed', async () => {
        const {
            user,
            getState,
            executeAction,
        } = renderShoppingPage()

        expect(
            getRestockProduct(RICE_NAME),
        ).toBeInTheDocument()

        expect(
            getRestockProductRow(RICE_NAME)
                .queryByRole('button', {
                    name: /^Añadir \d+ paquetes de Arroz$/,
                }),
        ).not.toBeInTheDocument()

        executeAction({
            type: 'purchase/apply',
            payload: {
                shoppingItemId: RICE_SHOPPING_ID,
                applicationId:
                    'sp08-rice-application',
                movementId:
                    'sp08-rice-purchase-movement',
                metadata: createTestMetadata(),
            },
        })

        expect(
            getInventoryStock(
                getState(),
                RICE_INVENTORY_ID,
            ),
        ).toBe(2)

        expect(
            getState().purchaseApplications,
        ).toHaveLength(1)

        expect(
            within(getRestockRegion())
                .queryByRole('heading', {
                    name: RICE_NAME,
                }),
        ).not.toBeInTheDocument()

        executeAction({
            type: 'inventory/adjust-stock',
            payload: {
                adjustment: {
                    homeProductId:
                        RICE_INVENTORY_ID,
                    delta: -2,
                    reason: 'consumption',
                },
                movementId:
                    'sp08-rice-consumption',
                metadata: createTestMetadata(),
            },
        })

        expect(
            getInventoryStock(
                getState(),
                RICE_INVENTORY_ID,
            ),
        ).toBe(0)

        const restockButton =
            getRestockProductRow(RICE_NAME)
                .getByRole('button', {
                    name:
                        'Añadir 2 paquetes de Arroz',
                })

        expect(
            restockButton,
        ).toBeInTheDocument()

        await user.click(restockButton)

        const pendingRice =
            getState().shoppingItems.filter(
                (item) =>
                    item.productId ===
                    RICE_PRODUCT_ID &&
                    !item.purchased,
            )

        expect(pendingRice).toHaveLength(1)

        expect(pendingRice[0]).toMatchObject({
            quantity: 2,
            homeProductId: RICE_INVENTORY_ID,
            purchased: false,
        })

        expect(
            getShoppingItem(
                getState(),
                RICE_SHOPPING_ID,
            ).purchased,
        ).toBe(true)

        expect(
            getState().purchaseApplications,
        ).toHaveLength(1)

        expect(
            getInventoryStock(
                getState(),
                RICE_INVENTORY_ID,
            ),
        ).toBe(0)

        expectShoppingProgress(2, 7)
    })

    /* ========================================
       SP09 - CANCEL RESET
       ======================================== */

    it('SP09 - should preserve all shared changes when reset is cancelled', async () => {
        const {
            user,
            getState,
            executeAction,
        } = renderShoppingPage()

        await increaseShoppingQuantity(
            user,
            MILK_NAME,
        )

        executeAction({
            type: 'inventory/adjust-stock',
            payload: {
                adjustment: {
                    homeProductId:
                        MILK_INVENTORY_ID,
                    delta: 2,
                    reason: 'manual',
                },
                movementId:
                    'sp09-milk-stock-increase',
                metadata: createTestMetadata(),
            },
        })

        const modifiedState = getState()

        expect(
            getShoppingItem(
                modifiedState,
                MILK_SHOPPING_ID,
            ).quantity,
        ).toBe(4)

        expect(
            getInventoryStock(
                modifiedState,
                MILK_INVENTORY_ID,
            ),
        ).toBe(3)

        const dialog =
            await openResetDialog(user)

        await user.click(
            within(dialog).getByRole('button', {
                name: 'Cancelar',
            }),
        )

        expect(
            screen.queryByRole('dialog', {
                name: 'Restablecer demostración',
            }),
        ).not.toBeInTheDocument()

        expect(getState()).toEqual(
            modifiedState,
        )

        expectShoppingProgress(2, 6)
    })

    /* ========================================
       SP10 - CONFIRM SHARED RESET
       ======================================== */

    it('SP10 - should restore shopping, inventory, movements and purchase applications after reset confirmation', async () => {
        const initialState =
            createHomeDataFixture()

        const {
            user,
            getState,
            executeAction,
        } = renderShoppingPage(initialState)

        await increaseShoppingQuantity(
            user,
            MILK_NAME,
        )

        await markProductPurchased(
            user,
            MILK_NAME,
        )

        executeAction({
            type: 'purchase/apply',
            payload: {
                shoppingItemId: MILK_SHOPPING_ID,
                applicationId:
                    'sp10-milk-application',
                movementId:
                    'sp10-milk-purchase-movement',
                metadata: createTestMetadata(),
            },
        })

        expect(
            getInventoryStock(
                getState(),
                MILK_INVENTORY_ID,
            ),
        ).toBe(5)

        expect(
            getState().purchaseApplications,
        ).toHaveLength(1)

        expectShoppingProgress(3, 6)

        await user.type(
            getListSearch(),
            'Leche',
        )

        const dialog =
            await openResetDialog(user)

        await user.click(
            within(dialog).getByRole('button', {
                name: 'Restablecer',
            }),
        )

        expect(
            screen.queryByRole('dialog', {
                name: 'Restablecer demostración',
            }),
        ).not.toBeInTheDocument()

        expect(getState()).toEqual({
            ...initialState,
            demoVersion:
                initialState.demoVersion + 1,
        })

        expect(
            getInventoryStock(
                getState(),
                MILK_INVENTORY_ID,
            ),
        ).toBe(1)

        expect(
            getShoppingItem(
                getState(),
                MILK_SHOPPING_ID,
            ),
        ).toMatchObject({
            quantity: 3,
            purchased: false,
        })

        expect(
            getState().purchaseApplications,
        ).toHaveLength(0)

        expect(
            getListSearch(),
        ).toHaveValue('')

        expect(
            getPendingProduct(MILK_NAME),
        ).toBeInTheDocument()

        expectShoppingProgress(2, 6)

        expect(
            within(getPendingRegion())
                .getAllByRole('checkbox'),
        ).toHaveLength(4)
    })
})