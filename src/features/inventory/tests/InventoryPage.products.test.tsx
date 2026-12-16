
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

import {
    createHomeDataFixture,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
    InventoryPage,
} from '../pages/InventoryPage'

/* =========================================
   INVENTORY PAGE
   PRODUCT INTEGRATION TESTS
   ========================================= */

type TestUser = ReturnType<typeof userEvent.setup>

const NEW_PRODUCT_ID = 'product-6'
const NEW_PRODUCT_NAME = 'Pan integral'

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
   RENDER HELPER
   ========================================= */

function renderInventoryPage() {
    const user = userEvent.setup()

    const initialState =
        createHomeDataFixture()

    const result = render(
        <HomeDataProvider initialState={initialState}>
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

function getHomeDataState():
    ReturnType<typeof createHomeDataFixture> {
    const content = screen.getByTestId(
        'home-data-state',
    ).textContent

    if (!content) {
        throw new Error(
            'Home data state is unavailable',
        )
    }

    return JSON.parse(content)
}

function getInventoryProduct(
    productId: string,
) {
    const product =
        getHomeDataState().homeProducts.find(
            (item) => item.productId === productId,
        )

    if (!product) {
        throw new Error(
            `Inventory product not found: ${productId}`,
        )
    }

    return product
}

/* =========================================
   ADD PRODUCT HELPERS
   ========================================= */

function getAddProductDialog() {
    return screen.getByRole('dialog', {
        name: 'Añadir a mi despensa',
    })
}

async function openAddProductDialog(
    user: TestUser,
) {
    await user.click(
        screen.getByRole('button', {
            name: 'Añadir producto',
        }),
    )

    return getAddProductDialog()
}

function getCatalogSearch() {
    return within(
        getAddProductDialog(),
    ).getByRole('searchbox', {
        name: 'Buscar producto',
    })
}

function getCatalogProductButton(
    productName: string,
) {
    return within(
        getAddProductDialog(),
    ).getByRole('button', {
        name: (name) =>
            name.startsWith(productName),
    })
}

function getAddSubmitButton() {
    return within(
        getAddProductDialog(),
    ).getByRole('button', {
        name: 'Añadir a la despensa',
    })
}

function getInitialStockInput() {
    return within(
        getAddProductDialog(),
    ).getByRole('textbox', {
        name: 'Stock inicial',
    })
}

function getMinimumStockInput() {
    return within(
        getAddProductDialog(),
    ).getByRole('textbox', {
        name: 'Stock mínimo',
    })
}

function getLocationButton(
    locationName: string,
) {
    const group = within(
        getAddProductDialog(),
    ).getByRole('group', {
        name: 'Ubicación',
    })

    return within(group).getByRole('button', {
        name: locationName,
    })
}

async function searchCatalog(
    user: TestUser,
    query: string,
) {
    await user.clear(
        getCatalogSearch(),
    )

    await user.type(
        getCatalogSearch(),
        query,
    )
}

async function selectCatalogProduct(
    user: TestUser,
    productName = NEW_PRODUCT_NAME,
) {
    await searchCatalog(
        user,
        productName,
    )

    await user.click(
        getCatalogProductButton(productName),
    )
}

async function replaceInputValue(
    user: TestUser,
    input: HTMLElement,
    value: string,
) {
    await user.clear(input)

    if (value !== '') {
        await user.type(input, value)
    }
}

async function prepareNewProduct(
    user: TestUser,
) {
    await openAddProductDialog(user)

    await selectCatalogProduct(user)
}

/* =========================================
   BLOCK C.1
   CATALOG SEARCH AND SELECTION
   ========================================= */

describe('InventoryPage product catalog', () => {
    it('should disable submission without a selected product', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        expect(
            getAddSubmitButton(),
        ).toBeDisabled()
    })

    it('should display an empty catalog search initially', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        expect(
            getCatalogSearch(),
        ).toHaveValue('')
    })

    it('should find a catalog product by name', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        await searchCatalog(
            user,
            NEW_PRODUCT_NAME,
        )

        expect(
            getCatalogProductButton(
                NEW_PRODUCT_NAME,
            ),
        ).toBeInTheDocument()
    })

    it('should ignore uppercase differences in catalog search', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        await searchCatalog(
            user,
            'PAN INTEGRAL',
        )

        expect(
            getCatalogProductButton(
                NEW_PRODUCT_NAME,
            ),
        ).toBeInTheDocument()
    })

    it('should ignore accents in catalog search', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        await searchCatalog(
            user,
            'cafe molido',
        )

        expect(
            getCatalogProductButton(
                'Café molido',
            ),
        ).toBeInTheDocument()
    })

    it('should display an empty catalog result when no product matches', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        await searchCatalog(
            user,
            'producto inexistente',
        )

        expect(
            within(
                getAddProductDialog(),
            ).getByText(
                'No encontramos productos',
            ),
        ).toBeInTheDocument()

        expect(
            getAddSubmitButton(),
        ).toBeDisabled()
    })

    it('should expand and collapse catalog results', async () => {
        const { user } = renderInventoryPage()

        const dialog =
            await openAddProductDialog(user)

        const catalog = within(dialog).getByRole(
            'region',
            {
                name: 'Buscar en el catálogo',
            },
        )

        expect(
            within(catalog).getAllByRole('listitem'),
        ).toHaveLength(6)

        await user.click(
            within(catalog).getByRole('button', {
                name: 'Ver los 12 resultados',
            }),
        )

        expect(
            within(catalog).getAllByRole('listitem'),
        ).toHaveLength(12)

        await user.click(
            within(catalog).getByRole('button', {
                name: 'Mostrar menos',
            }),
        )

        expect(
            within(catalog).getAllByRole('listitem'),
        ).toHaveLength(6)
    })

    it('should mark a catalog product as selected', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        expect(
            getCatalogProductButton(
                NEW_PRODUCT_NAME,
            ),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it('should clear the selected product when changing search', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await searchCatalog(
            user,
            'Café molido',
        )

        expect(
            within(
                getAddProductDialog(),
            ).queryByRole('textbox', {
                name: 'Stock inicial',
            }),
        ).not.toBeInTheDocument()

        expect(
            getAddSubmitButton(),
        ).toBeDisabled()
    })

    it('should clear the selection using the change action', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            within(
                getAddProductDialog(),
            ).getByRole('button', {
                name: 'Cambiar',
            }),
        )

        expect(
            getAddSubmitButton(),
        ).toBeDisabled()

        expect(
            getCatalogProductButton(
                NEW_PRODUCT_NAME,
            ),
        ).toHaveAttribute(
            'aria-pressed',
            'false',
        )
    })
})

/* =========================================
   BLOCK C.1
   DUPLICATE PRODUCT PROTECTION
   ========================================= */

describe('InventoryPage duplicate products', () => {
    it('should identify a product already in the inventory', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        await searchCatalog(
            user,
            'Leche entera',
        )

        expect(
            getCatalogProductButton(
                'Leche entera',
            ),
        ).toHaveTextContent(
            'Ya está en tu despensa',
        )
    })

    it('should prevent adding an existing product', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await openAddProductDialog(user)

        await selectCatalogProduct(
            user,
            'Leche entera',
        )

        expect(
            within(
                getAddProductDialog(),
            ).getByText(
                'Este producto ya existe',
            ),
        ).toBeInTheDocument()

        expect(
            getAddSubmitButton(),
        ).toBeDisabled()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })

    it('should hide stock configuration for existing products', async () => {
        const { user } = renderInventoryPage()

        await openAddProductDialog(user)

        await selectCatalogProduct(
            user,
            'Leche entera',
        )

        expect(
            within(
                getAddProductDialog(),
            ).queryByRole('textbox', {
                name: 'Stock inicial',
            }),
        ).not.toBeInTheDocument()

        expect(
            within(
                getAddProductDialog(),
            ).queryByRole('textbox', {
                name: 'Stock mínimo',
            }),
        ).not.toBeInTheDocument()
    })

    it('should prevent adding the same product twice after a successful addition', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            getAddSubmitButton(),
        )

        await openAddProductDialog(user)

        await selectCatalogProduct(user)

        expect(
            getAddSubmitButton(),
        ).toBeDisabled()

        const products =
            getHomeDataState().homeProducts.filter(
                (item) =>
                    item.productId === NEW_PRODUCT_ID,
            )

        expect(products).toHaveLength(1)
    })
})

/* =========================================
   BLOCK C.1
   DEFAULT PRODUCT CONFIGURATION
   ========================================= */

describe('InventoryPage new product defaults', () => {
    it('should initialize stock to zero', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        expect(
            getInitialStockInput(),
        ).toHaveValue('0')
    })

    it('should initialize minimum stock to one', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        expect(
            getMinimumStockInput(),
        ).toHaveValue('1')
    })

    it('should initialize location as unassigned', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        expect(
            getLocationButton('Sin ubicación'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it('should enable submission with valid default values', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        expect(
            getAddSubmitButton(),
        ).toBeEnabled()
    })
})

/* =========================================
   BLOCK C.1
   QUANTITY VALIDATION
   ========================================= */

describe('InventoryPage new product validation', () => {
    it.each([
        '',
        '-1',
        '1.5',
        'abc',
        '2147483648',
    ])(
        'should reject invalid initial stock "%s"',
        async (value) => {
            const {
                user,
                initialState,
            } = renderInventoryPage()

            await prepareNewProduct(user)

            await replaceInputValue(
                user,
                getInitialStockInput(),
                value,
            )

            expect(
                getAddSubmitButton(),
            ).toBeDisabled()

            expect(
                within(
                    getAddProductDialog(),
                ).getByText(
                    'Introduce un entero válido.',
                ),
            ).toBeInTheDocument()

            expect(
                getHomeDataState(),
            ).toEqual(initialState)
        },
    )

    it.each([
        '',
        '-1',
        '2.5',
        'abc',
        '2147483648',
    ])(
        'should reject invalid minimum stock "%s"',
        async (value) => {
            const {
                user,
                initialState,
            } = renderInventoryPage()

            await prepareNewProduct(user)

            await replaceInputValue(
                user,
                getMinimumStockInput(),
                value,
            )

            expect(
                getAddSubmitButton(),
            ).toBeDisabled()

            expect(
                within(
                    getAddProductDialog(),
                ).getByText(
                    'Introduce un entero válido.',
                ),
            ).toBeInTheDocument()

            expect(
                getHomeDataState(),
            ).toEqual(initialState)
        },
    )

    it('should accept zero as minimum stock', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getMinimumStockInput(),
            '0',
        )

        expect(
            getAddSubmitButton(),
        ).toBeEnabled()
    })

    it('should accept the maximum supported stock', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '2147483647',
        )

        expect(
            getAddSubmitButton(),
        ).toBeEnabled()
    })

    it('should recover after correcting an invalid quantity', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '-1',
        )

        expect(
            getAddSubmitButton(),
        ).toBeDisabled()

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '5',
        )

        expect(
            getAddSubmitButton(),
        ).toBeEnabled()
    })
})

/* =========================================
   BLOCK C.1
   INITIAL STOCK PREVIEW
   ========================================= */

describe('InventoryPage initial stock preview', () => {
    it('should display an empty stock preview initially', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        const preview = within(
            getAddProductDialog(),
        ).getByRole('region', {
            name: 'Estado inicial del producto',
        })

        expect(
            within(preview).getByText('Agotado'),
        ).toBeInTheDocument()

        expect(preview).toHaveTextContent(
            'sin generar un movimiento de cantidad cero',
        )
    })

    it('should display a low stock preview', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '2',
        )

        await replaceInputValue(
            user,
            getMinimumStockInput(),
            '5',
        )

        const preview = within(
            getAddProductDialog(),
        ).getByRole('region', {
            name: 'Estado inicial del producto',
        })

        expect(
            within(preview).getByText(
                'Stock bajo',
            ),
        ).toBeInTheDocument()
    })

    it('should display a sufficient stock preview', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '5',
        )

        const preview = within(
            getAddProductDialog(),
        ).getByRole('region', {
            name: 'Estado inicial del producto',
        })

        expect(
            within(preview).getByText(
                'Stock suficiente',
            ),
        ).toBeInTheDocument()

        expect(preview).toHaveTextContent(
            'Se registrará un movimiento de stock inicial.',
        )
    })

    it('should hide the preview when quantities are invalid', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '-1',
        )

        expect(
            within(
                getAddProductDialog(),
            ).queryByRole('region', {
                name: 'Estado inicial del producto',
            }),
        ).not.toBeInTheDocument()
    })
})

/* =========================================
   BLOCK C.1
   PRODUCT CREATION
   ========================================= */

describe('InventoryPage product creation', () => {
    it('should add a new product to the shared inventory', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            getAddSubmitButton(),
        )

        const state = getHomeDataState()

        expect(
            state.homeProducts,
        ).toHaveLength(
            initialState.homeProducts.length + 1,
        )

        expect(
            getInventoryProduct(NEW_PRODUCT_ID),
        ).toMatchObject({
            homeId: initialState.homeId,
            productId: NEW_PRODUCT_ID,
            stock: 0,
            minStock: 1,
            location: null,
        })
    })

    it('should close the dialog after adding a product', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            getAddSubmitButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()
    })

    it('should render the newly added product in the inventory', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            getAddSubmitButton(),
        )

        const list = screen.getByRole('list', {
            name: 'Productos de la despensa',
        })

        expect(
            within(list).getByText(
                NEW_PRODUCT_NAME,
                {
                    exact: true,
                },
            ),
        ).toBeInTheDocument()

        expect(
            within(list).getAllByRole('listitem'),
        ).toHaveLength(8)
    })

    it('should not create a stock movement for zero initial stock', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            getAddSubmitButton(),
        )

        expect(
            getHomeDataState().stockMovements,
        ).toEqual(
            initialState.stockMovements,
        )
    })

    it('should register an initial movement for positive stock', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '5',
        )

        await user.click(
            getAddSubmitButton(),
        )

        const state = getHomeDataState()

        const product =
            getInventoryProduct(NEW_PRODUCT_ID)

        expect(product.stock).toBe(5)

        expect(
            state.stockMovements,
        ).toHaveLength(
            initialState.stockMovements.length + 1,
        )

        const movements =
            state.stockMovements.filter(
                (movement) =>
                    movement.homeProductId === product.id,
            )

        expect(movements).toHaveLength(1)

        expect(movements[0]).toMatchObject({
            homeProductId: product.id,
            delta: 5,
            stockAfter: 5,
            reason: 'initial',
            userId: null,
        })
    })

    it('should save the configured minimum stock', async () => {
        const { user } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getMinimumStockInput(),
            '4',
        )

        await user.click(
            getAddSubmitButton(),
        )

        expect(
            getInventoryProduct(NEW_PRODUCT_ID),
        ).toMatchObject({
            stock: 0,
            minStock: 4,
        })
    })

    it.each([
        ['Nevera', 'fridge'],
        ['Congelador', 'freezer'],
        ['Despensa', 'pantry'],
        ['Otros', 'other'],
    ] as const)(
        'should save the selected location %s',
        async (label, location) => {
            const { user } = renderInventoryPage()

            await prepareNewProduct(user)

            await user.click(
                getLocationButton(label),
            )

            expect(
                getLocationButton(label),
            ).toHaveAttribute(
                'aria-pressed',
                'true',
            )

            await user.click(
                getAddSubmitButton(),
            )

            expect(
                getInventoryProduct(NEW_PRODUCT_ID)
                    .location,
            ).toBe(location)
        },
    )

    it('should preserve the catalog and shopping list when adding a product', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            getAddSubmitButton(),
        )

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
    })

    it('should preserve existing inventory products', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await prepareNewProduct(user)

        await user.click(
            getAddSubmitButton(),
        )

        const existingProducts =
            getHomeDataState().homeProducts.filter(
                (item) =>
                    item.productId !== NEW_PRODUCT_ID,
            )

        expect(existingProducts).toEqual(
            initialState.homeProducts,
        )
    })

    it('should preserve shared state when cancelling product creation', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await prepareNewProduct(user)

        await replaceInputValue(
            user,
            getInitialStockInput(),
            '10',
        )

        await replaceInputValue(
            user,
            getMinimumStockInput(),
            '5',
        )

        await user.click(
            getLocationButton('Despensa'),
        )

        await user.click(
            within(
                getAddProductDialog(),
            ).getByRole('button', {
                name: 'Cancelar',
            }),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)
    })
})


/* =========================================
   BLOCK C.2
   EDIT PRODUCT CONSTANTS
   ========================================= */

const EDIT_PRODUCT_ID = 'product-1'
const EDIT_PRODUCT_NAME = 'Leche entera'

/* =========================================
   EDIT PRODUCT HELPERS
   ========================================= */

function getInventoryProductCard(
    productName = EDIT_PRODUCT_NAME,
) {
    return screen.getByRole('article', {
        name: productName,
    })
}

function getProductOptionsButton(
    productName = EDIT_PRODUCT_NAME,
) {
    return within(
        getInventoryProductCard(productName),
    ).getByRole('button', {
        name: `Opciones de ${productName}`,
    })
}

function getEditProductDialog() {
    return screen.getByRole('dialog', {
        name: 'Configurar producto',
    })
}

async function openEditProductDialog(
    user: TestUser,
    productName = EDIT_PRODUCT_NAME,
) {
    await user.click(
        getProductOptionsButton(productName),
    )

    const operations = within(
        getInventoryProductCard(productName),
    ).getByRole('group', {
        name: `Operaciones de ${productName}`,
    })

    await user.click(
        within(operations).getByRole('button', {
            name: 'Configurar producto',
        }),
    )

    return getEditProductDialog()
}

function getEditMinimumInput() {
    return within(
        getEditProductDialog(),
    ).getByRole('textbox', {
        name: /^Stock mínimo/,
    })
}

function getEditSaveButton() {
    return within(
        getEditProductDialog(),
    ).getByRole('button', {
        name: 'Guardar cambios',
    })
}

function getEditCancelButton() {
    return within(
        getEditProductDialog(),
    ).getByRole('button', {
        name: 'Cancelar',
    })
}

function getEditLocationButton(
    locationName: string,
) {
    const group = within(
        getEditProductDialog(),
    ).getByRole('group', {
        name: 'Ubicación',
    })

    return within(group).getByRole('button', {
        name: locationName,
    })
}

function getEditPreview() {
    return within(
        getEditProductDialog(),
    ).getByRole('region', {
        name: 'Previsión de la configuración',
    })
}

async function changeMinimumStock(
    user: TestUser,
    value: string,
) {
    await replaceInputValue(
        user,
        getEditMinimumInput(),
        value,
    )
}

/* =========================================
   BLOCK C.2
   EDIT PRODUCT INITIALIZATION
   6 TESTS
   ========================================= */

describe('InventoryPage edit initialization', () => {
    it('should open the product configuration dialog', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        expect(
            getEditProductDialog(),
        ).toBeInTheDocument()
    })

    it('should display the selected product identity', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        const product = within(
            getEditProductDialog(),
        ).getByRole('region', {
            name: 'Producto seleccionado',
        })

        expect(
            within(product).getByText(
                EDIT_PRODUCT_NAME,
                { exact: true },
            ),
        ).toBeInTheDocument()
    })

    it('should initialize the current minimum stock', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        expect(
            getEditMinimumInput(),
        ).toHaveValue('3')
    })

    it('should initialize the current storage location', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        expect(
            getEditLocationButton('Nevera'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it('should disable saving when no changes exist', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        expect(
            getEditSaveButton(),
        ).toBeDisabled()

        expect(
            within(
                getEditProductDialog(),
            ).getByText(
                'No hay cambios pendientes.',
            ),
        ).toBeInTheDocument()
    })

    it('should display the current stock as protected information', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        const product = within(
            getEditProductDialog(),
        ).getByRole('region', {
            name: 'Producto seleccionado',
        })

        expect(
            within(product).getByText(
                'Stock actual',
            ),
        ).toBeInTheDocument()

        expect(
            within(product).getByText(
                'No se modificará',
            ),
        ).toBeInTheDocument()

        expect(
            within(product).queryByRole('textbox'),
        ).not.toBeInTheDocument()
    })
})

/* =========================================
   BLOCK C.2
   MINIMUM STOCK VALIDATION
   9 TESTS
   ========================================= */

describe('InventoryPage edit minimum validation', () => {
    it.each([
        '',
        '-1',
        '1.5',
        'abc',
        '2147483648',
    ])(
        'should reject invalid minimum stock "%s"',
        async (value) => {
            const {
                user,
                initialState,
            } = renderInventoryPage()

            await openEditProductDialog(user)

            await changeMinimumStock(
                user,
                value,
            )

            expect(
                getEditSaveButton(),
            ).toBeDisabled()

            expect(
                within(
                    getEditProductDialog(),
                ).getByText(
                    'Introduce un entero entre 0 y 2147483647.',
                ),
            ).toBeInTheDocument()

            expect(
                getHomeDataState(),
            ).toEqual(initialState)
        },
    )

    it('should accept zero as the new minimum stock', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '0')

        expect(
            getEditSaveButton(),
        ).toBeEnabled()
    })

    it('should accept the maximum supported minimum stock', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(
            user,
            '2147483647',
        )

        expect(
            getEditSaveButton(),
        ).toBeEnabled()
    })

    it('should recover after correcting an invalid minimum stock', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '-1')

        expect(
            getEditSaveButton(),
        ).toBeDisabled()

        await changeMinimumStock(user, '5')

        expect(
            getEditSaveButton(),
        ).toBeEnabled()
    })

    it('should disable saving when the original minimum is restored', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '5')

        expect(
            getEditSaveButton(),
        ).toBeEnabled()

        await changeMinimumStock(user, '3')

        expect(
            getEditSaveButton(),
        ).toBeDisabled()
    })
})

/* =========================================
   BLOCK C.2
   STORAGE LOCATION CONFIGURATION
   6 TESTS
   ========================================= */

describe('InventoryPage edit storage location', () => {
    it.each([
        ['Congelador', 'freezer'],
        ['Despensa', 'pantry'],
        ['Otros', 'other'],
        ['Sin ubicación', null],
    ] as const)(
        'should save the new storage location %s',
        async (label, location) => {
            const { user } = renderInventoryPage()

            await openEditProductDialog(user)

            await user.click(
                getEditLocationButton(label),
            )

            expect(
                getEditLocationButton(label),
            ).toHaveAttribute(
                'aria-pressed',
                'true',
            )

            expect(
                getEditSaveButton(),
            ).toBeEnabled()

            await user.click(
                getEditSaveButton(),
            )

            expect(
                getInventoryProduct(
                    EDIT_PRODUCT_ID,
                ).location,
            ).toBe(location)
        },
    )

    it('should disable saving when the original location is restored', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await user.click(
            getEditLocationButton('Despensa'),
        )

        expect(
            getEditSaveButton(),
        ).toBeEnabled()

        await user.click(
            getEditLocationButton('Nevera'),
        )

        expect(
            getEditSaveButton(),
        ).toBeDisabled()
    })

    it('should preserve the minimum stock when changing only the location', async () => {
        const { user } = renderInventoryPage()

        const original =
            getInventoryProduct(EDIT_PRODUCT_ID)

        await openEditProductDialog(user)

        await user.click(
            getEditLocationButton('Despensa'),
        )

        await user.click(
            getEditSaveButton(),
        )

        expect(
            getInventoryProduct(EDIT_PRODUCT_ID),
        ).toMatchObject({
            minStock: original.minStock,
            location: 'pantry',
        })
    })
})

/* =========================================
   BLOCK C.2
   CONFIGURATION PREVIEW
   5 TESTS
   ========================================= */

describe('InventoryPage edit configuration preview', () => {
    it('should display the initial low stock status', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        expect(
            within(
                getEditPreview(),
            ).getByText(
                'Stock bajo',
                { exact: true },
            ),
        ).toBeInTheDocument()
    })

    it('should display sufficient stock when the minimum is reduced', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '1')

        expect(
            within(
                getEditPreview(),
            ).getByText(
                'Stock suficiente',
                { exact: true },
            ),
        ).toBeInTheDocument()
    })

    it('should explain the absence of a minimum requirement', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '0')

        expect(
            within(
                getEditPreview(),
            ).getByText(
                'El producto no tendrá un mínimo exigido.',
            ),
        ).toBeInTheDocument()

        expect(
            within(
                getEditPreview(),
            ).queryByRole('progressbar'),
        ).not.toBeInTheDocument()
    })

    it('should display the previous and new storage locations', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await user.click(
            getEditLocationButton('Despensa'),
        )

        const preview = getEditPreview()

        expect(
            within(preview).getByText(
                'Nevera',
                { exact: true },
            ),
        ).toBeInTheDocument()

        expect(
            within(preview).getByText(
                'Despensa',
                { exact: true },
            ),
        ).toBeInTheDocument()
    })

    it('should indicate unsaved configuration changes', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '5')

        expect(
            within(
                getEditProductDialog(),
            ).getByText(
                'Tienes cambios pendientes de guardar.',
            ),
        ).toBeInTheDocument()
    })
})

/* =========================================
   BLOCK C.2
   SAVE AND CANCEL CONFIGURATION
   6 TESTS
   ========================================= */

describe('InventoryPage edit save and cancel', () => {
    it('should save the new minimum stock', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '6')

        await user.click(
            getEditSaveButton(),
        )

        expect(
            getInventoryProduct(EDIT_PRODUCT_ID)
                .minStock,
        ).toBe(6)
    })

    it('should save minimum stock and location together', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '8')

        await user.click(
            getEditLocationButton('Despensa'),
        )

        await user.click(
            getEditSaveButton(),
        )

        expect(
            getInventoryProduct(EDIT_PRODUCT_ID),
        ).toMatchObject({
            minStock: 8,
            location: 'pantry',
        })
    })

    it('should close the dialog after saving configuration', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '6')

        await user.click(
            getEditSaveButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()
    })

    it('should preserve saved values when reopening configuration', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '7')

        await user.click(
            getEditLocationButton('Despensa'),
        )

        await user.click(
            getEditSaveButton(),
        )

        await openEditProductDialog(user)

        expect(
            getEditMinimumInput(),
        ).toHaveValue('7')

        expect(
            getEditLocationButton('Despensa'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )

        expect(
            getEditSaveButton(),
        ).toBeDisabled()
    })

    it('should discard configuration changes when cancelling', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '10')

        await user.click(
            getEditLocationButton('Otros'),
        )

        await user.click(
            getEditCancelButton(),
        )

        expect(
            screen.queryByRole('dialog'),
        ).not.toBeInTheDocument()

        expect(
            getHomeDataState(),
        ).toEqual(initialState)

        await openEditProductDialog(user)

        expect(
            getEditMinimumInput(),
        ).toHaveValue('3')

        expect(
            getEditLocationButton('Nevera'),
        ).toHaveAttribute(
            'aria-pressed',
            'true',
        )
    })

    it('should update the product card after changing its minimum stock', async () => {
        const { user } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '1')

        await user.click(
            getEditSaveButton(),
        )

        const card =
            getInventoryProductCard()

        const progress = within(card).getByRole(
            'progressbar',
            {
                name: `Cumplimiento del stock mínimo de ${EDIT_PRODUCT_NAME}`,
            },
        )

        expect(progress).toHaveAttribute(
            'aria-valuetext',
            'Stock actual: 1 litro. Mínimo: 1 litro.',
        )
    })
})

/* =========================================
   BLOCK C.2
   CONFIGURATION DATA INTEGRITY
   5 TESTS
   ========================================= */

describe('InventoryPage edit data integrity', () => {
    it('should preserve the current stock after editing configuration', async () => {
        const { user } = renderInventoryPage()

        const original =
            getInventoryProduct(EDIT_PRODUCT_ID)

        await openEditProductDialog(user)

        await changeMinimumStock(user, '10')

        await user.click(
            getEditLocationButton('Despensa'),
        )

        await user.click(
            getEditSaveButton(),
        )

        const updated =
            getInventoryProduct(EDIT_PRODUCT_ID)

        expect(updated.stock).toBe(
            original.stock,
        )

        expect(updated.minStock).toBe(10)

        expect(updated.location).toBe('pantry')
    })

    it('should preserve the complete stock movement history', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '9')

        await user.click(
            getEditSaveButton(),
        )

        expect(
            getHomeDataState().stockMovements,
        ).toEqual(
            initialState.stockMovements,
        )
    })

    it('should preserve the identity and ownership of the inventory product', async () => {
        const { user } = renderInventoryPage()

        const original =
            getInventoryProduct(EDIT_PRODUCT_ID)

        await openEditProductDialog(user)

        await changeMinimumStock(user, '5')

        await user.click(
            getEditSaveButton(),
        )

        const updated =
            getInventoryProduct(EDIT_PRODUCT_ID)

        expect(updated).toMatchObject({
            id: original.id,
            homeId: original.homeId,
            productId: original.productId,
            createdBy: original.createdBy,
            stock: original.stock,
        })
    })

    it('should preserve all other inventory products', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '6')

        await user.click(
            getEditSaveButton(),
        )

        const state = getHomeDataState()

        expect(
            state.homeProducts,
        ).toHaveLength(
            initialState.homeProducts.length,
        )

        const otherProducts =
            state.homeProducts.filter(
                (item) =>
                    item.productId !== EDIT_PRODUCT_ID,
            )

        const originalProducts =
            initialState.homeProducts.filter(
                (item) =>
                    item.productId !== EDIT_PRODUCT_ID,
            )

        expect(otherProducts).toEqual(
            originalProducts,
        )
    })

    it('should preserve catalog, categories, shopping items and purchase applications', async () => {
        const {
            user,
            initialState,
        } = renderInventoryPage()

        await openEditProductDialog(user)

        await changeMinimumStock(user, '12')

        await user.click(
            getEditLocationButton('Otros'),
        )

        await user.click(
            getEditSaveButton(),
        )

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
   BLOCK C.3
   SHARED STATE INTEGRITY
   ========================================= */

const SECOND_NEW_PRODUCT_ID = 'product-8'
const SECOND_NEW_PRODUCT_NAME = 'Café molido'

/* =========================================
   SHARED STATE SCENARIO HELPERS
   ========================================= */

async function addConfiguredProduct(
  user: TestUser,
  productName = NEW_PRODUCT_NAME,
  stock = '5',
  minimum = '2',
  location = 'Despensa',
) {
  await openAddProductDialog(user)

  await selectCatalogProduct(
    user,
    productName,
  )

  await replaceInputValue(
    user,
    getInitialStockInput(),
    stock,
  )

  await replaceInputValue(
    user,
    getMinimumStockInput(),
    minimum,
  )

  await user.click(
    getLocationButton(location),
  )

  await user.click(
    getAddSubmitButton(),
  )

  expect(
    screen.queryByRole('dialog'),
  ).not.toBeInTheDocument()
}

async function editConfiguredProduct(
  user: TestUser,
  productName: string,
  minimum: string,
  location: string,
) {
  await openEditProductDialog(
    user,
    productName,
  )

  await changeMinimumStock(
    user,
    minimum,
  )

  await user.click(
    getEditLocationButton(location),
  )

  await user.click(
    getEditSaveButton(),
  )

  expect(
    screen.queryByRole('dialog'),
  ).not.toBeInTheDocument()
}

function getMovementsForProduct(
  productId: string,
) {
  const product =
    getInventoryProduct(productId)

  return getHomeDataState()
    .stockMovements.filter(
      (movement) =>
        movement.homeProductId === product.id,
    )
}

/* =========================================
   BLOCK C.3
   CREATE AND EDIT SEQUENCES
   5 TESTS
   ========================================= */

describe('InventoryPage create and edit sequences', () => {
  it('should allow editing a newly added inventory product', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    await openEditProductDialog(
      user,
      NEW_PRODUCT_NAME,
    )

    expect(
      getEditMinimumInput(),
    ).toHaveValue('2')

    expect(
      getEditLocationButton('Despensa'),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('should preserve initial stock when editing a newly added product', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '8',
      'Nevera',
    )

    expect(
      getInventoryProduct(NEW_PRODUCT_ID),
    ).toMatchObject({
      stock: 5,
      minStock: 8,
      location: 'fridge',
    })
  })

  it('should preserve the generated inventory identity after editing', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    const created =
      getInventoryProduct(NEW_PRODUCT_ID)

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '6',
      'Congelador',
    )

    const updated =
      getInventoryProduct(NEW_PRODUCT_ID)

    expect(updated).toMatchObject({
      id: created.id,
      homeId: created.homeId,
      productId: created.productId,
      createdBy: created.createdBy,
      stock: created.stock,
      minStock: 6,
      location: 'freezer',
    })
  })

  it('should preserve the initial stock movement after configuration changes', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    const initialMovements =
      getMovementsForProduct(
        NEW_PRODUCT_ID,
      )

    expect(initialMovements).toHaveLength(1)

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '10',
      'Otros',
    )

    expect(
      getMovementsForProduct(
        NEW_PRODUCT_ID,
      ),
    ).toEqual(initialMovements)
  })

  it('should not create movements when editing a product added with zero stock', async () => {
    const {
      user,
      initialState,
    } = renderInventoryPage()

    await addConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '0',
      '1',
      'Despensa',
    )

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '4',
      'Nevera',
    )

    expect(
      getInventoryProduct(NEW_PRODUCT_ID),
    ).toMatchObject({
      stock: 0,
      minStock: 4,
      location: 'fridge',
    })

    expect(
      getMovementsForProduct(
        NEW_PRODUCT_ID,
      ),
    ).toHaveLength(0)

    expect(
      getHomeDataState().stockMovements,
    ).toEqual(
      initialState.stockMovements,
    )
  })
})

/* =========================================
   BLOCK C.3
   CONSECUTIVE OPERATIONS
   5 TESTS
   ========================================= */

describe('InventoryPage consecutive product operations', () => {
  it('should preserve both products after consecutive additions', async () => {
    const {
      user,
      initialState,
    } = renderInventoryPage()

    await addConfiguredProduct(user)

    await addConfiguredProduct(
      user,
      SECOND_NEW_PRODUCT_NAME,
      '3',
      '2',
      'Despensa',
    )

    const state = getHomeDataState()

    expect(
      state.homeProducts,
    ).toHaveLength(
      initialState.homeProducts.length + 2,
    )

    expect(
      getInventoryProduct(NEW_PRODUCT_ID),
    ).toMatchObject({
      stock: 5,
      minStock: 2,
      location: 'pantry',
    })

    expect(
      getInventoryProduct(
        SECOND_NEW_PRODUCT_ID,
      ),
    ).toMatchObject({
      stock: 3,
      minStock: 2,
      location: 'pantry',
    })
  })

  it('should generate independent identities for consecutive additions', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    await addConfiguredProduct(
      user,
      SECOND_NEW_PRODUCT_NAME,
      '3',
      '1',
      'Despensa',
    )

    const first =
      getInventoryProduct(NEW_PRODUCT_ID)

    const second =
      getInventoryProduct(
        SECOND_NEW_PRODUCT_ID,
      )

    expect(first.id).not.toBe(second.id)

    const firstMovements =
      getMovementsForProduct(
        NEW_PRODUCT_ID,
      )

    const secondMovements =
      getMovementsForProduct(
        SECOND_NEW_PRODUCT_ID,
      )

    expect(firstMovements).toHaveLength(1)
    expect(secondMovements).toHaveLength(1)

    expect(firstMovements[0]?.id).not.toBe(
      secondMovements[0]?.id,
    )

    expect(firstMovements[0]).toMatchObject({
      homeProductId: first.id,
      delta: 5,
      stockAfter: 5,
      reason: 'initial',
    })

    expect(secondMovements[0]).toMatchObject({
      homeProductId: second.id,
      delta: 3,
      stockAfter: 3,
      reason: 'initial',
    })
  })

  it('should preserve the latest configuration after repeated edits', async () => {
    const { user } = renderInventoryPage()

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '5',
      'Despensa',
    )

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '8',
      'Congelador',
    )

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '2',
      'Otros',
    )

    expect(
      getInventoryProduct(EDIT_PRODUCT_ID),
    ).toMatchObject({
      stock: 1,
      minStock: 2,
      location: 'other',
    })

    await openEditProductDialog(user)

    expect(
      getEditMinimumInput(),
    ).toHaveValue('2')

    expect(
      getEditLocationButton('Otros'),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('should preserve changes made to different existing products', async () => {
    const { user } = renderInventoryPage()

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '7',
      'Despensa',
    )

    const updatedMilk =
      getInventoryProduct(EDIT_PRODUCT_ID)

    await editConfiguredProduct(
      user,
      'Huevos',
      '12',
      'Otros',
    )

    expect(
      getInventoryProduct(EDIT_PRODUCT_ID),
    ).toEqual(updatedMilk)

    expect(
      getInventoryProduct('product-4'),
    ).toMatchObject({
      stock: 2,
      minStock: 12,
      location: 'other',
    })
  })

  it('should preserve previous edits when adding another product', async () => {
    const { user } = renderInventoryPage()

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '9',
      'Despensa',
    )

    const updatedMilk =
      getInventoryProduct(EDIT_PRODUCT_ID)

    await addConfiguredProduct(user)

    expect(
      getInventoryProduct(EDIT_PRODUCT_ID),
    ).toEqual(updatedMilk)

    expect(
      getInventoryProduct(NEW_PRODUCT_ID),
    ).toMatchObject({
      stock: 5,
      minStock: 2,
      location: 'pantry',
    })
  })
})

/* =========================================
   BLOCK C.3
   CROSS MODULE DATA INTEGRITY
   5 TESTS
   ========================================= */

describe('InventoryPage shared module integrity', () => {
  it('should preserve the complete catalog after combined operations', async () => {
    const {
      user,
      initialState,
    } = renderInventoryPage()

    await addConfiguredProduct(user)

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '8',
      'Nevera',
    )

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '5',
      'Otros',
    )

    expect(
      getHomeDataState().catalog,
    ).toEqual(initialState.catalog)

    expect(
      getHomeDataState().categories,
    ).toEqual(initialState.categories)
  })

  it('should preserve shopping items after combined inventory operations', async () => {
    const {
      user,
      initialState,
    } = renderInventoryPage()

    await addConfiguredProduct(user)

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '10',
      'Nevera',
    )

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '1',
      'Despensa',
    )

    expect(
      getHomeDataState().shoppingItems,
    ).toEqual(initialState.shoppingItems)
  })

  it('should preserve purchase application records after combined operations', async () => {
    const {
      user,
      initialState,
    } = renderInventoryPage()

    await addConfiguredProduct(user)

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '8',
      'Otros',
    )

    expect(
      getHomeDataState().purchaseApplications,
    ).toEqual(
      initialState.purchaseApplications,
    )
  })

  it('should maintain unique inventory and movement identifiers', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    await addConfiguredProduct(
      user,
      SECOND_NEW_PRODUCT_NAME,
      '3',
      '1',
      'Despensa',
    )

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '7',
      'Nevera',
    )

    const state = getHomeDataState()

    const inventoryIds =
      state.homeProducts.map(
        (item) => item.id,
      )

    const inventoryProductKeys =
      state.homeProducts.map(
        (item) =>
          `${item.homeId}:${item.productId}`,
      )

    const movementIds =
      state.stockMovements.map(
        (movement) => movement.id,
      )

    expect(
      new Set(inventoryIds).size,
    ).toBe(inventoryIds.length)

    expect(
      new Set(inventoryProductKeys).size,
    ).toBe(inventoryProductKeys.length)

    expect(
      new Set(movementIds).size,
    ).toBe(movementIds.length)
  })

  it('should maintain valid catalog and inventory references', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    await addConfiguredProduct(
      user,
      SECOND_NEW_PRODUCT_NAME,
      '3',
      '1',
      'Despensa',
    )

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '6',
      'Nevera',
    )

    const state = getHomeDataState()

    const catalogIds = new Set(
      state.catalog.map(
        (entry) => entry.product.id,
      ),
    )

    const inventoryIds = new Set(
      state.homeProducts.map(
        (item) => item.id,
      ),
    )

    for (const item of state.homeProducts) {
      expect(item.homeId).toBe(
        state.homeId,
      )

      expect(
        catalogIds.has(item.productId),
      ).toBe(true)
    }

    for (const movement of state.stockMovements) {
      expect(
        inventoryIds.has(
          movement.homeProductId,
        ),
      ).toBe(true)
    }
  })
})

/* =========================================
   BLOCK C.3
   CANCELLATION AND STATE PRESERVATION
   5 TESTS
   ========================================= */

describe('InventoryPage shared state preservation', () => {
  it('should preserve a successful addition when cancelling a subsequent addition', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    const previousState =
      getHomeDataState()

    await openAddProductDialog(user)

    await selectCatalogProduct(
      user,
      SECOND_NEW_PRODUCT_NAME,
    )

    await replaceInputValue(
      user,
      getInitialStockInput(),
      '20',
    )

    await user.click(
      within(
        getAddProductDialog(),
      ).getByRole('button', {
        name: 'Cancelar',
      }),
    )

    expect(
      getHomeDataState(),
    ).toEqual(previousState)
  })

  it('should preserve a newly added product when cancelling its configuration changes', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    const previousState =
      getHomeDataState()

    await openEditProductDialog(
      user,
      NEW_PRODUCT_NAME,
    )

    await changeMinimumStock(
      user,
      '20',
    )

    await user.click(
      getEditLocationButton('Otros'),
    )

    await user.click(
      getEditCancelButton(),
    )

    expect(
      getHomeDataState(),
    ).toEqual(previousState)
  })

  it('should preserve previously saved configuration when cancelling another edit', async () => {
    const { user } = renderInventoryPage()

    await editConfiguredProduct(
      user,
      EDIT_PRODUCT_NAME,
      '7',
      'Despensa',
    )

    const previousState =
      getHomeDataState()

    await openEditProductDialog(user)

    await changeMinimumStock(
      user,
      '15',
    )

    await user.click(
      getEditLocationButton('Nevera'),
    )

    await user.click(
      getEditCancelButton(),
    )

    expect(
      getHomeDataState(),
    ).toEqual(previousState)
  })

  it('should preserve committed state when a duplicate addition is attempted', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '8',
      'Nevera',
    )

    const previousState =
      getHomeDataState()

    await openAddProductDialog(user)

    await selectCatalogProduct(user)

    expect(
      getAddSubmitButton(),
    ).toBeDisabled()

    await user.click(
      within(
        getAddProductDialog(),
      ).getByRole('button', {
        name: 'Cancelar',
      }),
    )

    expect(
      getHomeDataState(),
    ).toEqual(previousState)
  })

  it('should preserve committed state when invalid configuration is entered', async () => {
    const { user } = renderInventoryPage()

    await addConfiguredProduct(user)

    await editConfiguredProduct(
      user,
      NEW_PRODUCT_NAME,
      '6',
      'Otros',
    )

    const previousState =
      getHomeDataState()

    await openEditProductDialog(
      user,
      NEW_PRODUCT_NAME,
    )

    await changeMinimumStock(
      user,
      '-5',
    )

    expect(
      getEditSaveButton(),
    ).toBeDisabled()

    expect(
      getHomeDataState(),
    ).toEqual(previousState)

    await user.click(
      getEditCancelButton(),
    )

    expect(
      getHomeDataState(),
    ).toEqual(previousState)
  })
})

