

// @vitest-environment jsdom


// @vitest-environment jsdom

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'

import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@testing-library/react'

import type {
  ReactNode,
} from 'react'

import userEvent from '@testing-library/user-event'

import {
  HomeDataProvider,
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  HomeDataAction,
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import {
  ThemeProvider,
  useTheme,
} from '../../../app/providers/ThemeProvider'

import type {
  Theme,
} from '../../../app/providers/ThemeProvider'

import {
  createHomeDataFixture,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  InventoryPage,
} from '../pages/InventoryPage'

/* =========================================
   INVENTORY PAGE
   INTEGRATION TESTS
   IDUNN — FOREST PREMIUM
   ========================================= */

/* =========================================
   TEST CONSTANTS
   ========================================= */

const INITIAL_PRODUCT_NAMES = [
  'Leche entera',
  'Leche semidesnatada',
  'Huevos',
  'Arroz',
  'Manzanas',
  'Tomates',
  'Yogur natural',
] as const

const CATALOG_ONLY_PRODUCT_NAMES = [
  'Leche de avena',
  'Pan integral',
  'Café molido',
  'Zanahorias',
  'Pasta integral',
] as const

const FRIDGE_PRODUCT_NAMES = [
  'Leche entera',
  'Leche semidesnatada',
  'Huevos',
  'Tomates',
  'Yogur natural',
] as const

const PANTRY_PRODUCT_NAMES = [
  'Arroz',
  'Manzanas',
] as const

const DAIRY_PRODUCT_NAMES = [
  'Leche entera',
  'Leche semidesnatada',
  'Yogur natural',
] as const

const MILK_PRODUCT_NAMES = [
  'Leche entera',
  'Leche semidesnatada',
] as const

const LOW_STOCK_PRODUCT_NAMES = [
  'Leche entera',
  'Huevos',
  'Arroz',
  'Tomates',
  'Yogur natural',
] as const

const EMPTY_STOCK_PRODUCT_NAMES = [
  'Arroz',
  'Yogur natural',
] as const

const SUFFICIENT_STOCK_PRODUCT_NAMES = [
  'Leche semidesnatada',
  'Manzanas',
] as const


/* =========================================
   SHARED HOME DATA OBSERVER
   ========================================= */

function InventoryHomeDataObserver() {
  const { state } = useHomeData()

  return (
    <output
      hidden
      data-testid="inventory-home-data-state"
    >
      {JSON.stringify(state)}
    </output>
  )
}

function getInventoryHomeDataState(): HomeDataState {
  const observer = screen.getByTestId(
    'inventory-home-data-state',
  )

  if (!observer.textContent) {
    throw new Error(
      'Shared home data snapshot not available',
    )
  }

  return JSON.parse(
    observer.textContent,
  ) as HomeDataState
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

      <InventoryHomeDataObserver />
    </HomeDataProvider>,
  )

  return {
    ...result,
    user,
    initialState,
  }
}


/* =========================================
   PAGE ACTION HELPERS
   ========================================= */

function getAddProductButton() {
  return screen.getByRole('button', {
    name: 'Añadir producto',
  })
}

function getResetDemoButton() {
  return screen.getByRole('button', {
    name: 'Restablecer demostración',
  })
}

/* =========================================
   DIALOG HELPERS
   ========================================= */

function getAddProductDialog() {
  return screen.getByRole('dialog', {
    name: 'Añadir a mi despensa',
  })
}

function getResetDemoDialog() {
  return screen.getByRole('dialog', {
    name: 'Restablecer demostración',
  })
}

function getDialogCancelButton(
  dialog: HTMLElement,
) {
  return within(dialog).getByRole('button', {
    name: 'Cancelar',
  })
}

function getResetConfirmButton() {
  return within(
    getResetDemoDialog(),
  ).getByRole('button', {
    name: 'Restablecer',
  })
}

/* =========================================
   FILTER HELPERS
   ========================================= */

function getInventorySearch() {
  return screen.getByRole('searchbox', {
    name: 'Buscar productos de la despensa',
  })
}

function getInventoryCategoryFilter() {
  return screen.getByRole('combobox', {
    name: 'Categoría',
  })
}

function getInventoryLocationGroup() {
  return screen.getByRole('group', {
    name: 'Filtrar por ubicación',
  })
}

function getInventoryStockGroup() {
  return screen.getByRole('group', {
    name: 'Filtrar por estado de existencias',
  })
}

function getLocationButton(
  name: RegExp,
) {
  return within(
    getInventoryLocationGroup(),
  ).getByRole('button', {
    name,
  })
}

function getStockFilterButton(
  name: RegExp,
) {
  return within(
    getInventoryStockGroup(),
  ).getByRole('button', {
    name,
  })
}

function getClearSearchButton() {
  return screen.getByRole('button', {
    name: 'Borrar búsqueda',
  })
}

function getClearFiltersButton() {
  return screen.getByRole('button', {
    name: /^Limpiar todos los filtros/,
  })
}

function getRemoveCategoryButton() {
  return screen.getByRole('button', {
    name: 'Quitar filtro de categoría',
  })
}

async function selectCategory(
  user: ReturnType<typeof userEvent.setup>,
  categoryName: string,
) {
  const select =
    getInventoryCategoryFilter()

  const option = within(select).getByRole(
    'option',
    {
      name: categoryName,
    },
  )

  await user.selectOptions(
    select,
    option,
  )
}

/* =========================================
   INVENTORY LIST HELPERS
   ========================================= */

function getInventoryProductsRegion() {
  return screen.getByRole('region', {
    name: 'Mis productos',
  })
}

function getInventoryProductRows() {
  const list = screen.queryByRole('list', {
    name: 'Productos de la despensa',
  })

  return list
    ? within(list).getAllByRole('listitem')
    : []
}

function expectVisibleProducts(
  expectedNames: readonly string[],
) {
  const rows =
    getInventoryProductRows()

  expect(rows).toHaveLength(
    expectedNames.length,
  )

  for (const name of expectedNames) {
    expect(
      rows.some(
        (row) =>
          within(row).queryByText(name, {
            exact: true,
          }) !== null,
      ),
    ).toBe(true)
  }
}

function expectProductOrder(
  expectedNames: readonly string[],
) {
  const rows =
    getInventoryProductRows()

  expect(rows).toHaveLength(
    expectedNames.length,
  )

  rows.forEach((row, index) => {
    expect(
      within(row).getByText(
        expectedNames[index]!,
        {
          exact: true,
        },
      ),
    ).toBeInTheDocument()
  })
}

/* =========================================
   PRESENTATION HELPERS
   ========================================= */

function getGridViewButton() {
  return screen.getByRole('button', {
    name: 'Vista cuadrícula',
  })
}

function getListViewButton() {
  return screen.getByRole('button', {
    name: 'Vista lista',
  })
}

function getInventorySortControl() {
  return screen.getByRole('combobox', {
    name: 'Ordenar por',
  })
}

/* =========================================
   BLOCK A
   INITIAL RENDERING
   ========================================= */

describe('InventoryPage initial rendering', () => {
  it('should render the inventory page heading', () => {
    renderInventoryPage()

    expect(
      screen.getByRole('heading', {
        name: 'Mi despensa',
      }),
    ).toBeInTheDocument()
  })

  it('should render the page eyebrow', () => {
    renderInventoryPage()

    expect(
      screen.getByText(
        'Cuida lo que tienes',
      ),
    ).toBeInTheDocument()
  })

  it('should render the page description', () => {
    renderInventoryPage()

    expect(
      screen.getByText(
        'Todo en su lugar, todo en equilibrio.',
      ),
    ).toBeInTheDocument()
  })

  it('should render the add product action', () => {
    renderInventoryPage()

    expect(
      getAddProductButton(),
    ).toBeEnabled()
  })

  it('should render the demonstration footer', () => {
    renderInventoryPage()

    expect(
      screen.getByText(
        'Inventario del hogar · Modo demostración',
      ),
    ).toBeInTheDocument()
  })

  it('should render the reset demonstration action', () => {
    renderInventoryPage()

    expect(
      getResetDemoButton(),
    ).toBeEnabled()
  })

  it('should not render an open dialog initially', () => {
    renderInventoryPage()

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()
  })

  it('should not render an initial error', () => {
    renderInventoryPage()

    expect(
      screen.queryByRole('alert'),
    ).not.toBeInTheDocument()
  })
})

/* =========================================
   BLOCK A
   INITIAL INVENTORY PRODUCTS
   ========================================= */

describe('InventoryPage initial products', () => {
  it.each(INITIAL_PRODUCT_NAMES)(
    'should render %s',
    (productName) => {
      renderInventoryPage()

      expect(
        screen.getAllByText(productName, {
          exact: true,
        }).length,
      ).toBeGreaterThan(0)
    },
  )

  it.each(CATALOG_ONLY_PRODUCT_NAMES)(
    'should not render catalog-only product %s',
    (productName) => {
      renderInventoryPage()

      expect(
        screen.queryByText(productName, {
          exact: true,
        }),
      ).not.toBeInTheDocument()
    },
  )
})

/* =========================================
   BLOCK A
   ADD PRODUCT DIALOG
   ========================================= */

describe('InventoryPage add product dialog', () => {
  it('should open the add product dialog', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getAddProductButton(),
    )

    expect(
      getAddProductDialog(),
    ).toBeInTheDocument()
  })

  it('should render the add product dialog description', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getAddProductButton(),
    )

    expect(
      within(
        getAddProductDialog(),
      ).getByText(
        'Organiza lo que tienes en casa.',
      ),
    ).toBeInTheDocument()
  })

  it('should disable demonstration reset while adding a product', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getAddProductButton(),
    )

    expect(
      getResetDemoButton(),
    ).toBeDisabled()
  })

  it('should close the add product dialog on cancellation', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getAddProductButton(),
    )

    await user.click(
      getDialogCancelButton(
        getAddProductDialog(),
      ),
    )

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()
  })

  it('should enable demonstration reset after cancellation', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getAddProductButton(),
    )

    await user.click(
      getDialogCancelButton(
        getAddProductDialog(),
      ),
    )

    expect(
      getResetDemoButton(),
    ).toBeEnabled()
  })
})

/* =========================================
   BLOCK A
   RESET DEMONSTRATION DIALOG
   ========================================= */

describe('InventoryPage reset demonstration dialog', () => {
  it('should open the reset confirmation dialog', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getResetDemoButton(),
    )

    expect(
      getResetDemoDialog(),
    ).toBeInTheDocument()
  })

  it('should close the reset dialog on cancellation', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getResetDemoButton(),
    )

    await user.click(
      getDialogCancelButton(
        getResetDemoDialog(),
      ),
    )

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()
  })

  it('should close the reset dialog after confirmation', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getResetDemoButton(),
    )

    await user.click(
      getResetConfirmButton(),
    )

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()
  })

  it('should preserve the inventory page after reset', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getResetDemoButton(),
    )

    await user.click(
      getResetConfirmButton(),
    )

    expect(
      screen.getByRole('heading', {
        name: 'Mi despensa',
      }),
    ).toBeInTheDocument()

    expect(
      getAddProductButton(),
    ).toBeEnabled()

    expect(
      getResetDemoButton(),
    ).toBeEnabled()
  })

  it('should allow reopening the reset dialog', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getResetDemoButton(),
    )

    await user.click(
      getDialogCancelButton(
        getResetDemoDialog(),
      ),
    )

    await user.click(
      getResetDemoButton(),
    )

    expect(
      getResetDemoDialog(),
    ).toBeInTheDocument()
  })
})

/* =========================================
   BLOCK B
   SEARCH INTEGRATION
   ========================================= */

describe('InventoryPage search', () => {
  it('should render an empty search initially', () => {
    renderInventoryPage()

    expect(
      getInventorySearch(),
    ).toHaveValue('')

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })

  it('should find a product by its complete name', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'Leche entera',
    )

    expectVisibleProducts([
      'Leche entera',
    ])
  })

  it('should find multiple products by partial name', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'Leche',
    )

    expectVisibleProducts(
      MILK_PRODUCT_NAMES,
    )
  })

  it('should ignore uppercase and lowercase differences', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'LECHE',
    )

    expectVisibleProducts(
      MILK_PRODUCT_NAMES,
    )
  })

  it('should support searching by category name', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'Lácteos',
    )

    expectVisibleProducts(
      DAIRY_PRODUCT_NAMES,
    )
  })

  it('should ignore accents when searching', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'lacteos',
    )

    expectVisibleProducts(
      DAIRY_PRODUCT_NAMES,
    )
  })

  it('should display an empty state without matches', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'producto inexistente',
    )

    expectVisibleProducts([])

    expect(
      within(
        getInventoryProductsRegion(),
      ).getByRole('heading', {
        name: 'No encontramos productos',
      }),
    ).toBeInTheDocument()
  })

  it('should restore all products when search is cleared', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'Leche',
    )

    await user.clear(
      getInventorySearch(),
    )

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })

  it('should clear search using its dedicated action', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'Arroz',
    )

    await user.click(
      getClearSearchButton(),
    )

    expect(
      getInventorySearch(),
    ).toHaveValue('')

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })

  it('should update the visible product count', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'Leche',
    )

    expect(
      within(
        getInventoryProductsRegion(),
      ).getByRole('status'),
    ).toHaveTextContent(
      '2 de 7 productos',
    )
  })
})

/* =========================================
   BLOCK B
   LOCATION FILTER INTEGRATION
   ========================================= */

describe('InventoryPage location filters', () => {
  it('should select all locations initially', () => {
    renderInventoryPage()

    expect(
      getLocationButton(/^Todos/i),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('should filter products stored in the fridge', async () => {
    const { user } =
      renderInventoryPage()

    const button =
      getLocationButton(/^Nevera/i)

    await user.click(button)

    expect(button).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    expectVisibleProducts(
      FRIDGE_PRODUCT_NAMES,
    )
  })

  it('should filter products stored in the pantry', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Despensa/i),
    )

    expectVisibleProducts(
      PANTRY_PRODUCT_NAMES,
    )
  })

  it.each([
    /^Congelador/i,
    /^Otros/i,
    /^Sin ubicación/i,
  ])(
    'should display an empty location for %s',
    async (locationName) => {
      const { user } =
        renderInventoryPage()

      await user.click(
        getLocationButton(locationName),
      )

      expectVisibleProducts([])

      expect(
        within(
          getInventoryProductsRegion(),
        ).getByRole('heading', {
          name: 'Este espacio está vacío',
        }),
      ).toBeInTheDocument()
    },
  )

  it('should restore all products when selecting all locations', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Despensa/i),
    )

    await user.click(
      getLocationButton(/^Todos/i),
    )

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })

  it('should restore products from an empty location', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Congelador/i),
    )

    await user.click(
      within(
        getInventoryProductsRegion(),
      ).getByRole('button', {
        name: 'Ver todos los productos',
      }),
    )

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })
})

/* =========================================
   BLOCK B
   STOCK FILTER INTEGRATION
   ========================================= */

describe('InventoryPage stock filters', () => {
  it('should have one selected stock filter initially', () => {
    renderInventoryPage()

    expect(
      within(
        getInventoryStockGroup(),
      ).getAllByRole('button', {
        pressed: true,
      }),
    ).toHaveLength(1)
  })

  it('should display products below their minimum stock', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getStockFilterButton(
        /^Stock bajo/i,
      ),
    )

    expectVisibleProducts(
      LOW_STOCK_PRODUCT_NAMES,
    )
  })

  it('should display products without stock', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getStockFilterButton(/agotad/i),
    )

    expectVisibleProducts(
      EMPTY_STOCK_PRODUCT_NAMES,
    )
  })

  it('should display products with sufficient stock', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getStockFilterButton(/suficiente/i),
    )

    expectVisibleProducts(
      SUFFICIENT_STOCK_PRODUCT_NAMES,
    )
  })

  it('should restore all products after clearing the stock filter', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getStockFilterButton(/agotad/i),
    )

    await user.click(
      getClearFiltersButton(),
    )

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })
})

/* =========================================
   BLOCK B
   CATEGORY FILTER INTEGRATION
   ========================================= */

describe('InventoryPage category filters', () => {
  it('should select all categories initially', () => {
    renderInventoryPage()

    expect(
      getInventoryCategoryFilter(),
    ).toHaveValue('all')
  })

  it('should filter dairy products', async () => {
    const { user } =
      renderInventoryPage()

    await selectCategory(
      user,
      'Lácteos',
    )

    expectVisibleProducts(
      DAIRY_PRODUCT_NAMES,
    )
  })

  it('should filter fruit products', async () => {
    const { user } =
      renderInventoryPage()

    await selectCategory(
      user,
      'Fruta',
    )

    expectVisibleProducts([
      'Manzanas',
    ])
  })

  it('should display the active category removal action', async () => {
    const { user } =
      renderInventoryPage()

    await selectCategory(
      user,
      'Lácteos',
    )

    expect(
      getRemoveCategoryButton(),
    ).toBeInTheDocument()
  })

  it('should restore products when removing the category chip', async () => {
    const { user } =
      renderInventoryPage()

    await selectCategory(
      user,
      'Lácteos',
    )

    await user.click(
      getRemoveCategoryButton(),
    )

    expect(
      getInventoryCategoryFilter(),
    ).toHaveValue('all')

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })
})

/* =========================================
   BLOCK B
   COMBINED FILTER INTEGRATION
   ========================================= */

describe('InventoryPage combined filters', () => {
  it('should combine search and location filters', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Nevera/i),
    )

    await user.type(
      getInventorySearch(),
      'Leche',
    )

    expectVisibleProducts(
      MILK_PRODUCT_NAMES,
    )
  })

  it('should combine location and stock filters', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Despensa/i),
    )

    await user.click(
      getStockFilterButton(/agotad/i),
    )

    expectVisibleProducts([
      'Arroz',
    ])
  })

  it('should combine category and stock filters', async () => {
    const { user } =
      renderInventoryPage()

    await selectCategory(
      user,
      'Lácteos',
    )

    await user.click(
      getStockFilterButton(
        /^Stock bajo/i,
      ),
    )

    expectVisibleProducts([
      'Leche entera',
      'Yogur natural',
    ])
  })

  it('should combine search, location, category and stock filters', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Nevera/i),
    )

    await selectCategory(
      user,
      'Lácteos',
    )

    await user.click(
      getStockFilterButton(
        /^Stock bajo/i,
      ),
    )

    await user.type(
      getInventorySearch(),
      'Leche',
    )

    expectVisibleProducts([
      'Leche entera',
    ])
  })

  it('should preserve the location when clearing only search', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Despensa/i),
    )

    await user.type(
      getInventorySearch(),
      'Arroz',
    )

    await user.click(
      getClearSearchButton(),
    )

    expectVisibleProducts(
      PANTRY_PRODUCT_NAMES,
    )
  })

  it('should restore all products when clearing combined filters', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getLocationButton(/^Nevera/i),
    )

    await user.type(
      getInventorySearch(),
      'Leche',
    )

    await selectCategory(
      user,
      'Lácteos',
    )

    await user.click(
      getClearFiltersButton(),
    )

    expect(
      getInventorySearch(),
    ).toHaveValue('')

    expect(
      getInventoryCategoryFilter(),
    ).toHaveValue('all')

    expect(
      getLocationButton(/^Todos/i),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })

  it('should recover from an empty search using the list action', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'sin coincidencias',
    )

    expectVisibleProducts([])

    await user.click(
      within(
        getInventoryProductsRegion(),
      ).getByRole('button', {
        name: 'Limpiar filtros',
      }),
    )

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })
})

/* =========================================
   BLOCK B
   PRESENTATION AND SORTING
   ========================================= */

describe('InventoryPage presentation controls', () => {
  it('should use grid view initially', () => {
    renderInventoryPage()

    expect(
      getGridViewButton(),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('should switch to list view', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getListViewButton(),
    )

    expect(
      getListViewButton(),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    expect(
      getGridViewButton(),
    ).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )
  })

  it('should switch back to grid view', async () => {
    const { user } =
      renderInventoryPage()

    await user.click(
      getListViewButton(),
    )

    await user.click(
      getGridViewButton(),
    )

    expect(
      getGridViewButton(),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('should sort products alphabetically', async () => {
    const { user } =
      renderInventoryPage()

    await user.selectOptions(
      getInventorySortControl(),
      'name',
    )

    expectProductOrder([
      'Arroz',
      'Huevos',
      'Leche entera',
      'Leche semidesnatada',
      'Manzanas',
      'Tomates',
      'Yogur natural',
    ])
  })

  it('should sort products in reverse alphabetical order', async () => {
    const { user } =
      renderInventoryPage()

    await user.selectOptions(
      getInventorySortControl(),
      'name-desc',
    )

    expectProductOrder([
      'Yogur natural',
      'Tomates',
      'Manzanas',
      'Leche semidesnatada',
      'Leche entera',
      'Huevos',
      'Arroz',
    ])
  })

  it('should disable sorting when there are no results', async () => {
    const { user } =
      renderInventoryPage()

    await user.type(
      getInventorySearch(),
      'producto inexistente',
    )

    expect(
      getInventorySortControl(),
    ).toBeDisabled()
  })
})


/* =========================================
   BLOCK E
   RESET STATE INTEGRITY HELPERS
   ========================================= */

function getResetTestMilkStock(): number {
  const state =
    getInventoryHomeDataState()

  const product = state.homeProducts.find(
    (item) =>
      item.productId === 'product-1',
  )

  if (!product) {
    throw new Error(
      'Milk inventory product not found',
    )
  }

  return product.stock
}

async function increaseResetTestMilkStock(
  user: ReturnType<typeof userEvent.setup>,
  times = 1,
) {
  const product = screen.getByRole(
    'article',
    {
      name: 'Leche entera',
    },
  )

  const increaseButton = within(
    product,
  ).getByRole('button', {
    name: 'Aumentar stock de Leche entera',
  })

  for (let index = 0; index < times; index++) {
    await user.click(increaseButton)
  }
}

async function openResetConfirmation(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.click(
    getResetDemoButton(),
  )

  return getResetDemoDialog()
}

async function cancelResetConfirmation(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.click(
    getDialogCancelButton(
      getResetDemoDialog(),
    ),
  )
}

async function confirmResetConfirmation(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.click(
    getResetConfirmButton(),
  )
}

function expectResetDialogClosed() {
  expect(
    screen.queryByRole('dialog'),
  ).not.toBeInTheDocument()

  expect(
    getResetDemoButton(),
  ).toBeEnabled()

  expect(
    getAddProductButton(),
  ).toBeEnabled()
}


/* =========================================
   BLOCK E.2.2
   RESET CANCELLATION INTEGRITY
   ========================================= */

describe('InventoryPage reset cancellation integrity', () => {
  it('should preserve the complete shared state when opening the reset confirmation', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await increaseResetTestMilkStock(
      user,
      3,
    )

    const modifiedState =
      getInventoryHomeDataState()

    expect(
      getResetTestMilkStock(),
    ).toBe(4)

    expect(
      modifiedState.stockMovements,
    ).toHaveLength(
      initialState.stockMovements.length + 3,
    )

    expect(
      modifiedState.demoVersion,
    ).toBe(initialState.demoVersion)

    expect(
      modifiedState,
    ).not.toEqual(initialState)

    await openResetConfirmation(user)

    expect(
      getResetDemoDialog(),
    ).toBeInTheDocument()

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)
  })

  it('should preserve all modified home data when cancelling the reset', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await increaseResetTestMilkStock(
      user,
      3,
    )

    const modifiedState =
      getInventoryHomeDataState()

    await openResetConfirmation(user)

    await cancelResetConfirmation(user)

    expectResetDialogClosed()

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    expect(
      getResetTestMilkStock(),
    ).toBe(4)

    expect(
      getInventoryHomeDataState().demoVersion,
    ).toBe(initialState.demoVersion)

    expect(
      getInventoryHomeDataState().stockMovements,
    ).toHaveLength(
      initialState.stockMovements.length + 3,
    )
  })

  it('should preserve the complete shared state when the reset dialog receives a native cancel event', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await increaseResetTestMilkStock(
      user,
      2,
    )

    const modifiedState =
      getInventoryHomeDataState()

    const dialog =
      await openResetConfirmation(user)

    fireEvent(
      dialog,
      new Event('cancel', {
        bubbles: true,
        cancelable: true,
      }),
    )

    expectResetDialogClosed()

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    expect(
      getResetTestMilkStock(),
    ).toBe(3)

    expect(
      getInventoryHomeDataState().demoVersion,
    ).toBe(initialState.demoVersion)
  })
})


/* =========================================
   BLOCK E.2.3
   RESET CONFIRMATION AND VERSION CONTROL
   ========================================= */

describe('InventoryPage reset confirmation integrity', () => {
  it('should restore the initial shared state only after explicit confirmation', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await increaseResetTestMilkStock(
      user,
      3,
    )

    const modifiedState =
      getInventoryHomeDataState()

    expect(
      getResetTestMilkStock(),
    ).toBe(4)

    expect(
      modifiedState,
    ).not.toEqual(initialState)

    await openResetConfirmation(user)

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    await confirmResetConfirmation(user)

    expectResetDialogClosed()

    const restoredState =
      getInventoryHomeDataState()

    expect(
      restoredState,
    ).toEqual({
      ...initialState,
      demoVersion:
        initialState.demoVersion + 1,
    })

    expect(
      getResetTestMilkStock(),
    ).toBe(1)

    expect(
      restoredState.stockMovements,
    ).toEqual(
      initialState.stockMovements,
    )

    expect(
      restoredState.homeId,
    ).toBe(initialState.homeId)
  })

  it('should execute exactly one reset after cancelling and reopening the confirmation dialog', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await increaseResetTestMilkStock(
      user,
      2,
    )

    const modifiedState =
      getInventoryHomeDataState()

    await openResetConfirmation(user)

    await cancelResetConfirmation(user)

    expectResetDialogClosed()

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    expect(
      getInventoryHomeDataState().demoVersion,
    ).toBe(initialState.demoVersion)

    await openResetConfirmation(user)

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    await confirmResetConfirmation(user)

    expectResetDialogClosed()

    expect(
      getInventoryHomeDataState(),
    ).toEqual({
      ...initialState,
      demoVersion:
        initialState.demoVersion + 1,
    })

    expect(
      getResetTestMilkStock(),
    ).toBe(1)
  })

  it('should increment the current demo version exactly once for each consecutive confirmed reset', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await increaseResetTestMilkStock(
      user,
      3,
    )

    await openResetConfirmation(user)

    await confirmResetConfirmation(user)

    expectResetDialogClosed()

    const firstRestoredState =
      getInventoryHomeDataState()

    expect(
      firstRestoredState,
    ).toEqual({
      ...initialState,
      demoVersion:
        initialState.demoVersion + 1,
    })

    await increaseResetTestMilkStock(
      user,
      2,
    )

    expect(
      getResetTestMilkStock(),
    ).toBe(3)

    const secondModifiedState =
      getInventoryHomeDataState()

    expect(
      secondModifiedState.demoVersion,
    ).toBe(
      firstRestoredState.demoVersion,
    )

    await openResetConfirmation(user)

    expect(
      getInventoryHomeDataState(),
    ).toEqual(secondModifiedState)

    await confirmResetConfirmation(user)

    expectResetDialogClosed()

    const secondRestoredState =
      getInventoryHomeDataState()

    expect(
      secondRestoredState,
    ).toEqual({
      ...initialState,
      demoVersion:
        initialState.demoVersion + 2,
    })

    expect(
      secondRestoredState.demoVersion,
    ).toBe(
      firstRestoredState.demoVersion + 1,
    )

    expect(
      getResetTestMilkStock(),
    ).toBe(1)

    expect(
      secondRestoredState.homeId,
    ).toBe(initialState.homeId)
  })
})


/* =========================================
   BLOCK E.3
   SHARED STATE INTEGRATION HELPERS
   ========================================= */

function renderSharedResetPage(
  initialState = createHomeDataFixture(),
) {
  const user = userEvent.setup()

  function Wrapper({
    children,
  }: {
    children: ReactNode
  }) {
    return (
      <HomeDataProvider initialState={initialState}>
        <InventoryPage />

        <InventoryHomeDataObserver />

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

type SharedResetPage = ReturnType<
  typeof renderSharedResetPage
>

function executeSharedResetAction(
  page: SharedResetPage,
  action: HomeDataAction,
) {
  act(() => {
    const result =
      page.home.result.current.executeAction(
        action,
      )

    expect(
      result.status,
    ).toBe('success')
  })
}


/* =========================================
   BLOCK E.3.2
   MULTI-MODULE RESET SCENARIO
   ========================================= */

const SHARED_RESET_METADATA = {
  timestamp: '2026-12-17T10:00:00.000Z',
  userId: 'reset-integration-user',
}

async function prepareModifiedSharedHome(
  page: SharedResetPage,
): Promise<HomeDataState> {
  /* MODIFY STOCK THROUGH THE INVENTORY UI */

  await increaseResetTestMilkStock(
    page.user,
    3,
  )

  /* ADD AN INVENTORY PRODUCT */

  executeSharedResetAction(page, {
    type: 'inventory/add',

    payload: {
      values: {
        productId: 'product-8',
        stock: 3,
        minStock: 1,
        location: 'pantry',
      },

      homeProductId:
        'reset-integration-coffee',

      movementId:
        'reset-integration-coffee-initial',

      metadata:
        SHARED_RESET_METADATA,
    },
  })

  /* MODIFY INVENTORY CONFIGURATION */

  executeSharedResetAction(page, {
    type: 'inventory/edit',

    payload: {
      homeProductId: 'inventory-1',

      changes: {
        minStock: 5,
        location: 'pantry',
      },

      metadata:
        SHARED_RESET_METADATA,
    },
  })

  /* APPLY AN EXISTING PURCHASE */

  executeSharedResetAction(page, {
    type: 'purchase/apply',

    payload: {
      shoppingItemId: 'demo-4',

      applicationId:
        'reset-integration-rice-application',

      movementId:
        'reset-integration-rice-movement',

      metadata:
        SHARED_RESET_METADATA,
    },
  })

  /* ADD A CUSTOM SHOPPING ITEM */

  executeSharedResetAction(page, {
    type: 'shopping/add',

    payload: {
      itemId:
        'reset-integration-shopping-item',

      item: {
        name: 'Servilletas',
        quantity: 2,
        unit: 'paquetes',
        category: 'Otros',
        icon: 'package',
      },
    },
  })

  /* MARK ANOTHER ITEM AS PURCHASED */

  executeSharedResetAction(page, {
    type: 'shopping/toggle',

    payload: {
      itemId: 'demo-2',
      purchased: true,
    },
  })

  return getInventoryHomeDataState()
}


function expectModifiedSharedHome(
  state: HomeDataState,
  initialState: HomeDataState,
) {
  expect(
    state.homeId,
  ).toBe(initialState.homeId)

  expect(
    state.demoVersion,
  ).toBe(initialState.demoVersion)

  /* INVENTORY */

  expect(
    state.homeProducts,
  ).toHaveLength(
    initialState.homeProducts.length + 1,
  )

  expect(
    state.homeProducts.find(
      (item) =>
        item.id === 'inventory-1',
    ),
  ).toMatchObject({
    stock: 4,
    minStock: 5,
    location: 'pantry',
  })

  expect(
    state.homeProducts.find(
      (item) =>
        item.id === 'reset-integration-coffee',
    ),
  ).toMatchObject({
    productId: 'product-8',
    stock: 3,
    minStock: 1,
    location: 'pantry',
  })

  expect(
    state.homeProducts.find(
      (item) =>
        item.id === 'inventory-5',
    ),
  ).toMatchObject({
    stock: 2,
  })

  /* STOCK HISTORY */

  expect(
    state.stockMovements,
  ).toHaveLength(
    initialState.stockMovements.length + 5,
  )

  expect(
    state.stockMovements.find(
      (movement) =>
        movement.id ===
        'reset-integration-rice-movement',
    ),
  ).toMatchObject({
    homeProductId: 'inventory-5',
    delta: 2,
    stockAfter: 2,
    reason: 'purchase',
    userId: SHARED_RESET_METADATA.userId,
  })

  /* SHOPPING LIST */

  expect(
    state.shoppingItems,
  ).toHaveLength(
    initialState.shoppingItems.length + 1,
  )

  expect(
    state.shoppingItems.find(
      (item) =>
        item.id ===
        'reset-integration-shopping-item',
    ),
  ).toMatchObject({
    name: 'Servilletas',
    quantity: 2,
    purchased: false,
  })

  expect(
    state.shoppingItems.find(
      (item) =>
        item.id === 'demo-2',
    ),
  ).toMatchObject({
    purchased: true,
  })

  /* PURCHASE APPLICATIONS */

  expect(
    state.purchaseApplications,
  ).toHaveLength(
    initialState.purchaseApplications.length + 1,
  )

  expect(
    state.purchaseApplications.find(
      (application) =>
        application.id ===
        'reset-integration-rice-application',
    ),
  ).toMatchObject({
    shoppingItemId: 'demo-4',
    homeProductId: 'inventory-5',
    productId: 'product-5',
    quantity: 2,

    stockMovementId:
      'reset-integration-rice-movement',
  })

  /* UNMODIFIED COLLECTIONS */

  expect(
    state.catalog,
  ).toEqual(initialState.catalog)

  expect(
    state.categories,
  ).toEqual(initialState.categories)
}



/* =========================================
   BLOCK E.3.3
   COMPLETE SHARED STATE RESTORATION
   ========================================= */

describe('InventoryPage complete shared state restoration', () => {
  it('should restore all household collections after multiple module operations and explicit reset confirmation', async () => {
    const page =
      renderSharedResetPage()

    const modifiedState =
      await prepareModifiedSharedHome(
        page,
      )

    expectModifiedSharedHome(
      modifiedState,
      page.initialState,
    )

    expect(
      screen.getByRole('article', {
        name: 'Café molido',
      }),
    ).toBeInTheDocument()

    await openResetConfirmation(
      page.user,
    )

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    await confirmResetConfirmation(
      page.user,
    )

    expectResetDialogClosed()

    const restoredState =
      getInventoryHomeDataState()

    /* COMPLETE SNAPSHOT */

    expect(
      restoredState,
    ).toEqual({
      ...page.initialState,

      demoVersion:
        page.initialState.demoVersion + 1,
    })

    /* SHARED CONSUMER */

    expect(
      page.home.result.current.state,
    ).toEqual(restoredState)

    /* INVENTORY INTERFACE */

    expectVisibleProducts(
      INITIAL_PRODUCT_NAMES,
    )

    expect(
      screen.queryByRole('article', {
        name: 'Café molido',
      }),
    ).not.toBeInTheDocument()

    expect(
      getResetTestMilkStock(),
    ).toBe(1)

    expect(
      screen.getByRole('heading', {
        name: 'Mi despensa',
      }),
    ).toBeInTheDocument()
  })
})


/* =========================================
   BLOCK E.3.4
   COMPLETE SHARED STATE PRESERVATION
   ========================================= */

describe('InventoryPage complete shared state preservation', () => {
  it('should preserve all module changes when cancelling a global demonstration reset', async () => {
    const page =
      renderSharedResetPage()

    const modifiedState =
      await prepareModifiedSharedHome(
        page,
      )

    expectModifiedSharedHome(
      modifiedState,
      page.initialState,
    )

    await openResetConfirmation(
      page.user,
    )

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    await cancelResetConfirmation(
      page.user,
    )

    expectResetDialogClosed()

    const preservedState =
      getInventoryHomeDataState()

    /* COMPLETE SNAPSHOT */

    expect(
      preservedState,
    ).toEqual(modifiedState)

    /* SHARED CONSUMER */

    expect(
      page.home.result.current.state,
    ).toEqual(modifiedState)

    /* DOMAIN INTEGRITY */

    expectModifiedSharedHome(
      preservedState,
      page.initialState,
    )

    /* INVENTORY INTERFACE */

    expectVisibleProducts([
      ...INITIAL_PRODUCT_NAMES,
      'Café molido',
    ])

    expect(
      getResetTestMilkStock(),
    ).toBe(4)

    expect(
      screen.getByRole('article', {
        name: 'Café molido',
      }),
    ).toBeInTheDocument()
  })
})


/* =========================================
   BLOCK E.4.2
   PRESENTATION SYNCHRONIZATION HELPERS
   ========================================= */

type ResetPresentationView =
  'grid' | 'list'

type ResetPresentationSort =
  | 'priority'
  | 'name'
  | 'name-desc'
  | 'stock'
  | 'stock-desc'
  | 'updated'

function getResetPresentationRegion() {
  return screen.getByRole('region', {
    name: 'Mis productos',
  })
}

function getResetPresentationViewButton(
  mode: ResetPresentationView,
) {
  return within(
    getResetPresentationRegion(),
  ).getByRole('button', {
    name:
      mode === 'grid'
        ? 'Vista cuadrícula'
        : 'Vista lista',
  })
}

function getResetPresentationSortSelect() {
  return within(
    getResetPresentationRegion(),
  ).getByRole('combobox', {
    name: 'Ordenar por',
  })
}

function getResetPresentationProductList() {
  return within(
    getResetPresentationRegion(),
  ).getByRole('list', {
    name: 'Productos de la despensa',
  })
}

async function changeResetPresentation(
  user: ReturnType<typeof userEvent.setup>,
  view: ResetPresentationView = 'list',
  sort: ResetPresentationSort = 'name-desc',
) {
  await user.click(
    getResetPresentationViewButton(view),
  )

  await user.selectOptions(
    getResetPresentationSortSelect(),
    sort,
  )
}

function expectResetPresentation(
  view: ResetPresentationView,
  sort: ResetPresentationSort,
) {
  expect(
    getResetPresentationViewButton('grid'),
  ).toHaveAttribute(
    'aria-pressed',
    String(view === 'grid'),
  )

  expect(
    getResetPresentationViewButton('list'),
  ).toHaveAttribute(
    'aria-pressed',
    String(view === 'list'),
  )

  expect(
    getResetPresentationSortSelect(),
  ).toHaveValue(sort)

  expect(
    getResetPresentationProductList(),
  ).toHaveClass(
    `inventory-list__products--${view}`,
  )
}


function getResetPresentationProductOrder(): string[] {
  const articles = within(
    getResetPresentationProductList(),
  ).getAllByRole('article')

  return articles.map((article) => {
    const productName =
      INITIAL_PRODUCT_NAMES.find((name) =>
        within(
          getResetPresentationProductList(),
        ).queryByRole('article', {
          name,
        }) === article,
      )

    if (!productName) {
      throw new Error(
        'Unable to identify inventory product',
      )
    }

    return productName
  })
}



/* =========================================
   BLOCK E.4.2
   PRESENTATION SYNCHRONIZATION
   ========================================= */

describe('InventoryPage reset presentation synchronization', () => {
  it('should restore grid view after confirming a demonstration reset', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await user.click(
      getResetPresentationViewButton('list'),
    )

    expectResetPresentation(
      'list',
      'priority',
    )

    await openResetConfirmation(user)

    await confirmResetConfirmation(user)

    expectResetDialogClosed()

    expectResetPresentation(
      'grid',
      'priority',
    )

    expect(
      getInventoryHomeDataState().demoVersion,
    ).toBe(
      initialState.demoVersion + 1,
    )
  })

  it('should restore priority sorting and the initial product order after reset confirmation', async () => {
    const { user } =
      renderInventoryPage()

    const initialOrder =
      getResetPresentationProductOrder()

    expect(
      initialOrder,
    ).toHaveLength(
      INITIAL_PRODUCT_NAMES.length,
    )

    await user.selectOptions(
      getResetPresentationSortSelect(),
      'name-desc',
    )

    expectResetPresentation(
      'grid',
      'name-desc',
    )

    expect(
      getResetPresentationProductOrder(),
    ).not.toEqual(initialOrder)

    await openResetConfirmation(user)

    await confirmResetConfirmation(user)

    expectResetDialogClosed()

    expectResetPresentation(
      'grid',
      'priority',
    )

    expect(
      getResetPresentationProductOrder(),
    ).toEqual(initialOrder)
  })

  it('should preserve the selected view and sorting when cancelling a reset', async () => {
    const { user } =
      renderInventoryPage()

    await changeResetPresentation(
      user,
      'list',
      'name-desc',
    )

    expectResetPresentation(
      'list',
      'name-desc',
    )

    const selectedOrder =
      getResetPresentationProductOrder()

    const previousState =
      getInventoryHomeDataState()

    await openResetConfirmation(user)

    await cancelResetConfirmation(user)

    expectResetDialogClosed()

    expectResetPresentation(
      'list',
      'name-desc',
    )

    expect(
      getResetPresentationProductOrder(),
    ).toEqual(selectedOrder)

    expect(
      getInventoryHomeDataState(),
    ).toEqual(previousState)
  })

  it('should restore view and sorting when the shared home is reset externally', async () => {
    const page =
      renderSharedResetPage()

    const initialOrder =
      getResetPresentationProductOrder()

    await changeResetPresentation(
      page.user,
      'list',
      'stock-desc',
    )

    expectResetPresentation(
      'list',
      'stock-desc',
    )

    act(() => {
      const result =
        page.home.result.current.resetDemo()

      expect(
        result.status,
      ).toBe('success')
    })

    expectResetPresentation(
      'grid',
      'priority',
    )

    expect(
      getResetPresentationProductOrder(),
    ).toEqual(initialOrder)

    expect(
      getInventoryHomeDataState(),
    ).toEqual({
      ...page.initialState,

      demoVersion:
        page.initialState.demoVersion + 1,
    })
  })

  it('should preserve view and sorting during ordinary inventory stock mutations', async () => {
    const { user, initialState } =
      renderInventoryPage()

    await changeResetPresentation(
      user,
      'list',
      'name-desc',
    )

    expectResetPresentation(
      'list',
      'name-desc',
    )

    const selectedOrder =
      getResetPresentationProductOrder()

    await increaseResetTestMilkStock(
      user,
      2,
    )

    expect(
      getResetTestMilkStock(),
    ).toBe(3)

    expectResetPresentation(
      'list',
      'name-desc',
    )

    expect(
      getResetPresentationProductOrder(),
    ).toEqual(selectedOrder)

    const currentState =
      getInventoryHomeDataState()

    expect(
      currentState.demoVersion,
    ).toBe(initialState.demoVersion)

    expect(
      currentState.stockMovements,
    ).toHaveLength(
      initialState.stockMovements.length + 2,
    )
  })
})


/* =========================================
   BLOCK E.4.3
   THEME PRESERVATION HELPERS
   ========================================= */

const RESET_THEME_STORAGE_KEY =
  'idunn-theme'

function renderThemedResetPage(
  savedTheme: Theme,
) {
  window.localStorage.setItem(
    RESET_THEME_STORAGE_KEY,
    savedTheme,
  )

  const user = userEvent.setup()

  const initialState =
    createHomeDataFixture()

  function Wrapper({
    children,
  }: {
    children: ReactNode
  }) {
    return (
      <ThemeProvider>
        <HomeDataProvider initialState={initialState}>
          <InventoryPage />

          <InventoryHomeDataObserver />

          {children}
        </HomeDataProvider>
      </ThemeProvider>
    )
  }

  const theme = renderHook(
    () => useTheme(),
    {
      wrapper: Wrapper,
    },
  )

  return {
    user,
    theme,
    initialState,
  }
}

type ThemedResetPage = ReturnType<
  typeof renderThemedResetPage
>

function expectResetTheme(
  page: ThemedResetPage,
  expectedTheme: Theme,
) {
  expect(
    page.theme.result.current.theme,
  ).toBe(expectedTheme)

  expect(
    document.documentElement,
  ).toHaveAttribute(
    'data-theme',
    expectedTheme,
  )

  expect(
    window.localStorage.getItem(
      RESET_THEME_STORAGE_KEY,
    ),
  ).toBe(expectedTheme)
}


/* =========================================
   BLOCK E.4.3
   THEME PREFERENCE PRESERVATION
   ========================================= */

describe('InventoryPage reset theme preservation', () => {
  let previousStoredTheme: string | null

  let previousDocumentTheme: string | null

  beforeEach(() => {
    previousStoredTheme =
      window.localStorage.getItem(
        RESET_THEME_STORAGE_KEY,
      )

    previousDocumentTheme =
      document.documentElement.getAttribute(
        'data-theme',
      )
  })

  afterEach(() => {
    cleanup()

    if (previousStoredTheme === null) {
      window.localStorage.removeItem(
        RESET_THEME_STORAGE_KEY,
      )
    } else {
      window.localStorage.setItem(
        RESET_THEME_STORAGE_KEY,
        previousStoredTheme,
      )
    }

    if (previousDocumentTheme === null) {
      document.documentElement.removeAttribute(
        'data-theme',
      )
    } else {
      document.documentElement.setAttribute(
        'data-theme',
        previousDocumentTheme,
      )
    }
  })

  it('should preserve Forest Dark after a confirmed demonstration reset', async () => {
    const page =
      renderThemedResetPage('dark')

    expectResetTheme(
      page,
      'dark',
    )

    await increaseResetTestMilkStock(
      page.user,
      2,
    )

    expect(
      getResetTestMilkStock(),
    ).toBe(3)

    await openResetConfirmation(
      page.user,
    )

    await confirmResetConfirmation(
      page.user,
    )

    expectResetDialogClosed()

    expectResetTheme(
      page,
      'dark',
    )

    expect(
      getInventoryHomeDataState(),
    ).toEqual({
      ...page.initialState,

      demoVersion:
        page.initialState.demoVersion + 1,
    })
  })

  it('should preserve Natural Light after a confirmed demonstration reset', async () => {
    const page =
      renderThemedResetPage('light')

    expectResetTheme(
      page,
      'light',
    )

    await changeResetPresentation(
      page.user,
      'list',
      'name-desc',
    )

    await increaseResetTestMilkStock(
      page.user,
    )

    await openResetConfirmation(
      page.user,
    )

    await confirmResetConfirmation(
      page.user,
    )

    expectResetDialogClosed()

    expectResetTheme(
      page,
      'light',
    )

    expectResetPresentation(
      'grid',
      'priority',
    )

    expect(
      getInventoryHomeDataState(),
    ).toEqual({
      ...page.initialState,

      demoVersion:
        page.initialState.demoVersion + 1,
    })
  })

  it('should preserve an updated persisted theme across cancellation and confirmation', async () => {
    const page =
      renderThemedResetPage('dark')

    expectResetTheme(
      page,
      'dark',
    )

    act(() => {
      page.theme.result.current.toggleTheme()
    })

    expectResetTheme(
      page,
      'light',
    )

    await increaseResetTestMilkStock(
      page.user,
      2,
    )

    const modifiedState =
      getInventoryHomeDataState()

    await openResetConfirmation(
      page.user,
    )

    await cancelResetConfirmation(
      page.user,
    )

    expectResetDialogClosed()

    expectResetTheme(
      page,
      'light',
    )

    expect(
      getInventoryHomeDataState(),
    ).toEqual(modifiedState)

    await openResetConfirmation(
      page.user,
    )

    await confirmResetConfirmation(
      page.user,
    )

    expectResetDialogClosed()

    expectResetTheme(
      page,
      'light',
    )

    expect(
      getInventoryHomeDataState(),
    ).toEqual({
      ...page.initialState,

      demoVersion:
        page.initialState.demoVersion + 1,
    })

    // Verify that the persisted preference
    // can be recovered by a new provider.

    page.theme.unmount()

    const remountedTheme = renderHook(
      () => useTheme(),
      {
        wrapper: ThemeProvider,
      },
    )

    expect(
      remountedTheme.result.current.theme,
    ).toBe('light')

    expect(
      window.localStorage.getItem(
        RESET_THEME_STORAGE_KEY,
      ),
    ).toBe('light')

    expect(
      document.documentElement,
    ).toHaveAttribute(
      'data-theme',
      'light',
    )
  })
})
