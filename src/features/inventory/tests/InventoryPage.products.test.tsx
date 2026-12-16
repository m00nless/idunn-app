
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
