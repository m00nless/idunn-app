
// @vitest-environment jsdom

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest'

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

import {
  MemoryRouter,
  useLocation,
  useNavigate,
} from 'react-router'

import {
  ThemeProvider,
} from '../../providers/ThemeProvider'

import {
  AppRouter,
} from '../AppRouter'

/* =========================================
   IDUNN - APPLICATION ROUTER TESTS
   ========================================= */

/* =========================================
   ROUTE CONSTANTS
   ========================================= */

const HOME_PATH = '/homes/demo'

const INVENTORY_PATH =
  `${HOME_PATH}/inventory`

const SHOPPING_PATH =
  `${HOME_PATH}/shopping`

const THEME_STORAGE_KEY =
  'idunn-theme'

/* =========================================
   TEST ROUTER OBSERVER
   ========================================= */

function RouterObserver() {
  const location = useLocation()

  const navigate = useNavigate()

  return (
    <div hidden>
      <output data-testid="router-location">
        {location.pathname}
        {location.search}
        {location.hash}
      </output>

      <button
        type="button"
        data-testid="router-back"
        onClick={() => navigate(-1)}
      >
        Back
      </button>

      <button
        type="button"
        data-testid="router-forward"
        onClick={() => navigate(1)}
      >
        Forward
      </button>
    </div>
  )
}

/* =========================================
   RENDER OPTIONS
   ========================================= */

interface RenderRouterOptions {
  initialEntries?: string[]
  initialIndex?: number
}

/* =========================================
   RENDER HELPER
   ========================================= */

function renderAppRouter({
  initialEntries = [HOME_PATH],
  initialIndex,
}: RenderRouterOptions = {}) {
  const user = userEvent.setup()

  const result = render(
    <ThemeProvider>
      <MemoryRouter
        initialEntries={initialEntries}
        initialIndex={initialIndex}
      >
        <AppRouter />

        <RouterObserver />
      </MemoryRouter>
    </ThemeProvider>,
  )

  return {
    ...result,
    user,
  }
}

/* =========================================
   LOCATION HELPERS
   ========================================= */

function getCurrentPath(): string {
  return (
    screen.getByTestId(
      'router-location',
    ).textContent ?? ''
  )
}

function expectCurrentPath(
  expectedPath: string,
) {
  expect(
    getCurrentPath(),
  ).toBe(expectedPath)
}

async function waitForCurrentPath(
  expectedPath: string,
) {
  await waitFor(() => {
    expectCurrentPath(expectedPath)
  })
}

/* =========================================
   NAVIGATION ELEMENT HELPERS
   ========================================= */

function getSidebarNavigation() {
  return screen.getByRole(
    'navigation',
    {
      name: 'Navegación lateral',
    },
  )
}

function getBottomNavigation() {
  return screen.getByRole(
    'navigation',
    {
      name: 'Navegación móvil',
    },
  )
}

function getSidebarLink(
  name: string,
) {
  return within(
    getSidebarNavigation(),
  ).getByRole('link', {
    name,
  })
}

function getBottomNavigationLink(
  name: string,
) {
  return within(
    getBottomNavigation(),
  ).getByRole('link', {
    name,
  })
}

/* =========================================
   NAVIGATION TYPES
   ========================================= */

type RouterTestUser =
  ReturnType<typeof userEvent.setup>

type HomeDestination =
  | 'dashboard'
  | 'inventory'
  | 'shopping'

/* =========================================
   NAVIGATION DESTINATIONS
   ========================================= */

const NAVIGATION_DESTINATIONS = {
  dashboard: {
    path: HOME_PATH,
    sidebarLabel: 'Inicio',
    bottomLabel: 'Inicio',
  },

  inventory: {
    path: INVENTORY_PATH,
    sidebarLabel: 'Despensa',
    bottomLabel: 'Despensa',
  },

  shopping: {
    path: SHOPPING_PATH,
    sidebarLabel: 'Lista de la compra',
    bottomLabel: 'Compra',
  },
} as const

/* =========================================
   BASE NAVIGATION HELPERS
   ========================================= */

async function navigateFromSidebar(
  user: RouterTestUser,
  name: string,
  expectedPath: string,
) {
  await user.click(
    getSidebarLink(name),
  )

  await waitForCurrentPath(
    expectedPath,
  )
}

async function navigateFromBottomNavigation(
  user: RouterTestUser,
  name: string,
  expectedPath: string,
) {
  await user.click(
    getBottomNavigationLink(name),
  )

  await waitForCurrentPath(
    expectedPath,
  )
}

/* =========================================
   HOME DESTINATION HELPERS
   ========================================= */

async function navigateFromHomeSidebar(
  user: RouterTestUser,
  destination: HomeDestination,
) {
  const target =
    NAVIGATION_DESTINATIONS[destination]

  await navigateFromSidebar(
    user,
    target.sidebarLabel,
    target.path,
  )
}

async function navigateFromBottom(
  user: RouterTestUser,
  destination: HomeDestination,
) {
  const target =
    NAVIGATION_DESTINATIONS[destination]

  await navigateFromBottomNavigation(
    user,
    target.bottomLabel,
    target.path,
  )
}

/* =========================================
   HISTORY NAVIGATION HELPERS
   ========================================= */

async function navigateBack(
  expectedPath: string,
) {
  fireEvent.click(
    screen.getByTestId('router-back'),
  )

  await waitForCurrentPath(
    expectedPath,
  )
}

async function navigateForward(
  expectedPath: string,
) {
  fireEvent.click(
    screen.getByTestId('router-forward'),
  )

  await waitForCurrentPath(
    expectedPath,
  )
}

/* =========================================
   PAGE ASSERTION HELPERS
   ========================================= */

function expectInventoryPage() {
  expect(
    screen.getByRole('heading', {
      name: 'Mi despensa',
    }),
  ).toBeInTheDocument()
}

function expectInventoryPageAbsent() {
  expect(
    screen.queryByRole('heading', {
      name: 'Mi despensa',
    }),
  ).not.toBeInTheDocument()
}

function expectHomeLayout() {
  expect(
    screen.getByRole('main'),
  ).toBeInTheDocument()

  expect(
    getSidebarNavigation(),
  ).toBeInTheDocument()

  expect(
    getBottomNavigation(),
  ).toBeInTheDocument()
}

function expectNotFoundPage() {
  expect(
    screen.getByRole('heading', {
      name: 'Página no encontrada',
    }),
  ).toBeInTheDocument()

  expect(
    screen.queryByRole('navigation', {
      name: 'Navegación lateral',
    }),
  ).not.toBeInTheDocument()

  expect(
    screen.queryByRole('navigation', {
      name: 'Navegación móvil',
    }),
  ).not.toBeInTheDocument()
}

/* =========================================
   ACTIVE NAVIGATION HELPERS
   ========================================= */

function expectActiveNavigationLink(
  navigation: HTMLElement,
  activeName: string,
) {
  const links =
    within(navigation).getAllByRole('link')

  const activeLink =
    within(navigation).getByRole('link', {
      name: activeName,
    })

  expect(activeLink).toHaveAttribute(
    'aria-current',
    'page',
  )

  expect(activeLink).toHaveClass(
    'is-active',
  )

  for (const link of links) {
    if (link !== activeLink) {
      expect(link).not.toHaveAttribute(
        'aria-current',
      )

      expect(link).not.toHaveClass(
        'is-active',
      )
    }
  }

  expect(
    links.filter(
      (link) =>
        link.getAttribute('aria-current') ===
        'page',
    ),
  ).toHaveLength(1)
}

function expectActiveDestination(
  destination: HomeDestination,
) {
  const target =
    NAVIGATION_DESTINATIONS[destination]

  expectActiveNavigationLink(
    getSidebarNavigation(),
    target.sidebarLabel,
  )

  expectActiveNavigationLink(
    getBottomNavigation(),
    target.bottomLabel,
  )
}

/* =========================================
   THEME ISOLATION
   ========================================= */

let previousStoredTheme: string | null

let previousDocumentTheme: string | null

beforeEach(() => {
  previousStoredTheme =
    window.localStorage.getItem(
      THEME_STORAGE_KEY,
    )

  previousDocumentTheme =
    document.documentElement.getAttribute(
      'data-theme',
    )

  window.localStorage.setItem(
    THEME_STORAGE_KEY,
    'dark',
  )
})

afterEach(() => {
  cleanup()

  if (previousStoredTheme === null) {
    window.localStorage.removeItem(
      THEME_STORAGE_KEY,
    )
  } else {
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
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

/* =========================================
   BLOCK 6.4.2
   ROUTER TEST INFRASTRUCTURE
   ========================================= */

describe('AppRouter test infrastructure', () => {
  it('should render the real home layout and router', () => {
    renderAppRouter()

    expectCurrentPath(HOME_PATH)

    expect(
      screen.getByRole('main'),
    ).toBeInTheDocument()

    expect(
      getSidebarNavigation(),
    ).toBeInTheDocument()

    expect(
      getBottomNavigation(),
    ).toBeInTheDocument()
  })

  it('should render the inventory route directly', () => {
    renderAppRouter({
      initialEntries: [
        INVENTORY_PATH,
      ],
    })

    expectCurrentPath(INVENTORY_PATH)

    expectInventoryPage()
  })

  it('should resolve sidebar links relative to the current home', () => {
    renderAppRouter({
      initialEntries: [
        INVENTORY_PATH,
      ],
    })

    expect(
      getSidebarLink('Inicio'),
    ).toHaveAttribute(
      'href',
      HOME_PATH,
    )

    expect(
      getSidebarLink('Despensa'),
    ).toHaveAttribute(
      'href',
      INVENTORY_PATH,
    )

    expect(
      getSidebarLink('Lista de la compra'),
    ).toHaveAttribute(
      'href',
      SHOPPING_PATH,
    )
  })

  it('should resolve bottom navigation links relative to the current home', () => {
    renderAppRouter({
      initialEntries: [
        INVENTORY_PATH,
      ],
    })

    expect(
      getBottomNavigationLink('Inicio'),
    ).toHaveAttribute(
      'href',
      HOME_PATH,
    )

    expect(
      getBottomNavigationLink('Despensa'),
    ).toHaveAttribute(
      'href',
      INVENTORY_PATH,
    )

    expect(
      getBottomNavigationLink('Compra'),
    ).toHaveAttribute(
      'href',
      SHOPPING_PATH,
    )
  })

  it('should mount the real theme provider with the saved preference', () => {
    renderAppRouter()

    expect(
      document.documentElement,
    ).toHaveAttribute(
      'data-theme',
      'dark',
    )

    expect(
      screen.getByRole('button', {
        name: 'Activar tema claro',
      }),
    ).toBeInTheDocument()

    expect(
      window.localStorage.getItem(
        THEME_STORAGE_KEY,
      ),
    ).toBe('dark')
  })
})

/* =========================================
   BLOCK 6.4.3.A
   ROUTES AND REDIRECTIONS
   ========================================= */

describe('AppRouter routes and redirections', () => {
  it('should redirect the root route to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: ['/'],
    })

    await waitForCurrentPath(
      HOME_PATH,
    )

    expectHomeLayout()

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Inicio',
    )
  })

  it('should resolve the demonstration home directly', () => {
    renderAppRouter({
      initialEntries: [HOME_PATH],
    })

    expectCurrentPath(HOME_PATH)

    expectHomeLayout()

    expectActiveDestination(
      'dashboard',
    )
  })

  it('should resolve the shopping route directly', () => {
    renderAppRouter({
      initialEntries: [SHOPPING_PATH],
    })

    expectCurrentPath(SHOPPING_PATH)

    expectHomeLayout()

    expectActiveDestination(
      'shopping',
    )
  })

  it('should redirect an unknown home to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: [
        '/homes/unknown',
      ],
    })

    await waitForCurrentPath(
      HOME_PATH,
    )

    expectHomeLayout()
  })

  it('should redirect an unknown home inventory route to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: [
        '/homes/unknown/inventory',
      ],
    })

    await waitForCurrentPath(
      HOME_PATH,
    )

    expectHomeLayout()

    expectInventoryPageAbsent()
  })

  it('should redirect an unknown home shopping route to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: [
        '/homes/unknown/shopping',
      ],
    })

    await waitForCurrentPath(
      HOME_PATH,
    )

    expectHomeLayout()

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Inicio',
    )
  })

  it('should render the not found page for an unknown application route', () => {
    const unknownPath =
      '/unknown-page'

    renderAppRouter({
      initialEntries: [unknownPath],
    })

    expectCurrentPath(unknownPath)

    expectNotFoundPage()
  })

  it('should render the not found page for an unknown home child route', () => {
    const unknownPath =
      `${HOME_PATH}/unknown-page`

    renderAppRouter({
      initialEntries: [unknownPath],
    })

    expectCurrentPath(unknownPath)

    expectNotFoundPage()
  })
})

/* =========================================
   BLOCK 6.4.3.B
   SIDEBAR AND BOTTOM NAVIGATION
   ========================================= */

describe('AppRouter sidebar and bottom navigation', () => {
  it('should navigate from the dashboard to inventory using the sidebar', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromSidebar(
      user,
      'Despensa',
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectHomeLayout()
  })

  it('should navigate from inventory to shopping using the sidebar', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectInventoryPage()

    await navigateFromSidebar(
      user,
      'Lista de la compra',
      SHOPPING_PATH,
    )

    expectInventoryPageAbsent()

    expectHomeLayout()
  })

  it('should navigate from shopping to the dashboard using the sidebar', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          SHOPPING_PATH,
        ],
      })

    await navigateFromSidebar(
      user,
      'Inicio',
      HOME_PATH,
    )

    expectHomeLayout()

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Inicio',
    )
  })

  it('should navigate from the dashboard to inventory using bottom navigation', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromBottomNavigation(
      user,
      'Despensa',
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectHomeLayout()
  })

  it('should navigate from inventory to shopping using bottom navigation', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await navigateFromBottomNavigation(
      user,
      'Compra',
      SHOPPING_PATH,
    )

    expectInventoryPageAbsent()

    expectHomeLayout()
  })

  it('should navigate from shopping to the dashboard using bottom navigation', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          SHOPPING_PATH,
        ],
      })

    await navigateFromBottomNavigation(
      user,
      'Inicio',
      HOME_PATH,
    )

    expectHomeLayout()

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Inicio',
    )
  })
})

/* =========================================
   BLOCK 6.4.3.C
   ACTIVE NAVIGATION SYNCHRONIZATION
   ========================================= */

describe('AppRouter active navigation synchronization', () => {
  it('should mark only the dashboard links as active on the home route', () => {
    renderAppRouter()

    expectActiveDestination(
      'dashboard',
    )
  })

  it('should mark only the inventory links as active on the inventory route', () => {
    renderAppRouter({
      initialEntries: [
        INVENTORY_PATH,
      ],
    })

    expectActiveDestination(
      'inventory',
    )
  })

  it('should mark only the shopping links as active on the shopping route', () => {
    renderAppRouter({
      initialEntries: [
        SHOPPING_PATH,
      ],
    })

    expectActiveDestination(
      'shopping',
    )
  })

  it('should synchronize bottom navigation after a sidebar navigation', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromSidebar(
      user,
      'Despensa',
      INVENTORY_PATH,
    )

    expectActiveDestination(
      'inventory',
    )
  })

  it('should synchronize sidebar navigation after a bottom navigation', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await navigateFromBottomNavigation(
      user,
      'Compra',
      SHOPPING_PATH,
    )

    expectActiveDestination(
      'shopping',
    )
  })

  it('should maintain exactly one active link per menu during consecutive navigations', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromSidebar(
      user,
      'Despensa',
      INVENTORY_PATH,
    )

    expectActiveDestination(
      'inventory',
    )

    await navigateFromBottomNavigation(
      user,
      'Compra',
      SHOPPING_PATH,
    )

    expectActiveDestination(
      'shopping',
    )

    await navigateFromSidebar(
      user,
      'Inicio',
      HOME_PATH,
    )

    expectActiveDestination(
      'dashboard',
    )
  })
})

/* =========================================
   BLOCK 6.4.3.D
   NAVIGATION HISTORY
   ========================================= */

describe('AppRouter navigation history', () => {
  it('should navigate backwards through previously visited home routes', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    await navigateFromHomeSidebar(
      user,
      'shopping',
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectActiveDestination(
      'inventory',
    )

    await navigateBack(
      HOME_PATH,
    )

    expectInventoryPageAbsent()

    expectActiveDestination(
      'dashboard',
    )
  })

  it('should navigate forwards through previously visited home routes', async () => {
    renderAppRouter({
      initialEntries: [
        HOME_PATH,
        INVENTORY_PATH,
        SHOPPING_PATH,
      ],

      initialIndex: 0,
    })

    expectCurrentPath(
      HOME_PATH,
    )

    await navigateForward(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectActiveDestination(
      'inventory',
    )

    await navigateForward(
      SHOPPING_PATH,
    )

    expectInventoryPageAbsent()

    expectActiveDestination(
      'shopping',
    )
  })

  it('should replace the root route instead of adding another history entry', async () => {
    renderAppRouter({
      initialEntries: [
        INVENTORY_PATH,
        '/',
      ],

      initialIndex: 1,
    })

    await waitForCurrentPath(
      HOME_PATH,
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    await navigateForward(
      HOME_PATH,
    )

    expectActiveDestination(
      'dashboard',
    )
  })

  it('should replace an invalid home route instead of retaining it in history', async () => {
    renderAppRouter({
      initialEntries: [
        INVENTORY_PATH,
        '/homes/invalid-home',
      ],

      initialIndex: 1,
    })

    await waitForCurrentPath(
      HOME_PATH,
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    await navigateForward(
      HOME_PATH,
    )

    expectActiveDestination(
      'dashboard',
    )
  })
})

/* =========================================
   BLOCK 6.4.4.A
   INVENTORY PERSISTENCE CONSTANTS
   ========================================= */

const NAVIGATION_MILK =
  'Leche entera'

const NAVIGATION_EGGS =
  'Huevos'

const NAVIGATION_RICE =
  'Arroz'

/* =========================================
   INVENTORY PRODUCT HELPERS
   ========================================= */

function getNavigationInventoryProduct(
  productName: string,
) {
  return within(
    screen.getByRole('main'),
  ).getByRole('article', {
    name: productName,
  })
}

function getNavigationIncreaseButton(
  productName: string,
) {
  return within(
    getNavigationInventoryProduct(
      productName,
    ),
  ).getByRole('button', {
    name: `Aumentar stock de ${productName}`,
  })
}

function getNavigationDecreaseButton(
  productName: string,
) {
  return within(
    getNavigationInventoryProduct(
      productName,
    ),
  ).getByRole('button', {
    name: `Reducir stock de ${productName}`,
  })
}

function getNavigationStockProgress(
  productName: string,
) {
  return within(
    getNavigationInventoryProduct(
      productName,
    ),
  ).getByRole('progressbar', {
    name:
      `Cumplimiento del stock mínimo de ${productName}`,
  })
}

/* =========================================
   INVENTORY STOCK MUTATION HELPERS
   ========================================= */

async function increaseNavigationStock(
  user: RouterTestUser,
  productName: string,
  times = 1,
) {
  for (
    let index = 0;
    index < times;
    index += 1
  ) {
    await user.click(
      getNavigationIncreaseButton(
        productName,
      ),
    )
  }
}

async function decreaseNavigationStock(
  user: RouterTestUser,
  productName: string,
  times = 1,
) {
  for (
    let index = 0;
    index < times;
    index += 1
  ) {
    await user.click(
      getNavigationDecreaseButton(
        productName,
      ),
    )
  }
}

/* =========================================
   INVENTORY STOCK ASSERTION HELPERS
   ========================================= */

function expectNavigationStock(
  productName: string,
  stock: number,
  minimumStock: number,
  singularUnit: string,
  pluralUnit: string,
) {
  const stockUnit =
    stock === 1
      ? singularUnit
      : pluralUnit

  const minimumUnit =
    minimumStock === 1
      ? singularUnit
      : pluralUnit

  expect(
    getNavigationStockProgress(
      productName,
    ),
  ).toHaveAttribute(
    'aria-valuetext',
    `Stock actual: ${stock} ${stockUnit}. ` +
    `Mínimo: ${minimumStock} ${minimumUnit}.`,
  )
}

function expectNavigationMilkStock(
  stock: number,
  minimumStock = 3,
) {
  expectNavigationStock(
    NAVIGATION_MILK,
    stock,
    minimumStock,
    'litro',
    'litros',
  )
}

function expectNavigationEggStock(
  stock: number,
  minimumStock = 6,
) {
  expectNavigationStock(
    NAVIGATION_EGGS,
    stock,
    minimumStock,
    'unidad',
    'unidades',
  )
}

function expectNavigationRiceStock(
  stock: number,
  minimumStock = 2,
) {
  expectNavigationStock(
    NAVIGATION_RICE,
    stock,
    minimumStock,
    'paquete',
    'paquetes',
  )
}

/* =========================================
   BLOCK 6.4.4.A
   INVENTORY STOCK PERSISTENCE
   ========================================= */

describe('AppRouter inventory stock persistence', () => {
  it('should preserve increased stock after visiting the dashboard', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationMilkStock(1)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    expectNavigationMilkStock(4)

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationMilkStock(4)
  })

  it('should preserve increased stock after visiting shopping', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationMilkStock(1)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    expectNavigationMilkStock(3)

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationMilkStock(3)
  })

  it('should preserve reduced stock after leaving and returning to inventory', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationEggStock(2)

    await decreaseNavigationStock(
      user,
      NAVIGATION_EGGS,
      2,
    )

    expectNavigationEggStock(0)

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationEggStock(0)

    expect(
      getNavigationDecreaseButton(
        NAVIGATION_EGGS,
      ),
    ).toBeDisabled()
  })

  it('should preserve independent stock changes across multiple products', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationMilkStock(1)

    expectNavigationEggStock(2)

    expectNavigationRiceStock(0)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    await decreaseNavigationStock(
      user,
      NAVIGATION_EGGS,
    )

    await increaseNavigationStock(
      user,
      NAVIGATION_RICE,
      2,
    )

    expectNavigationMilkStock(4)

    expectNavigationEggStock(1)

    expectNavigationRiceStock(2)

    await navigateFromHomeSidebar(
      user,
      'shopping',
    )

    await navigateFromBottom(
      user,
      'dashboard',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationMilkStock(4)

    expectNavigationEggStock(1)

    expectNavigationRiceStock(2)
  })

  it('should preserve stock during repeated navigation cycles', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationMilkStock(1)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      4,
    )

    expectNavigationMilkStock(5)

    for (
      let cycle = 0;
      cycle < 3;
      cycle += 1
    ) {
      await navigateFromHomeSidebar(
        user,
        'dashboard',
      )

      expectInventoryPageAbsent()

      await navigateFromBottom(
        user,
        'shopping',
      )

      expectInventoryPageAbsent()

      await navigateFromHomeSidebar(
        user,
        'inventory',
      )

      expectInventoryPage()

      expectNavigationMilkStock(5)
    }
  })

  it('should preserve modified stock when navigating backwards', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationMilkStock(1)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    expectNavigationMilkStock(4)

    await navigateFromHomeSidebar(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    await navigateBack(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectNavigationMilkStock(4)
  })

  it('should preserve modified stock when navigating forwards', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationMilkStock(1)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      5,
    )

    expectNavigationMilkStock(6)

    await navigateBack(
      HOME_PATH,
    )

    expectInventoryPageAbsent()

    await navigateForward(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectNavigationMilkStock(6)
  })

  it('should continue stock mutations from the latest state after returning to inventory', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationMilkStock(1)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    expectNavigationMilkStock(4)

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationMilkStock(4)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    expectNavigationMilkStock(6)

    await navigateFromBottom(
      user,
      'shopping',
    )

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectNavigationMilkStock(6)

    await decreaseNavigationStock(
      user,
      NAVIGATION_MILK,
    )

    expectNavigationMilkStock(5)

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationMilkStock(5)
  })
})


/* =========================================
   BLOCK 6.4.4.B
   INVENTORY HISTORY PERSISTENCE
   ========================================= */

/* =========================================
   HISTORY DIALOG HELPERS
   ========================================= */

function getNavigationHistoryDialog() {
  return screen.getByRole('dialog', {
    name: 'Historial de movimientos',
  })
}

function getNavigationHistoryRegion(
  productName: string,
) {
  return within(
    getNavigationHistoryDialog(),
  ).getByRole('region', {
    name: productName,
  })
}

async function openNavigationHistory(
  user: RouterTestUser,
  productName: string,
) {
  await user.click(
    within(
      getNavigationInventoryProduct(
        productName,
      ),
    ).getByRole('button', {
      name: `Opciones de ${productName}`,
    }),
  )

  await user.click(
    within(
      getNavigationInventoryProduct(
        productName,
      ),
    ).getByRole('button', {
      name: /historial/i,
    }),
  )

  expect(
    getNavigationHistoryDialog(),
  ).toBeInTheDocument()

  expect(
    getNavigationHistoryRegion(
      productName,
    ),
  ).toBeInTheDocument()
}

async function closeNavigationHistory(
  user: RouterTestUser,
) {
  await user.click(
    within(
      getNavigationHistoryDialog(),
    ).getByRole('button', {
      name: 'Cerrar historial',
    }),
  )

  expect(
    screen.queryByRole('dialog', {
      name: 'Historial de movimientos',
    }),
  ).not.toBeInTheDocument()
}

/* =========================================
   HISTORY MOVEMENT HELPERS
   ========================================= */

function getNavigationHistoryRows(
  productName: string,
) {
  const list = within(
    getNavigationHistoryRegion(
      productName,
    ),
  ).getByRole('list', {
    name:
      'Historial cronológico de existencias',
  })

  return within(list).getAllByRole(
    'listitem',
  )
}

function getNavigationHistoryDefinition(
  container: HTMLElement,
  label: string,
) {
  const term = within(container).getByText(
    (_, element) =>
      element?.tagName === 'DT' &&
      element.textContent?.trim() === label,
  )

  const definition =
    term.nextElementSibling

  if (
    !definition ||
    definition.tagName !== 'DD'
  ) {
    throw new Error(
      `History definition not found: ${label}`,
    )
  }

  return definition
}

function normalizeNavigationHistoryText(
  value: string | null | undefined,
): string {
  return (value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

/* =========================================
   HISTORY SNAPSHOT TYPES
   ========================================= */

interface NavigationHistoryMovement {
  reason: string
  quantity: string
  stockAfter: string
  user: string
  timestamp: string | null
}

interface NavigationHistorySnapshot {
  currentStock: string
  entries: string
  exits: string
  totalMovements: string
  movements: NavigationHistoryMovement[]
}

/* =========================================
   HISTORY SNAPSHOT HELPERS
   ========================================= */

function getNavigationHistoryMovement(
  row: HTMLElement,
): NavigationHistoryMovement {
  const reason = row.querySelector(
    '.stock-history__movement-info strong',
  )

  const quantity = row.querySelector(
    '.stock-history__movement-quantity',
  )

  const timestamp =
    row.querySelector('time')

  if (
    !reason ||
    !quantity ||
    !timestamp
  ) {
    throw new Error(
      'Incomplete history movement',
    )
  }

  return {
    reason:
      normalizeNavigationHistoryText(
        reason.textContent,
      ),

    quantity:
      normalizeNavigationHistoryText(
        quantity.textContent,
      ),

    stockAfter:
      normalizeNavigationHistoryText(
        getNavigationHistoryDefinition(
          row,
          'Stock resultante',
        ).textContent,
      ),

    user:
      normalizeNavigationHistoryText(
        getNavigationHistoryDefinition(
          row,
          'Usuario responsable',
        ).textContent,
      ),

    timestamp:
      timestamp.getAttribute('datetime'),
  }
}

function getNavigationHistorySnapshot(
  productName: string,
): NavigationHistorySnapshot {
  const region =
    getNavigationHistoryRegion(
      productName,
    )

  const currentStockLabel =
    within(region).getByText(
      'Existencias actuales',
      { exact: true },
    )

  const currentStock =
    currentStockLabel.nextElementSibling

  if (!currentStock) {
    throw new Error(
      'Current history stock not found',
    )
  }

  return {
    currentStock:
      normalizeNavigationHistoryText(
        currentStock.textContent,
      ),

    entries:
      normalizeNavigationHistoryText(
        getNavigationHistoryDefinition(
          region,
          'Entradas',
        ).textContent,
      ),

    exits:
      normalizeNavigationHistoryText(
        getNavigationHistoryDefinition(
          region,
          'Salidas',
        ).textContent,
      ),

    totalMovements:
      normalizeNavigationHistoryText(
        getNavigationHistoryDefinition(
          region,
          'Movimientos',
        ).textContent,
      ),

    movements:
      getNavigationHistoryRows(
        productName,
      ).map(
        getNavigationHistoryMovement,
      ),
  }
}

async function readNavigationHistory(
  user: RouterTestUser,
  productName: string,
): Promise<NavigationHistorySnapshot> {
  await openNavigationHistory(
    user,
    productName,
  )

  const snapshot =
    getNavigationHistorySnapshot(
      productName,
    )

  await closeNavigationHistory(user)

  return snapshot
}

/* =========================================
   HISTORY ASSERTION HELPERS
   ========================================= */

function expectNavigationHistoryCount(
  snapshot: NavigationHistorySnapshot,
  expectedCount: number,
) {
  expect(
    snapshot.movements,
  ).toHaveLength(expectedCount)

  expect(
    snapshot.totalMovements,
  ).toBe(String(expectedCount))
}

function expectNavigationHistoryMovement(
  snapshot: NavigationHistorySnapshot,
  expected: Partial<NavigationHistoryMovement>,
) {
  expect(
    snapshot.movements,
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining(expected),
    ]),
  )
}

/* =========================================
   HISTORY PERSISTENCE TESTS
   5 TESTS
   ========================================= */

describe('AppRouter inventory history persistence', () => {
  /* =======================================
     NAV-H01
     INCOMING MOVEMENTS
     ======================================= */

  it('should preserve incoming stock movements after visiting the dashboard', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationMilkStock(1)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    expectNavigationMilkStock(4)

    const beforeNavigation =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expectNavigationHistoryCount(
      beforeNavigation,
      4,
    )

    expect(
      beforeNavigation.currentStock,
    ).toBe('4 L')

    expect(
      beforeNavigation.entries,
    ).toBe('+4 L')

    expect(
      beforeNavigation.exits,
    ).toBe('0 L')

    expect(
      beforeNavigation.movements.filter(
        (movement) =>
          movement.reason ===
          'Movimiento manual',
      ),
    ).toHaveLength(3)

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationMilkStock(4)

    const afterNavigation =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(
      afterNavigation,
    ).toEqual(beforeNavigation)
  })

  /* =======================================
     NAV-H02
     OUTGOING MOVEMENTS
     ======================================= */

  it('should preserve outgoing stock movements after visiting shopping', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationEggStock(2)

    await decreaseNavigationStock(
      user,
      NAVIGATION_EGGS,
      2,
    )

    expectNavigationEggStock(0)

    const beforeNavigation =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    expectNavigationHistoryCount(
      beforeNavigation,
      3,
    )

    expect(
      beforeNavigation.currentStock,
    ).toBe('0 ud.')

    expect(
      beforeNavigation.entries,
    ).toBe('+2 ud.')

    expect(
      beforeNavigation.exits,
    ).toBe('−2 ud.')

    expect(
      beforeNavigation.movements.filter(
        (movement) =>
          movement.quantity === '−1 ud.',
      ),
    ).toHaveLength(2)

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationEggStock(0)

    const afterNavigation =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    expect(
      afterNavigation,
    ).toEqual(beforeNavigation)
  })

  /* =======================================
     NAV-H03
     COMPLETE MOVEMENT TRACEABILITY
     ======================================= */

  it('should preserve movement quantities reasons resulting stock dates and users across navigation', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    await decreaseNavigationStock(
      user,
      NAVIGATION_MILK,
    )

    expectNavigationMilkStock(2)

    const beforeNavigation =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expectNavigationHistoryCount(
      beforeNavigation,
      4,
    )

    expect(
      beforeNavigation.currentStock,
    ).toBe('2 L')

    expect(
      beforeNavigation.entries,
    ).toBe('+3 L')

    expect(
      beforeNavigation.exits,
    ).toBe('−1 L')

    expectNavigationHistoryMovement(
      beforeNavigation,
      {
        reason: 'Stock inicial',
        quantity: '+1 L',
        stockAfter: '1 L',
      },
    )

    expectNavigationHistoryMovement(
      beforeNavigation,
      {
        reason: 'Movimiento manual',
        quantity: '+1 L',
        stockAfter: '2 L',
      },
    )

    expectNavigationHistoryMovement(
      beforeNavigation,
      {
        reason: 'Movimiento manual',
        quantity: '+1 L',
        stockAfter: '3 L',
      },
    )

    expectNavigationHistoryMovement(
      beforeNavigation,
      {
        reason: 'Movimiento manual',
        quantity: '−1 L',
        stockAfter: '2 L',
      },
    )

    for (
      const movement of
      beforeNavigation.movements
    ) {
      expect(
        movement.timestamp,
      ).not.toBeNull()

      expect(
        Number.isFinite(
          Date.parse(
            movement.timestamp ?? '',
          ),
        ),
      ).toBe(true)

      expect(
        movement.user,
      ).toBe('Usuario no registrado')
    }

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationMilkStock(2)

    const afterNavigation =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(
      afterNavigation,
    ).toEqual(beforeNavigation)
  })

  /* =======================================
     NAV-H04
     PRODUCT HISTORY ISOLATION
     ======================================= */

  it('should preserve independent movement histories for multiple products', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    await decreaseNavigationStock(
      user,
      NAVIGATION_EGGS,
    )

    await increaseNavigationStock(
      user,
      NAVIGATION_RICE,
      2,
    )

    expectNavigationMilkStock(4)

    expectNavigationEggStock(1)

    expectNavigationRiceStock(2)

    const milkBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    const eggsBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    const riceBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_RICE,
      )

    expectNavigationHistoryCount(
      milkBefore,
      4,
    )

    expectNavigationHistoryCount(
      eggsBefore,
      2,
    )

    expectNavigationHistoryCount(
      riceBefore,
      2,
    )

    expect(
      milkBefore.currentStock,
    ).toBe('4 L')

    expect(
      eggsBefore.currentStock,
    ).toBe('1 ud.')

    expect(
      riceBefore.currentStock,
    ).toBe('2 paq.')

    await navigateFromHomeSidebar(
      user,
      'shopping',
    )

    await navigateFromBottom(
      user,
      'dashboard',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationMilkStock(4)

    expectNavigationEggStock(1)

    expectNavigationRiceStock(2)

    const milkAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    const eggsAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    const riceAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_RICE,
      )

    expect(milkAfter).toEqual(milkBefore)

    expect(eggsAfter).toEqual(eggsBefore)

    expect(riceAfter).toEqual(riceBefore)
  })

  /* =======================================
     NAV-H05
     CONTINUED HISTORY REGISTRATION
     ======================================= */

  it('should append new movements after returning to inventory without losing or duplicating previous movements', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    expectNavigationMilkStock(3)

    const initialHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expectNavigationHistoryCount(
      initialHistory,
      3,
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    const restoredHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(
      restoredHistory,
    ).toEqual(initialHistory)

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
    )

    await decreaseNavigationStock(
      user,
      NAVIGATION_MILK,
    )

    expectNavigationMilkStock(3)

    const extendedHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expectNavigationHistoryCount(
      extendedHistory,
      5,
    )

    expect(
      extendedHistory.currentStock,
    ).toBe('3 L')

    expect(
      extendedHistory.entries,
    ).toBe('+4 L')

    expect(
      extendedHistory.exits,
    ).toBe('−1 L')

    expectNavigationHistoryMovement(
      extendedHistory,
      {
        reason: 'Movimiento manual',
        quantity: '+1 L',
        stockAfter: '4 L',
      },
    )

    expectNavigationHistoryMovement(
      extendedHistory,
      {
        reason: 'Movimiento manual',
        quantity: '−1 L',
        stockAfter: '3 L',
      },
    )

    const remainingMovements = [
      ...extendedHistory.movements,
    ]

    for (
      const previousMovement of
      initialHistory.movements
    ) {
      const index =
        remainingMovements.findIndex(
          (movement) =>
            movement.reason ===
              previousMovement.reason &&
            movement.quantity ===
              previousMovement.quantity &&
            movement.stockAfter ===
              previousMovement.stockAfter &&
            movement.user ===
              previousMovement.user &&
            movement.timestamp ===
              previousMovement.timestamp,
        )

      expect(index).toBeGreaterThanOrEqual(0)

      remainingMovements.splice(index, 1)
    }

    expect(
      remainingMovements,
    ).toHaveLength(2)

    await navigateFromBottom(
      user,
      'shopping',
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectNavigationMilkStock(3)

    const finalHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(
      finalHistory,
    ).toEqual(extendedHistory)
  })
})

/* =========================================
   BLOCK 6.4.4.C
   ADDED INVENTORY PRODUCTS PERSISTENCE
   ========================================= */

/* =========================================
   PRODUCT TEST CONSTANTS
   ========================================= */

const NAVIGATION_COFFEE = 'Café molido'
const NAVIGATION_BREAD = 'Pan integral'
const NAVIGATION_CARROTS = 'Zanahorias'

interface NavigationNewProductValues {
  name: string
  stock: number
  minStock: number
  location: string
}

/* =========================================
   ADD PRODUCT DIALOG HELPERS
   ========================================= */

function getNavigationAddProductDialog() {
  return screen.getByRole('dialog', {
    name: 'Añadir a mi despensa',
  })
}

async function openNavigationAddProduct(
  user: RouterTestUser,
) {
  await user.click(
    screen.getByRole('button', {
      name: 'Añadir producto',
    }),
  )

  const dialog =
    getNavigationAddProductDialog()

  expect(dialog).toBeInTheDocument()

  return dialog
}

function getNavigationCatalogSearch() {
  return within(
    getNavigationAddProductDialog(),
  ).getByRole('searchbox', {
    name: 'Buscar producto',
  })
}

function getNavigationCatalogProduct(
  productName: string,
) {
  return within(
    getNavigationAddProductDialog(),
  ).getByRole('button', {
    name: new RegExp(`^${productName}`),
  })
}

async function searchNavigationCatalog(
  user: RouterTestUser,
  productName: string,
) {
  const search =
    getNavigationCatalogSearch()

  await user.clear(search)

  await user.type(
    search,
    productName,
  )
}

async function selectNavigationCatalogProduct(
  user: RouterTestUser,
  productName: string,
) {
  await searchNavigationCatalog(
    user,
    productName,
  )

  const product =
    getNavigationCatalogProduct(
      productName,
    )

  await user.click(product)

  expect(product).toHaveAttribute(
    'aria-pressed',
    'true',
  )
}

function getNavigationAddSubmitButton() {
  return within(
    getNavigationAddProductDialog(),
  ).getByRole('button', {
    name: 'Añadir a la despensa',
  })
}

async function cancelNavigationAddProduct(
  user: RouterTestUser,
) {
  await user.click(
    within(
      getNavigationAddProductDialog(),
    ).getByRole('button', {
      name: 'Cancelar',
    }),
  )

  expect(
    screen.queryByRole('dialog', {
      name: 'Añadir a mi despensa',
    }),
  ).not.toBeInTheDocument()
}

/* =========================================
   PRODUCT CONFIGURATION HELPERS
   ========================================= */

async function configureNavigationNewProduct(
  user: RouterTestUser,
  values: NavigationNewProductValues,
) {
  const dialog =
    getNavigationAddProductDialog()

  const stockInput =
    within(dialog).getByRole('textbox', {
      name: 'Stock inicial',
    })

  const minimumInput =
    within(dialog).getByRole('textbox', {
      name: 'Stock mínimo',
    })

  await user.clear(stockInput)

  await user.type(
    stockInput,
    String(values.stock),
  )

  await user.clear(minimumInput)

  await user.type(
    minimumInput,
    String(values.minStock),
  )

  const locationGroup =
    within(dialog).getByRole('group', {
      name: 'Ubicación',
    })

  const locationButton =
    within(locationGroup).getByRole(
      'button',
      {
        name: values.location,
      },
    )

  await user.click(locationButton)

  expect(stockInput).toHaveValue(
    String(values.stock),
  )

  expect(minimumInput).toHaveValue(
    String(values.minStock),
  )

  expect(locationButton).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    getNavigationAddSubmitButton(),
  ).toBeEnabled()
}

async function addNavigationInventoryProduct(
  user: RouterTestUser,
  values: NavigationNewProductValues,
) {
  expect(
    screen.queryByRole('article', {
      name: values.name,
    }),
  ).not.toBeInTheDocument()

  await openNavigationAddProduct(user)

  await selectNavigationCatalogProduct(
    user,
    values.name,
  )

  await configureNavigationNewProduct(
    user,
    values,
  )

  await user.click(
    getNavigationAddSubmitButton(),
  )

  expect(
    screen.queryByRole('dialog', {
      name: 'Añadir a mi despensa',
    }),
  ).not.toBeInTheDocument()

  expect(
    getNavigationInventoryProduct(
      values.name,
    ),
  ).toBeInTheDocument()
}

/* =========================================
   PRODUCT ASSERTION HELPERS
   ========================================= */
function expectNavigationAddedProduct(
  productName: string,
  stockText: string,
  minimumText: string,
  location: string,
) {
  const product =
    getNavigationInventoryProduct(
      productName,
    )

  expect(product).toBeInTheDocument()

  expect(
    within(product).getByRole(
      'progressbar',
      {
        name:
          `Cumplimiento del stock mínimo de ${productName}`,
      },
    ),
  ).toHaveAttribute(
    'aria-valuetext',
    `Stock actual: ${stockText}. Mínimo: ${minimumText}.`,
  )

  expect(
    within(product).getByText(
      (content, element) =>
        element?.tagName === 'P' &&
        content.trim().endsWith(
          ` · ${location}`,
        ),
    ),
  ).toBeInTheDocument()

  expect(
    screen.getAllByRole('article', {
      name: productName,
    }),
  ).toHaveLength(1)
}


/* =========================================
   INVENTORY COUNT HELPERS
   ========================================= */

function getNavigationInventoryCount() {
  const list = screen.getByRole('list', {
    name: 'Productos de la despensa',
  })

  return within(list).getAllByRole(
    'article',
  ).length
}

/* =========================================
   EMPTY HISTORY ASSERTION
   ========================================= */

async function expectNavigationEmptyHistory(
  user: RouterTestUser,
  productName: string,
) {
  await openNavigationHistory(
    user,
    productName,
  )

  const region =
    getNavigationHistoryRegion(
      productName,
    )

  expect(
    getNavigationHistoryDefinition(
      region,
      'Movimientos',
    ),
  ).toHaveTextContent(/^0$/)

  expect(
    within(region).queryByRole('list', {
      name:
        'Historial cronológico de existencias',
    }),
  ).not.toBeInTheDocument()

  await closeNavigationHistory(user)
}

/* =========================================
   ADDED PRODUCT PERSISTENCE TESTS
   4 TESTS
   ========================================= */

describe('AppRouter added inventory products persistence', () => {
  /* =======================================
     NAV-PR01
     SINGLE PRODUCT PERSISTENCE
     ======================================= */

  it('should preserve an added inventory product after visiting the dashboard', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expect(
      getNavigationInventoryCount(),
    ).toBe(7)

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_COFFEE,
        stock: 5,
        minStock: 2,
        location: 'Despensa',
      },
    )

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '5 paquetes',
      '2 paquetes',
      'Despensa',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '5 paquetes',
      '2 paquetes',
      'Despensa',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    expectNavigationMilkStock(1)

    expectNavigationEggStock(2)
  })

  /* =======================================
     NAV-PR02
     MULTIPLE PRODUCT PERSISTENCE
     ======================================= */

  it('should preserve multiple added inventory products after visiting shopping', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_COFFEE,
        stock: 5,
        minStock: 2,
        location: 'Despensa',
      },
    )

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_BREAD,
        stock: 3,
        minStock: 1,
        location: 'Congelador',
      },
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(9)

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '5 paquetes',
      '2 paquetes',
      'Despensa',
    )

    expectNavigationAddedProduct(
      NAVIGATION_BREAD,
      '3 unidades',
      '1 unidad',
      'Congelador',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '5 paquetes',
      '2 paquetes',
      'Despensa',
    )

    expectNavigationAddedProduct(
      NAVIGATION_BREAD,
      '3 unidades',
      '1 unidad',
      'Congelador',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(9)

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(9)

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '5 paquetes',
      '2 paquetes',
      'Despensa',
    )

    expectNavigationAddedProduct(
      NAVIGATION_BREAD,
      '3 unidades',
      '1 unidad',
      'Congelador',
    )
  })

  /* =======================================
     NAV-PR03
     INITIAL MOVEMENT PERSISTENCE
     ======================================= */

  it('should preserve initial stock movements and avoid creating movements for zero initial stock', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_COFFEE,
        stock: 5,
        minStock: 2,
        location: 'Despensa',
      },
    )

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_CARROTS,
        stock: 0,
        minStock: 3,
        location: 'Nevera',
      },
    )

    const coffeeHistoryBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_COFFEE,
      )

    expectNavigationHistoryCount(
      coffeeHistoryBefore,
      1,
    )

    expect(
      coffeeHistoryBefore.currentStock,
    ).toBe('5 paq.')

    expect(
      coffeeHistoryBefore.entries,
    ).toBe('+5 paq.')

    expect(
      coffeeHistoryBefore.exits,
    ).toBe('0 paq.')

    expectNavigationHistoryMovement(
      coffeeHistoryBefore,
      {
        reason: 'Stock inicial',
        quantity: '+5 paq.',
        stockAfter: '5 paq.',
        user: 'Usuario no registrado',
      },
    )

    expectNavigationAddedProduct(
      NAVIGATION_CARROTS,
      '0 unidades',
      '3 unidades',
      'Nevera',
    )

    await expectNavigationEmptyHistory(
      user,
      NAVIGATION_CARROTS,
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '5 paquetes',
      '2 paquetes',
      'Despensa',
    )

    expectNavigationAddedProduct(
      NAVIGATION_CARROTS,
      '0 unidades',
      '3 unidades',
      'Nevera',
    )

    const coffeeHistoryAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_COFFEE,
      )

    expect(
      coffeeHistoryAfter,
    ).toEqual(coffeeHistoryBefore)

    await expectNavigationEmptyHistory(
      user,
      NAVIGATION_CARROTS,
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(9)
  })

  /* =======================================
     NAV-PR04
     DUPLICATE PROTECTION AND CONTINUITY
     ======================================= */

  it('should prevent duplicate additions and allow further stock adjustments after returning to inventory', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_COFFEE,
        stock: 5,
        minStock: 2,
        location: 'Despensa',
      },
    )

    const initialHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_COFFEE,
      )

    expectNavigationHistoryCount(
      initialHistory,
      1,
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    await openNavigationAddProduct(user)

    await searchNavigationCatalog(
      user,
      NAVIGATION_COFFEE,
    )

    expect(
      getNavigationCatalogProduct(
        NAVIGATION_COFFEE,
      ),
    ).toHaveTextContent(
      'Ya está en tu despensa',
    )

    await user.click(
      getNavigationCatalogProduct(
        NAVIGATION_COFFEE,
      ),
    )

    expect(
      within(
        getNavigationAddProductDialog(),
      ).getByText(
        'Este producto ya existe',
      ),
    ).toBeInTheDocument()

    expect(
      getNavigationAddSubmitButton(),
    ).toBeDisabled()

    expect(
      within(
        getNavigationAddProductDialog(),
      ).queryByRole('textbox', {
        name: 'Stock inicial',
      }),
    ).not.toBeInTheDocument()

    await cancelNavigationAddProduct(user)

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    const unchangedHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_COFFEE,
      )

    expect(
      unchangedHistory,
    ).toEqual(initialHistory)

    await increaseNavigationStock(
      user,
      NAVIGATION_COFFEE,
      2,
    )

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '7 paquetes',
      '2 paquetes',
      'Despensa',
    )

    const extendedHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_COFFEE,
      )

    expectNavigationHistoryCount(
      extendedHistory,
      3,
    )

    expect(
      extendedHistory.currentStock,
    ).toBe('7 paq.')

    expect(
      extendedHistory.entries,
    ).toBe('+7 paq.')

    expect(
      extendedHistory.exits,
    ).toBe('0 paq.')

    expect(
      extendedHistory.movements,
    ).toEqual(
      expect.arrayContaining(
        initialHistory.movements,
      ),
    )

    expect(
      extendedHistory.movements.filter(
        (movement) =>
          movement.reason === 'Stock inicial',
      ),
    ).toHaveLength(1)

    expectNavigationHistoryMovement(
      extendedHistory,
      {
        reason: 'Movimiento manual',
        quantity: '+1 paq.',
        stockAfter: '6 paq.',
      },
    )

    expectNavigationHistoryMovement(
      extendedHistory,
      {
        reason: 'Movimiento manual',
        quantity: '+1 paq.',
        stockAfter: '7 paq.',
      },
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '7 paquetes',
      '2 paquetes',
      'Despensa',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    const finalHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_COFFEE,
      )

    expect(
      finalHistory,
    ).toEqual(extendedHistory)
  })
})

/* =========================================
   BLOCK 6.4.4.D
   INVENTORY CONFIGURATION PERSISTENCE
   ========================================= */

/* =========================================
   CONFIGURATION TEST TYPES
   ========================================= */

interface NavigationConfigurationChanges {
  minStock?: number
  location?: string
}

/* =========================================
   CONFIGURATION DIALOG HELPERS
   ========================================= */

function getNavigationConfigurationDialog() {
  return screen.getByRole('dialog', {
    name: 'Configurar producto',
  })
}

async function openNavigationConfiguration(
  user: RouterTestUser,
  productName: string,
) {
  const product =
    getNavigationInventoryProduct(
      productName,
    )

  await user.click(
    within(product).getByRole('button', {
      name: `Opciones de ${productName}`,
    }),
  )

  const operations =
    within(product).getByRole('group', {
      name: `Operaciones de ${productName}`,
    })

  await user.click(
    within(operations).getByRole('button', {
      name: 'Configurar producto',
    }),
  )

  const dialog =
    getNavigationConfigurationDialog()

  expect(dialog).toBeInTheDocument()

  expect(
    within(dialog).getByRole('region', {
      name: 'Producto seleccionado',
    }),
  ).toHaveTextContent(productName)

  return dialog
}

function getNavigationConfigurationMinimum() {
  return within(
    getNavigationConfigurationDialog(),
  ).getByRole('textbox', {
    name: /^Stock mínimo/,
  })
}

function getNavigationConfigurationLocation(
  location: string,
) {
  const group = within(
    getNavigationConfigurationDialog(),
  ).getByRole('group', {
    name: 'Ubicación',
  })

  return within(group).getByRole('button', {
    name: location,
  })
}

function getNavigationConfigurationSave() {
  return within(
    getNavigationConfigurationDialog(),
  ).getByRole('button', {
    name: 'Guardar cambios',
  })
}

async function cancelNavigationConfiguration(
  user: RouterTestUser,
) {
  await user.click(
    within(
      getNavigationConfigurationDialog(),
    ).getByRole('button', {
      name: 'Cancelar',
    }),
  )

  expect(
    screen.queryByRole('dialog', {
      name: 'Configurar producto',
    }),
  ).not.toBeInTheDocument()
}

/* =========================================
   CONFIGURATION MUTATION HELPERS
   ========================================= */

async function editNavigationConfiguration(
  user: RouterTestUser,
  productName: string,
  changes: NavigationConfigurationChanges,
) {
  await openNavigationConfiguration(
    user,
    productName,
  )

  expect(
    getNavigationConfigurationSave(),
  ).toBeDisabled()

  if (changes.minStock !== undefined) {
    const minimumInput =
      getNavigationConfigurationMinimum()

    await user.clear(minimumInput)

    await user.type(
      minimumInput,
      String(changes.minStock),
    )

    expect(minimumInput).toHaveValue(
      String(changes.minStock),
    )
  }

  if (changes.location !== undefined) {
    const locationButton =
      getNavigationConfigurationLocation(
        changes.location,
      )

    await user.click(locationButton)

    expect(locationButton).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  }

  expect(
    getNavigationConfigurationSave(),
  ).toBeEnabled()

  await user.click(
    getNavigationConfigurationSave(),
  )

  expect(
    screen.queryByRole('dialog', {
      name: 'Configurar producto',
    }),
  ).not.toBeInTheDocument()
}

/* =========================================
   CONFIGURATION ASSERTION HELPERS
   ========================================= */

async function expectNavigationSavedConfiguration(
  user: RouterTestUser,
  productName: string,
  minStock: number,
  location: string,
) {
  await openNavigationConfiguration(
    user,
    productName,
  )

  expect(
    getNavigationConfigurationMinimum(),
  ).toHaveValue(String(minStock))

  expect(
    getNavigationConfigurationLocation(
      location,
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    getNavigationConfigurationSave(),
  ).toBeDisabled()

  expect(
    within(
      getNavigationConfigurationDialog(),
    ).getByText(
      'No hay cambios pendientes.',
    ),
  ).toBeInTheDocument()

  await cancelNavigationConfiguration(user)
}

/* =========================================
   CONFIGURATION PERSISTENCE TESTS
   4 TESTS
   ========================================= */

describe('AppRouter inventory configuration persistence', () => {
  /* =======================================
     NAV-CF01
     MINIMUM STOCK PERSISTENCE
     ======================================= */

  it('should preserve an updated minimum stock after visiting the dashboard', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationAddedProduct(
      'Leche entera',
      '1 litro',
      '3 litros',
      'Nevera',
    )

    await editNavigationConfiguration(
      user,
      'Leche entera',
      {
        minStock: 5,
      },
    )

    expectNavigationAddedProduct(
      'Leche entera',
      '1 litro',
      '5 litros',
      'Nevera',
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      'Leche entera',
      '1 litro',
      '5 litros',
      'Nevera',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Leche entera',
      5,
      'Nevera',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(7)
  })

  /* =======================================
     NAV-CF02
     STORAGE LOCATION PERSISTENCE
     ======================================= */

  it('should preserve an updated storage location after visiting shopping', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '6 unidades',
      'Nevera',
    )

    await editNavigationConfiguration(
      user,
      'Huevos',
      {
        location: 'Despensa',
      },
    )

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '6 unidades',
      'Despensa',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '6 unidades',
      'Despensa',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Huevos',
      6,
      'Despensa',
    )

    expectNavigationAddedProduct(
      'Leche entera',
      '1 litro',
      '3 litros',
      'Nevera',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(7)
  })

  /* =======================================
     NAV-CF03
     INDEPENDENT PRODUCT CONFIGURATIONS
     ======================================= */

  it('should preserve independent configurations of multiple products across navigation', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await editNavigationConfiguration(
      user,
      'Leche entera',
      {
        minStock: 5,
        location: 'Despensa',
      },
    )

    await editNavigationConfiguration(
      user,
      'Huevos',
      {
        minStock: 8,
        location: 'Congelador',
      },
    )

    await editNavigationConfiguration(
      user,
      'Arroz',
      {
        minStock: 4,
      },
    )

    await editNavigationConfiguration(
      user,
      'Manzanas',
      {
        location: 'Nevera',
      },
    )

    expectNavigationAddedProduct(
      'Leche entera',
      '1 litro',
      '5 litros',
      'Despensa',
    )

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '8 unidades',
      'Congelador',
    )

    expectNavigationAddedProduct(
      'Arroz',
      '0 paquetes',
      '4 paquetes',
      'Despensa',
    )

    expectNavigationAddedProduct(
      'Manzanas',
      '4 unidades',
      '3 unidades',
      'Nevera',
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      'Leche entera',
      '1 litro',
      '5 litros',
      'Despensa',
    )

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '8 unidades',
      'Congelador',
    )

    expectNavigationAddedProduct(
      'Arroz',
      '0 paquetes',
      '4 paquetes',
      'Despensa',
    )

    expectNavigationAddedProduct(
      'Manzanas',
      '4 unidades',
      '3 unidades',
      'Nevera',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Leche entera',
      5,
      'Despensa',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Huevos',
      8,
      'Congelador',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Arroz',
      4,
      'Despensa',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Manzanas',
      3,
      'Nevera',
    )

    expectNavigationAddedProduct(
      'Leche semidesnatada',
      '4 litros',
      '2 litros',
      'Nevera',
    )

    expectNavigationAddedProduct(
      'Tomates',
      '3 unidades',
      '5 unidades',
      'Nevera',
    )

    expectNavigationAddedProduct(
      'Yogur natural',
      '0 unidades',
      '4 unidades',
      'Nevera',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(7)
  })

  /* =======================================
     NAV-CF04
     CONFIGURATION AND STOCK INTEGRITY
     ======================================= */

  it('should preserve configuration changes without modifying stock or generating stock movements', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await increaseNavigationStock(
      user,
      'Leche entera',
      2,
    )

    expectNavigationAddedProduct(
      'Leche entera',
      '3 litros',
      '3 litros',
      'Nevera',
    )

    const milkHistoryBefore =
      await readNavigationHistory(
        user,
        'Leche entera',
      )

    const eggHistoryBefore =
      await readNavigationHistory(
        user,
        'Huevos',
      )

    expectNavigationHistoryCount(
      milkHistoryBefore,
      3,
    )

    expectNavigationHistoryCount(
      eggHistoryBefore,
      1,
    )

    await expectNavigationEmptyHistory(
      user,
      'Arroz',
    )

    await editNavigationConfiguration(
      user,
      'Leche entera',
      {
        minStock: 6,
        location: 'Despensa',
      },
    )

    await editNavigationConfiguration(
      user,
      'Huevos',
      {
        minStock: 9,
        location: 'Otros',
      },
    )

    await editNavigationConfiguration(
      user,
      'Arroz',
      {
        minStock: 5,
        location: 'Sin ubicación',
      },
    )

    expectNavigationAddedProduct(
      'Leche entera',
      '3 litros',
      '6 litros',
      'Despensa',
    )

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '9 unidades',
      'Otros',
    )

    expectNavigationAddedProduct(
      'Arroz',
      '0 paquetes',
      '5 paquetes',
      'Sin ubicación',
    )

    const milkHistoryAfterEdit =
      await readNavigationHistory(
        user,
        'Leche entera',
      )

    const eggHistoryAfterEdit =
      await readNavigationHistory(
        user,
        'Huevos',
      )

    expect(
      milkHistoryAfterEdit,
    ).toEqual(milkHistoryBefore)

    expect(
      eggHistoryAfterEdit,
    ).toEqual(eggHistoryBefore)

    await expectNavigationEmptyHistory(
      user,
      'Arroz',
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectInventoryPage()

    expectNavigationAddedProduct(
      'Leche entera',
      '3 litros',
      '6 litros',
      'Despensa',
    )

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '9 unidades',
      'Otros',
    )

    expectNavigationAddedProduct(
      'Arroz',
      '0 paquetes',
      '5 paquetes',
      'Sin ubicación',
    )

    const milkHistoryAfterNavigation =
      await readNavigationHistory(
        user,
        'Leche entera',
      )

    const eggHistoryAfterNavigation =
      await readNavigationHistory(
        user,
        'Huevos',
      )

    expect(
      milkHistoryAfterNavigation,
    ).toEqual(milkHistoryBefore)

    expect(
      eggHistoryAfterNavigation,
    ).toEqual(eggHistoryBefore)

    await expectNavigationEmptyHistory(
      user,
      'Arroz',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Leche entera',
      6,
      'Despensa',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Huevos',
      9,
      'Otros',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Arroz',
      5,
      'Sin ubicación',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(7)
  })
})

/* =========================================
   BLOCK 6.4.4.E
   INTEGRATED PERSISTENCE AND DEMO RESET
   ========================================= */

/* =========================================
   RESET DIALOG HELPERS
   ========================================= */

function getNavigationResetDialog() {
  return screen.getByRole('dialog', {
    name: 'Restablecer demostración',
  })
}

async function openNavigationResetDialog(
  user: RouterTestUser,
) {
  await user.click(
    within(
      screen.getByRole('main'),
    ).getByRole('button', {
      name: 'Restablecer demostración',
    }),
  )

  const dialog =
    getNavigationResetDialog()

  expect(dialog).toBeInTheDocument()

  return dialog
}

async function cancelNavigationReset(
  user: RouterTestUser,
) {
  await user.click(
    within(
      getNavigationResetDialog(),
    ).getByRole('button', {
      name: 'Cancelar',
    }),
  )

  expect(
    screen.queryByRole('dialog', {
      name: 'Restablecer demostración',
    }),
  ).not.toBeInTheDocument()
}

async function confirmNavigationReset(
  user: RouterTestUser,
) {
  await user.click(
    within(
      getNavigationResetDialog(),
    ).getByRole('button', {
      name: 'Restablecer',
    }),
  )

  expect(
    screen.queryByRole('dialog', {
      name: 'Restablecer demostración',
    }),
  ).not.toBeInTheDocument()

  expectCurrentPath(INVENTORY_PATH)

  expectInventoryPage()
}

/* =========================================
   INTEGRATED INVENTORY STATE HELPERS
   ========================================= */

async function createNavigationModifiedInventory(
  user: RouterTestUser,
) {
  await increaseNavigationStock(
    user,
    'Leche entera',
    3,
  )

  await decreaseNavigationStock(
    user,
    'Huevos',
    1,
  )

  await editNavigationConfiguration(
    user,
    'Leche entera',
    {
      minStock: 6,
      location: 'Despensa',
    },
  )

  await editNavigationConfiguration(
    user,
    'Huevos',
    {
      minStock: 8,
      location: 'Congelador',
    },
  )

  await addNavigationInventoryProduct(
    user,
    {
      name: 'Café molido',
      stock: 5,
      minStock: 2,
      location: 'Despensa',
    },
  )

  await addNavigationInventoryProduct(
    user,
    {
      name: 'Pan integral',
      stock: 3,
      minStock: 1,
      location: 'Congelador',
    },
  )

  expectNavigationModifiedInventory()
}

function expectNavigationModifiedInventory() {
  expect(
    getNavigationInventoryCount(),
  ).toBe(9)

  expectNavigationAddedProduct(
    'Leche entera',
    '4 litros',
    '6 litros',
    'Despensa',
  )

  expectNavigationAddedProduct(
    'Huevos',
    '1 unidad',
    '8 unidades',
    'Congelador',
  )

  expectNavigationAddedProduct(
    'Café molido',
    '5 paquetes',
    '2 paquetes',
    'Despensa',
  )

  expectNavigationAddedProduct(
    'Pan integral',
    '3 unidades',
    '1 unidad',
    'Congelador',
  )

  expectNavigationAddedProduct(
    'Arroz',
    '0 paquetes',
    '2 paquetes',
    'Despensa',
  )

  expectNavigationAddedProduct(
    'Leche semidesnatada',
    '4 litros',
    '2 litros',
    'Nevera',
  )

  expectNavigationAddedProduct(
    'Manzanas',
    '4 unidades',
    '3 unidades',
    'Despensa',
  )

  expectNavigationAddedProduct(
    'Tomates',
    '3 unidades',
    '5 unidades',
    'Nevera',
  )

  expectNavigationAddedProduct(
    'Yogur natural',
    '0 unidades',
    '4 unidades',
    'Nevera',
  )
}

/* =========================================
   INITIAL INVENTORY ASSERTION
   ========================================= */

function expectNavigationInitialInventory() {
  expectInventoryPage()

  expect(
    getNavigationInventoryCount(),
  ).toBe(7)

  expectNavigationAddedProduct(
    'Leche entera',
    '1 litro',
    '3 litros',
    'Nevera',
  )

  expectNavigationAddedProduct(
    'Leche semidesnatada',
    '4 litros',
    '2 litros',
    'Nevera',
  )

  expectNavigationAddedProduct(
    'Huevos',
    '2 unidades',
    '6 unidades',
    'Nevera',
  )

  expectNavigationAddedProduct(
    'Arroz',
    '0 paquetes',
    '2 paquetes',
    'Despensa',
  )

  expectNavigationAddedProduct(
    'Manzanas',
    '4 unidades',
    '3 unidades',
    'Despensa',
  )

  expectNavigationAddedProduct(
    'Tomates',
    '3 unidades',
    '5 unidades',
    'Nevera',
  )

  expectNavigationAddedProduct(
    'Yogur natural',
    '0 unidades',
    '4 unidades',
    'Nevera',
  )

  expect(
    screen.queryByRole('article', {
      name: 'Café molido',
    }),
  ).not.toBeInTheDocument()

  expect(
    screen.queryByRole('article', {
      name: 'Pan integral',
    }),
  ).not.toBeInTheDocument()
}

/* =========================================
   INTEGRATED HISTORY SNAPSHOTS
   ========================================= */

async function readNavigationInitialHistories(
  user: RouterTestUser,
) {
  const milk =
    await readNavigationHistory(
      user,
      'Leche entera',
    )

  const eggs =
    await readNavigationHistory(
      user,
      'Huevos',
    )

  const semiSkimmedMilk =
    await readNavigationHistory(
      user,
      'Leche semidesnatada',
    )

  const apples =
    await readNavigationHistory(
      user,
      'Manzanas',
    )

  const tomatoes =
    await readNavigationHistory(
      user,
      'Tomates',
    )

  return {
    milk,
    eggs,
    semiSkimmedMilk,
    apples,
    tomatoes,
  }
}

async function readNavigationModifiedHistories(
  user: RouterTestUser,
) {
  const milk =
    await readNavigationHistory(
      user,
      'Leche entera',
    )

  const eggs =
    await readNavigationHistory(
      user,
      'Huevos',
    )

  const coffee =
    await readNavigationHistory(
      user,
      'Café molido',
    )

  const bread =
    await readNavigationHistory(
      user,
      'Pan integral',
    )

  expectNavigationHistoryCount(milk, 4)

  expectNavigationHistoryCount(eggs, 2)

  expectNavigationHistoryCount(coffee, 1)

  expectNavigationHistoryCount(bread, 1)

  return {
    milk,
    eggs,
    coffee,
    bread,
  }
}

/* =========================================
   INTEGRATED NAVIGATION HELPER
   ========================================= */

async function navigateThroughHomeModules(
  user: RouterTestUser,
) {
  await navigateFromHomeSidebar(
    user,
    'dashboard',
  )

  expectInventoryPageAbsent()

  await navigateFromBottom(
    user,
    'shopping',
  )

  expectInventoryPageAbsent()

  await navigateFromHomeSidebar(
    user,
    'inventory',
  )

  expectInventoryPage()
}

/* =========================================
   INTEGRATED PERSISTENCE TESTS
   5 TESTS
   ========================================= */

describe('AppRouter integrated inventory persistence and reset', () => {
  /* =======================================
     NAV-RS01
     COMPLETE STATE PERSISTENCE
     ======================================= */

  it('should preserve stock, added products, configurations and history together across navigation', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationInitialInventory()

    await createNavigationModifiedInventory(
      user,
    )

    const historiesBefore =
      await readNavigationModifiedHistories(
        user,
      )

    await navigateThroughHomeModules(user)

    expectNavigationModifiedInventory()

    const historiesAfter =
      await readNavigationModifiedHistories(
        user,
      )

    expect(historiesAfter).toEqual(
      historiesBefore,
    )

    await expectNavigationSavedConfiguration(
      user,
      'Leche entera',
      6,
      'Despensa',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Huevos',
      8,
      'Congelador',
    )

    await navigateThroughHomeModules(user)

    expectNavigationModifiedInventory()

    const finalHistories =
      await readNavigationModifiedHistories(
        user,
      )

    expect(finalHistories).toEqual(
      historiesBefore,
    )
  }, 30000)

  /* =======================================
     NAV-RS02
     RESET CANCELLATION
     ======================================= */

  it('should preserve the complete modified inventory when demo reset is cancelled', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await createNavigationModifiedInventory(
      user,
    )

    const historiesBefore =
      await readNavigationModifiedHistories(
        user,
      )

    await navigateThroughHomeModules(user)

    await openNavigationResetDialog(user)

    await cancelNavigationReset(user)

    expectCurrentPath(INVENTORY_PATH)

    expectNavigationModifiedInventory()

    const historiesAfterCancellation =
      await readNavigationModifiedHistories(
        user,
      )

    expect(
      historiesAfterCancellation,
    ).toEqual(historiesBefore)

    await navigateThroughHomeModules(user)

    expectNavigationModifiedInventory()

    const historiesAfterNavigation =
      await readNavigationModifiedHistories(
        user,
      )

    expect(
      historiesAfterNavigation,
    ).toEqual(historiesBefore)
  }, 30000)

  /* =======================================
     NAV-RS03
     COMPLETE INVENTORY RESET
     ======================================= */

  it('should restore the original inventory and movement history after confirming demo reset', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationInitialInventory()

    const initialHistories =
      await readNavigationInitialHistories(
        user,
      )

    await expectNavigationEmptyHistory(
      user,
      'Arroz',
    )

    await expectNavigationEmptyHistory(
      user,
      'Yogur natural',
    )

    await createNavigationModifiedInventory(
      user,
    )

    await readNavigationModifiedHistories(
      user,
    )

    await navigateThroughHomeModules(user)

    expectNavigationModifiedInventory()

    await openNavigationResetDialog(user)

    await confirmNavigationReset(user)

    expectNavigationInitialInventory()

    const restoredHistories =
      await readNavigationInitialHistories(
        user,
      )

    expect(restoredHistories).toEqual(
      initialHistories,
    )

    await expectNavigationEmptyHistory(
      user,
      'Arroz',
    )

    await expectNavigationEmptyHistory(
      user,
      'Yogur natural',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Leche entera',
      3,
      'Nevera',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Huevos',
      6,
      'Nevera',
    )
  }, 30000)

  /* =======================================
     NAV-RS04
     RESET STATE PERSISTENCE
     ======================================= */

  it('should preserve the restored inventory across navigation and browser history', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    const initialHistories =
      await readNavigationInitialHistories(
        user,
      )

    await createNavigationModifiedInventory(
      user,
    )

    await openNavigationResetDialog(user)

    await confirmNavigationReset(user)

    expectNavigationInitialInventory()

    await navigateThroughHomeModules(user)

    expectNavigationInitialInventory()

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectNavigationInitialInventory()

    await navigateForward(
      HOME_PATH,
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectNavigationInitialInventory()

    const finalHistories =
      await readNavigationInitialHistories(
        user,
      )

    expect(finalHistories).toEqual(
      initialHistories,
    )

    await expectNavigationEmptyHistory(
      user,
      'Arroz',
    )

    await expectNavigationEmptyHistory(
      user,
      'Yogur natural',
    )
  }, 30000)

  /* =======================================
     NAV-RS05
     MUTATIONS AFTER RESET
     ======================================= */

  it('should allow new inventory mutations after reset without recovering previous data', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    const initialMilkHistory =
      await readNavigationHistory(
        user,
        'Leche entera',
      )

    await createNavigationModifiedInventory(
      user,
    )

    await openNavigationResetDialog(user)

    await confirmNavigationReset(user)

    expectNavigationInitialInventory()

    await increaseNavigationStock(
      user,
      'Leche entera',
      1,
    )

    await editNavigationConfiguration(
      user,
      'Leche entera',
      {
        minStock: 4,
        location: 'Otros',
      },
    )

    await addNavigationInventoryProduct(
      user,
      {
        name: 'Café molido',
        stock: 2,
        minStock: 1,
        location: 'Nevera',
      },
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    expectNavigationAddedProduct(
      'Leche entera',
      '2 litros',
      '4 litros',
      'Otros',
    )

    expectNavigationAddedProduct(
      'Café molido',
      '2 paquetes',
      '1 paquete',
      'Nevera',
    )

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '6 unidades',
      'Nevera',
    )

    expect(
      screen.queryByRole('article', {
        name: 'Pan integral',
      }),
    ).not.toBeInTheDocument()

    const newMilkHistory =
      await readNavigationHistory(
        user,
        'Leche entera',
      )

    expectNavigationHistoryCount(
      newMilkHistory,
      2,
    )

    expect(
      newMilkHistory.movements,
    ).toEqual(
      expect.arrayContaining(
        initialMilkHistory.movements,
      ),
    )

    expectNavigationHistoryMovement(
      newMilkHistory,
      {
        reason: 'Movimiento manual',
        quantity: '+1 L',
        stockAfter: '2 L',
      },
    )

    const newCoffeeHistory =
      await readNavigationHistory(
        user,
        'Café molido',
      )

    expectNavigationHistoryCount(
      newCoffeeHistory,
      1,
    )

    expectNavigationHistoryMovement(
      newCoffeeHistory,
      {
        reason: 'Stock inicial',
        quantity: '+2 paq.',
        stockAfter: '2 paq.',
      },
    )

    await navigateThroughHomeModules(user)

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    expectNavigationAddedProduct(
      'Leche entera',
      '2 litros',
      '4 litros',
      'Otros',
    )

    expectNavigationAddedProduct(
      'Café molido',
      '2 paquetes',
      '1 paquete',
      'Nevera',
    )

    expectNavigationAddedProduct(
      'Huevos',
      '2 unidades',
      '6 unidades',
      'Nevera',
    )

    expect(
      screen.queryByRole('article', {
        name: 'Pan integral',
      }),
    ).not.toBeInTheDocument()

    const finalMilkHistory =
      await readNavigationHistory(
        user,
        'Leche entera',
      )

    const finalCoffeeHistory =
      await readNavigationHistory(
        user,
        'Café molido',
      )

    expect(finalMilkHistory).toEqual(
      newMilkHistory,
    )

    expect(finalCoffeeHistory).toEqual(
      newCoffeeHistory,
    )

    await openNavigationResetDialog(user)

    await confirmNavigationReset(user)

    expectNavigationInitialInventory()

    const restoredMilkHistory =
      await readNavigationHistory(
        user,
        'Leche entera',
      )

    expect(restoredMilkHistory).toEqual(
      initialMilkHistory,
    )
  }, 30000)
})

/* =========================================
   BLOCK 6.4.5.A
   LOCAL SEARCH AND FILTER LIFECYCLE
   ========================================= */

/* =========================================
   LOCAL FILTER HELPERS
   ========================================= */

function getNavigationInventorySearch() {
  return screen.getByRole('searchbox', {
    name: 'Buscar productos de la despensa',
  })
}

function getNavigationCategoryFilter() {
  return screen.getByRole('combobox', {
    name: 'Categoría',
  })
}

function getNavigationLocationFilterGroup() {
  return screen.getByRole('group', {
    name: 'Filtrar por ubicación',
  })
}

function getNavigationStockFilterGroup() {
  return screen.getByRole('group', {
    name: 'Filtrar por estado de existencias',
  })
}

function getNavigationLocationFilterButton(
  name: RegExp,
) {
  return within(
    getNavigationLocationFilterGroup(),
  ).getByRole('button', {
    name,
  })
}

function getNavigationStockFilterButton(
  name: RegExp,
) {
  return within(
    getNavigationStockFilterGroup(),
  ).getByRole('button', {
    name,
  })
}

async function selectNavigationFilterCategory(
  user: RouterTestUser,
  categoryName: string,
) {
  const select =
    getNavigationCategoryFilter()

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

  expect(option).toHaveProperty(
    'selected',
    true,
  )
}

/* =========================================
   VISIBLE PRODUCT ASSERTIONS
   ========================================= */

const NAVIGATION_INITIAL_VISIBLE_PRODUCTS = [
  'Leche entera',
  'Leche semidesnatada',
  'Huevos',
  'Arroz',
  'Manzanas',
  'Tomates',
  'Yogur natural',
] as const

function expectNavigationVisibleProducts(
  expectedNames: readonly string[],
) {
  const list = screen.queryByRole('list', {
    name: 'Productos de la despensa',
  })

  const rows = list
    ? within(list).getAllByRole('listitem')
    : []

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

/* =========================================
   DEFAULT FILTER ASSERTIONS
   ========================================= */

function expectNavigationDefaultFilters() {
  expectInventoryPage()

  expect(
    getNavigationInventorySearch(),
  ).toHaveValue('')

  expect(
    getNavigationCategoryFilter(),
  ).toHaveValue('all')

  expect(
    getNavigationLocationFilterButton(
      /^Todos/,
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    getNavigationStockFilterButton(
      /^Todos/,
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  const selectedLocationButtons = within(
    getNavigationLocationFilterGroup(),
  )
    .getAllByRole('button')
    .filter(
      (button) =>
        button.getAttribute(
          'aria-pressed',
        ) === 'true',
    )

  expect(
    selectedLocationButtons,
  ).toHaveLength(1)

  const selectedStockButtons = within(
    getNavigationStockFilterGroup(),
  )
    .getAllByRole('button')
    .filter(
      (button) =>
        button.getAttribute(
          'aria-pressed',
        ) === 'true',
    )

  expect(
    selectedStockButtons,
  ).toHaveLength(1)

  expect(
    screen.queryByRole('button', {
      name: /^Limpiar todos los filtros/,
    }),
  ).not.toBeInTheDocument()

  expect(
    screen.queryByRole('button', {
      name: 'Borrar búsqueda',
    }),
  ).not.toBeInTheDocument()

  expect(
    screen.queryByRole('button', {
      name: 'Quitar filtro de categoría',
    }),
  ).not.toBeInTheDocument()
}

/* =========================================
   COMBINED FILTER HELPER
   ========================================= */

async function applyNavigationCombinedFilters(
  user: RouterTestUser,
) {
  await user.type(
    getNavigationInventorySearch(),
    'Leche',
  )

  await user.click(
    getNavigationLocationFilterButton(
      /^Nevera/,
    ),
  )

  await user.click(
    getNavigationStockFilterButton(
      /^Stock bajo/,
    ),
  )

  await selectNavigationFilterCategory(
    user,
    'Lácteos',
  )

  expect(
    getNavigationInventorySearch(),
  ).toHaveValue('Leche')

  expect(
    getNavigationLocationFilterButton(
      /^Nevera/,
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    getNavigationStockFilterButton(
      /^Stock bajo/,
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    getNavigationCategoryFilter(),
  ).not.toHaveValue('all')

  expect(
    screen.getByRole('button', {
      name: 'Limpiar todos los filtros (4 activos)',
    }),
  ).toBeInTheDocument()
}

/* =========================================
   LOCAL FILTER LIFECYCLE TESTS
   6 TESTS
   ========================================= */

describe('AppRouter inventory local filter lifecycle', () => {
  /* =======================================
     NAV-LC01
     SEARCH RESET
     ======================================= */

  it('should reset inventory search after navigating to the dashboard and returning', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationDefaultFilters()

    await user.type(
      getNavigationInventorySearch(),
      'Leche',
    )

    expect(
      getNavigationInventorySearch(),
    ).toHaveValue('Leche')

    expectNavigationVisibleProducts([
      'Leche entera',
      'Leche semidesnatada',
    ])

    expect(
      screen.getByRole('button', {
        name: 'Borrar búsqueda',
      }),
    ).toBeInTheDocument()

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    expect(
      screen.queryByRole('searchbox', {
        name: 'Buscar productos de la despensa',
      }),
    ).not.toBeInTheDocument()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationDefaultFilters()

    expectNavigationVisibleProducts(
      NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
    )
  })

  /* =======================================
     NAV-LC02
     LOCATION FILTER RESET
     ======================================= */

  it('should reset the location filter after navigating to shopping and returning', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await user.click(
      getNavigationLocationFilterButton(
        /^Despensa/,
      ),
    )

    expect(
      getNavigationLocationFilterButton(
        /^Despensa/,
      ),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    expectNavigationVisibleProducts([
      'Arroz',
      'Manzanas',
    ])

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectNavigationDefaultFilters()

    expect(
      getNavigationLocationFilterButton(
        /^Despensa/,
      ),
    ).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    expectNavigationVisibleProducts(
      NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
    )
  })

  /* =======================================
     NAV-LC03
     STOCK FILTER RESET
     ======================================= */

  it('should reset the stock filter after navigating away from inventory', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await user.click(
      getNavigationStockFilterButton(
        /^Agotados/,
      ),
    )

    expect(
      getNavigationStockFilterButton(
        /^Agotados/,
      ),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    expectNavigationVisibleProducts([
      'Arroz',
      'Yogur natural',
    ])

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectNavigationDefaultFilters()

    expect(
      getNavigationStockFilterButton(
        /^Agotados/,
      ),
    ).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    expectNavigationVisibleProducts(
      NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
    )
  })

  /* =======================================
     NAV-LC04
     CATEGORY FILTER RESET
     ======================================= */

  it('should reset the category filter after navigating to another home module', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await selectNavigationFilterCategory(
      user,
      'Lácteos',
    )

    expect(
      getNavigationCategoryFilter(),
    ).not.toHaveValue('all')

    expect(
      screen.getByRole('button', {
        name: 'Quitar filtro de categoría',
      }),
    ).toBeInTheDocument()

    expectNavigationVisibleProducts([
      'Leche entera',
      'Leche semidesnatada',
      'Yogur natural',
    ])

    await navigateFromHomeSidebar(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationDefaultFilters()

    expectNavigationVisibleProducts(
      NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
    )
  })

  /* =======================================
     NAV-LC05
     COMBINED FILTER RESET
     ======================================= */

  it('should reset all combined filters across module navigation and browser history', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await applyNavigationCombinedFilters(
      user,
    )

    expectNavigationVisibleProducts([
      'Leche entera',
    ])

    await navigateThroughHomeModules(user)

    expectNavigationDefaultFilters()

    expectNavigationVisibleProducts(
      NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
    )

    await applyNavigationCombinedFilters(
      user,
    )

    expectNavigationVisibleProducts([
      'Leche entera',
    ])

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateBack(
      INVENTORY_PATH,
    )

    expectNavigationDefaultFilters()

    expectNavigationVisibleProducts(
      NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
    )

    await navigateForward(
      HOME_PATH,
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectNavigationDefaultFilters()

    expectNavigationVisibleProducts(
      NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
    )
  })

  /* =======================================
     NAV-LC06
     LOCAL RESET WITHOUT SHARED DATA LOSS
     ======================================= */

  it('should reset local filters without losing inventory mutations or movement history', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await createNavigationModifiedInventory(
      user,
    )

    expectNavigationModifiedInventory()

    const historiesBefore =
      await readNavigationModifiedHistories(
        user,
      )

    await user.type(
      getNavigationInventorySearch(),
      'Café',
    )

    await user.click(
      getNavigationLocationFilterButton(
        /^Despensa/,
      ),
    )

    await user.click(
      getNavigationStockFilterButton(
        /^Suficiente/,
      ),
    )

    await selectNavigationFilterCategory(
      user,
      'Despensa',
    )

    expect(
      screen.getByRole('button', {
        name: 'Limpiar todos los filtros (4 activos)',
      }),
    ).toBeInTheDocument()

    expectNavigationVisibleProducts([
      'Café molido',
    ])

    await navigateThroughHomeModules(user)

    expectNavigationDefaultFilters()

    expectNavigationVisibleProducts([
      ...NAVIGATION_INITIAL_VISIBLE_PRODUCTS,
      'Café molido',
      'Pan integral',
    ])

    expectNavigationModifiedInventory()

    const historiesAfter =
      await readNavigationModifiedHistories(
        user,
      )

    expect(historiesAfter).toEqual(
      historiesBefore,
    )

    await expectNavigationSavedConfiguration(
      user,
      'Leche entera',
      6,
      'Despensa',
    )

    await expectNavigationSavedConfiguration(
      user,
      'Huevos',
      8,
      'Congelador',
    )

    expectNavigationDefaultFilters()

    expectNavigationModifiedInventory()
  }, 30000)
})

/* =========================================
   BLOCK 6.4.5.B
   LOCAL PRESENTATION LIFECYCLE
   ========================================= */

/* =========================================
   PRESENTATION TEST TYPES
   ========================================= */

type NavigationInventorySortMode =
  | 'priority'
  | 'name'
  | 'name-desc'
  | 'stock'
  | 'stock-desc'
  | 'updated'

type NavigationInventoryViewMode =
  | 'grid'
  | 'list'

/* =========================================
   EXPECTED PRODUCT ORDERS
   ========================================= */

const NAVIGATION_PRIORITY_ORDER = [
  'Arroz',
  'Yogur natural',
  'Huevos',
  'Leche entera',
  'Tomates',
  'Leche semidesnatada',
  'Manzanas',
] as const

const NAVIGATION_ALPHABETICAL_ORDER = [
  'Arroz',
  'Huevos',
  'Leche entera',
  'Leche semidesnatada',
  'Manzanas',
  'Tomates',
  'Yogur natural',
] as const

const NAVIGATION_REVERSE_ALPHABETICAL_ORDER = [
  ...NAVIGATION_ALPHABETICAL_ORDER,
].reverse()

/* =========================================
   PRESENTATION CONTROL HELPERS
   ========================================= */

function getNavigationInventorySortControl() {
  return screen.getByRole('combobox', {
    name: 'Ordenar por',
  })
}

function getNavigationInventoryViewGroup() {
  return screen.getByRole('group', {
    name: 'Modo de visualización',
  })
}

function getNavigationInventoryViewButton(
  mode: NavigationInventoryViewMode,
) {
  return within(
    getNavigationInventoryViewGroup(),
  ).getByRole('button', {
    name:
      mode === 'grid'
        ? 'Vista cuadrícula'
        : 'Vista lista',
  })
}

function getNavigationPresentationProductList() {
  return screen.getByRole('list', {
    name: 'Productos de la despensa',
  })
}

/* =========================================
   PRESENTATION MUTATION HELPERS
   ========================================= */

async function selectNavigationInventorySort(
  user: RouterTestUser,
  mode: NavigationInventorySortMode,
) {
  const select =
    getNavigationInventorySortControl()

  expect(select).toBeEnabled()

  await user.selectOptions(
    select,
    mode,
  )

  expect(select).toHaveValue(mode)
}

async function selectNavigationInventoryView(
  user: RouterTestUser,
  mode: NavigationInventoryViewMode,
) {
  await user.click(
    getNavigationInventoryViewButton(
      mode,
    ),
  )

  expectNavigationInventoryView(mode)
}

/* =========================================
   PRESENTATION ASSERTION HELPERS
   ========================================= */

function expectNavigationInventoryView(
  mode: NavigationInventoryViewMode,
) {
  const oppositeMode =
    mode === 'grid'
      ? 'list'
      : 'grid'

  expect(
    getNavigationInventoryViewButton(
      mode,
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    getNavigationInventoryViewButton(
      oppositeMode,
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'false',
  )

  const productList =
    getNavigationPresentationProductList()

  expect(productList).toHaveClass(
    `inventory-list__products--${mode}`,
  )

  expect(productList).not.toHaveClass(
    `inventory-list__products--${oppositeMode}`,
  )
}

function expectNavigationInventoryProductOrder(
  expectedNames: readonly string[],
) {
  const products = within(
    getNavigationPresentationProductList(),
  ).getAllByRole('article')

  expect(products).toHaveLength(
    expectedNames.length,
  )

  expectedNames.forEach(
    (name, index) => {
      expect(
        products[index],
      ).toHaveAccessibleName(name)
    },
  )
}

function expectNavigationDefaultPresentation() {
  expectInventoryPage()

  expect(
    getNavigationInventorySortControl(),
  ).toHaveValue('priority')

  expectNavigationInventoryView(
    'grid',
  )
}

/* =========================================
   LOCAL PRESENTATION LIFECYCLE TESTS
   4 TESTS
   ========================================= */

describe('AppRouter inventory local presentation lifecycle', () => {
  /* =======================================
     NAV-LC07
     SORT MODE RESET
     ======================================= */

  it('should restore the default inventory sort order after navigating to the dashboard', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationDefaultPresentation()

    expectNavigationInventoryProductOrder(
      NAVIGATION_PRIORITY_ORDER,
    )

    await selectNavigationInventorySort(
      user,
      'name',
    )

    expectNavigationInventoryProductOrder(
      NAVIGATION_ALPHABETICAL_ORDER,
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    expect(
      screen.queryByRole('combobox', {
        name: 'Ordenar por',
      }),
    ).not.toBeInTheDocument()

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationDefaultPresentation()

    expectNavigationInventoryProductOrder(
      NAVIGATION_PRIORITY_ORDER,
    )

    expectNavigationInitialInventory()
  })

  /* =======================================
     NAV-LC08
     VIEW MODE RESET
     ======================================= */

  it('should restore the default grid view after navigating to shopping', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationDefaultPresentation()

    await selectNavigationInventoryView(
      user,
      'list',
    )

    expectNavigationInventoryView(
      'list',
    )

    expectNavigationInventoryProductOrder(
      NAVIGATION_PRIORITY_ORDER,
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectInventoryPageAbsent()

    expect(
      screen.queryByRole('group', {
        name: 'Modo de visualización',
      }),
    ).not.toBeInTheDocument()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectNavigationDefaultPresentation()

    expectNavigationInventoryProductOrder(
      NAVIGATION_PRIORITY_ORDER,
    )

    expectNavigationInitialInventory()
  })

  /* =======================================
     NAV-LC09
     COMBINED LOCAL STATE RESET
     ======================================= */

  it('should reset filters, sort mode and view mode together across navigation and browser history', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationDefaultFilters()

    expectNavigationDefaultPresentation()

    await selectNavigationInventorySort(
      user,
      'name-desc',
    )

    expectNavigationInventoryProductOrder(
      NAVIGATION_REVERSE_ALPHABETICAL_ORDER,
    )

    await selectNavigationInventoryView(
      user,
      'list',
    )

    await applyNavigationCombinedFilters(
      user,
    )

    expectNavigationVisibleProducts([
      'Leche entera',
    ])

    expect(
      getNavigationInventorySortControl(),
    ).toHaveValue('name-desc')

    expectNavigationInventoryView(
      'list',
    )

    await navigateThroughHomeModules(user)

    expectNavigationDefaultFilters()

    expectNavigationDefaultPresentation()

    expectNavigationInventoryProductOrder(
      NAVIGATION_PRIORITY_ORDER,
    )

    await selectNavigationInventorySort(
      user,
      'stock-desc',
    )

    await selectNavigationInventoryView(
      user,
      'list',
    )

    await applyNavigationCombinedFilters(
      user,
    )

    expectNavigationVisibleProducts([
      'Leche entera',
    ])

    expect(
      getNavigationInventorySortControl(),
    ).toHaveValue('stock-desc')

    expectNavigationInventoryView(
      'list',
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectInventoryPageAbsent()

    await navigateBack(
      INVENTORY_PATH,
    )

    expectNavigationDefaultFilters()

    expectNavigationDefaultPresentation()

    expectNavigationInventoryProductOrder(
      NAVIGATION_PRIORITY_ORDER,
    )

    await navigateForward(
      HOME_PATH,
    )

    expectInventoryPageAbsent()

    await navigateFromBottom(
      user,
      'inventory',
    )

    expectNavigationDefaultFilters()

    expectNavigationDefaultPresentation()

    expectNavigationInitialInventory()
  })

  /* =======================================
     NAV-LC10
     PRESENTATION RESET WITHOUT DATA LOSS
     ======================================= */

  it('should reset local presentation preferences without losing shared inventory data or history', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await createNavigationModifiedInventory(
      user,
    )

    expectNavigationModifiedInventory()

    const historiesBefore =
      await readNavigationModifiedHistories(
        user,
      )

    await selectNavigationInventorySort(
      user,
      'name',
    )

    await selectNavigationInventoryView(
      user,
      'list',
    )

    expectNavigationInventoryProductOrder([
      'Arroz',
      'Café molido',
      'Huevos',
      'Leche entera',
      'Leche semidesnatada',
      'Manzanas',
      'Pan integral',
      'Tomates',
      'Yogur natural',
    ])

    await navigateThroughHomeModules(user)

    expectNavigationDefaultPresentation()

    expectNavigationDefaultFilters()

    expectNavigationModifiedInventory()

    expectNavigationInventoryProductOrder([
      'Arroz',
      'Yogur natural',
      'Huevos',
      'Leche entera',
      'Tomates',
      'Café molido',
      'Leche semidesnatada',
      'Manzanas',
      'Pan integral',
    ])

    const historiesAfter =
      await readNavigationModifiedHistories(
        user,
      )

    expect(historiesAfter).toEqual(
      historiesBefore,
    )

    expectNavigationDefaultPresentation()
  }, 30000)
})

/* =========================================
   BLOCK 6.4.5.C
   DIALOG AND FORM LIFECYCLE
   ========================================= */

/* =========================================
   DIALOG NAVIGATION HELPERS
   ========================================= */

function renderNavigationDialogTest() {
  return renderAppRouter({
    initialEntries: [
      HOME_PATH,
      INVENTORY_PATH,
    ],
    initialIndex: 1,
  })
}

function expectNavigationDialogsClosed() {
  expect(
    screen.queryByRole('dialog'),
  ).not.toBeInTheDocument()

  expect(
    document.querySelector('dialog[open]'),
  ).toBeNull()
}

async function leaveAndReturnWithOpenDialog(
  expectedOverflow: string,
) {
  expect(
    screen.getByRole('dialog'),
  ).toBeInTheDocument()

  expect(
    document.body.style.overflow,
  ).toBe('hidden')

  await navigateBack(HOME_PATH)

  expectInventoryPageAbsent()

  expectNavigationDialogsClosed()

  expect(
    document.body.style.overflow,
  ).toBe(expectedOverflow)

  await navigateForward(
    INVENTORY_PATH,
  )

  expectInventoryPage()

  expectNavigationDialogsClosed()

  expect(
    document.body.style.overflow,
  ).toBe(expectedOverflow)
}

/* =========================================
   STOCK MOVEMENT DIALOG HELPERS
   ========================================= */

function getNavigationMovementDialog() {
  return screen.getByRole('dialog', {
    name: 'Registrar movimiento',
  })
}

async function openNavigationMovementDialog(
  user: RouterTestUser,
  productName: string,
) {
  const product =
    getNavigationInventoryProduct(
      productName,
    )

  await user.click(
    within(product).getByRole(
      'button',
      {
        name: `Opciones de ${productName}`,
      },
    ),
  )

  const operations = within(
    product,
  ).getByRole('group', {
    name: `Operaciones de ${productName}`,
  })

  await user.click(
    within(operations).getByRole(
      'button',
      {
        name: /registrar movimiento/i,
      },
    ),
  )

  const dialog =
    getNavigationMovementDialog()

  expect(dialog).toBeInTheDocument()

  return dialog
}

function getNavigationMovementQuantity() {
  return within(
    getNavigationMovementDialog(),
  ).getByRole('textbox', {
    name: /^Cantidad \(/,
  })
}

function getNavigationMovementReason() {
  return within(
    getNavigationMovementDialog(),
  ).getByRole('combobox', {
    name: 'Motivo del movimiento',
  })
}

function getNavigationMovementDirection(
  direction: 'in' | 'out',
) {
  return within(
    getNavigationMovementDialog(),
  ).getByRole('button', {
    name:
      direction === 'in'
        ? /^Entrada/
        : /^Salida/,
  })
}

function getNavigationMovementSubmit() {
  return within(
    getNavigationMovementDialog(),
  ).getByRole('button', {
    name: 'Confirmar movimiento',
  })
}

async function configureNavigationMovementDraft(
  user: RouterTestUser,
  values: {
    direction: 'in' | 'out'
    quantity: number
    reason: string
  },
) {
  const directionButton =
    getNavigationMovementDirection(
      values.direction,
    )

  await user.click(
    directionButton,
  )

  expect(
    directionButton,
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  const quantity =
    getNavigationMovementQuantity()

  await user.clear(quantity)

  await user.type(
    quantity,
    String(values.quantity),
  )

  await user.selectOptions(
    getNavigationMovementReason(),
    values.reason,
  )

  expect(quantity).toHaveValue(
    String(values.quantity),
  )

  expect(
    getNavigationMovementReason(),
  ).toHaveValue(values.reason)

  expect(
    getNavigationMovementSubmit(),
  ).toBeEnabled()
}

function expectNavigationDefaultMovementForm() {
  expect(
    getNavigationMovementQuantity(),
  ).toHaveValue('1')

  expect(
    getNavigationMovementReason(),
  ).toHaveValue('manual')

  expect(
    getNavigationMovementDirection(
      'in',
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  expect(
    getNavigationMovementDirection(
      'out',
    ),
  ).toHaveAttribute(
    'aria-pressed',
    'false',
  )
}

async function cancelNavigationMovementDialog(
  user: RouterTestUser,
) {
  await user.click(
    within(
      getNavigationMovementDialog(),
    ).getByRole('button', {
      name: 'Cancelar',
    }),
  )

  expectNavigationDialogsClosed()
}

/* =========================================
   DIALOG AND FORM LIFECYCLE TESTS
   6 TESTS
   ========================================= */

describe('AppRouter inventory dialog and form lifecycle', () => {
  /* =======================================
     NAV-LC11
     UNSAVED PRODUCT ADDITION
     ======================================= */

  it('should discard an unconfirmed inventory product addition when leaving inventory', async () => {
    const { user } =
      renderNavigationDialogTest()

    const initialOverflow =
      document.body.style.overflow

    expectNavigationInitialInventory()

    await openNavigationAddProduct(
      user,
    )

    await selectNavigationCatalogProduct(
      user,
      NAVIGATION_COFFEE,
    )

    await configureNavigationNewProduct(
      user,
      {
        name: NAVIGATION_COFFEE,
        stock: 5,
        minStock: 2,
        location: 'Despensa',
      },
    )

    expect(
      getNavigationAddSubmitButton(),
    ).toBeEnabled()

    await leaveAndReturnWithOpenDialog(
      initialOverflow,
    )

    expectNavigationInitialInventory()

    expect(
      getNavigationInventoryCount(),
    ).toBe(7)

    expect(
      screen.queryByRole('article', {
        name: NAVIGATION_COFFEE,
      }),
    ).not.toBeInTheDocument()

    await openNavigationAddProduct(
      user,
    )

    expect(
      getNavigationCatalogSearch(),
    ).toHaveValue('')

    expect(
      getNavigationAddSubmitButton(),
    ).toBeDisabled()

    await cancelNavigationAddProduct(
      user,
    )

    expectNavigationDialogsClosed()
  })

  /* =======================================
     NAV-LC12
     UNSAVED PRODUCT CONFIGURATION
     ======================================= */

  it('should discard unsaved inventory configuration changes when leaving inventory', async () => {
    const { user } =
      renderNavigationDialogTest()

    const initialOverflow =
      document.body.style.overflow

    const historyBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    await openNavigationConfiguration(
      user,
      NAVIGATION_MILK,
    )

    const minimum =
      getNavigationConfigurationMinimum()

    await user.clear(minimum)

    await user.type(
      minimum,
      '9',
    )

    await user.click(
      getNavigationConfigurationLocation(
        'Congelador',
      ),
    )

    expect(minimum).toHaveValue('9')

    expect(
      getNavigationConfigurationLocation(
        'Congelador',
      ),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    expect(
      getNavigationConfigurationSave(),
    ).toBeEnabled()

    await leaveAndReturnWithOpenDialog(
      initialOverflow,
    )

    expectNavigationMilkStock(
      1,
      3,
    )

    await expectNavigationSavedConfiguration(
      user,
      NAVIGATION_MILK,
      3,
      'Nevera',
    )

    const historyAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(historyAfter).toEqual(
      historyBefore,
    )
  })

  /* =======================================
     NAV-LC13
     UNSAVED STOCK MOVEMENT
     ======================================= */

  it('should discard an unconfirmed stock movement without changing stock or history', async () => {
    const { user } =
      renderNavigationDialogTest()

    const initialOverflow =
      document.body.style.overflow

    const historyBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    await openNavigationMovementDialog(
      user,
      NAVIGATION_MILK,
    )

    await configureNavigationMovementDraft(
      user,
      {
        direction: 'in',
        quantity: 5,
        reason: 'purchase',
      },
    )

    const preview = within(
      getNavigationMovementDialog(),
    ).getByRole('region', {
      name: 'Previsión de existencias',
    })

    expect(
      getNavigationHistoryDefinition(
        preview,
        'Resultado',
      ),
    ).toHaveTextContent(/^6 L$/)

    await leaveAndReturnWithOpenDialog(
      initialOverflow,
    )

    expectNavigationMilkStock(
      1,
      3,
    )

    const historyAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(historyAfter).toEqual(
      historyBefore,
    )

    await openNavigationMovementDialog(
      user,
      NAVIGATION_MILK,
    )

    expectNavigationDefaultMovementForm()

    await cancelNavigationMovementDialog(
      user,
    )
  })

  /* =======================================
     NAV-LC14
     HISTORY DIALOG LIFECYCLE
     ======================================= */

  it('should close the stock history dialog when leaving inventory without modifying movements', async () => {
    const { user } =
      renderNavigationDialogTest()

    const initialOverflow =
      document.body.style.overflow

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    expectNavigationMilkStock(3)

    await openNavigationHistory(
      user,
      NAVIGATION_MILK,
    )

    const historyBefore =
      getNavigationHistorySnapshot(
        NAVIGATION_MILK,
      )

    expectNavigationHistoryCount(
      historyBefore,
      3,
    )

    await leaveAndReturnWithOpenDialog(
      initialOverflow,
    )

    expectNavigationMilkStock(3)

    const historyAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(historyAfter).toEqual(
      historyBefore,
    )

    expectNavigationDialogsClosed()

    expect(
      document.body.style.overflow,
    ).toBe(initialOverflow)
  })

  /* =======================================
     NAV-LC15
     UNCONFIRMED DEMO RESET
     ======================================= */

  it('should discard an unconfirmed demo reset while preserving the complete modified inventory', async () => {
    const { user } =
      renderNavigationDialogTest()

    const initialOverflow =
      document.body.style.overflow

    await createNavigationModifiedInventory(
      user,
    )

    const historiesBefore =
      await readNavigationModifiedHistories(
        user,
      )

    await openNavigationResetDialog(
      user,
    )

    expect(
      getNavigationResetDialog(),
    ).toBeInTheDocument()

    await leaveAndReturnWithOpenDialog(
      initialOverflow,
    )

    expectNavigationModifiedInventory()

    const historiesAfter =
      await readNavigationModifiedHistories(
        user,
      )

    expect(historiesAfter).toEqual(
      historiesBefore,
    )

    expectNavigationDialogsClosed()

    expect(
      document.body.style.overflow,
    ).toBe(initialOverflow)
  }, 30000)

  /* =======================================
     NAV-LC16
     CLEAN FORM REOPENING
     ======================================= */

  it('should reopen clean and functional movement forms after discarding a previous draft', async () => {
    const { user } =
      renderNavigationDialogTest()

    const initialOverflow =
      document.body.style.overflow

    await openNavigationMovementDialog(
      user,
      NAVIGATION_EGGS,
    )

    await configureNavigationMovementDraft(
      user,
      {
        direction: 'out',
        quantity: 2,
        reason: 'consumption',
      },
    )

    await leaveAndReturnWithOpenDialog(
      initialOverflow,
    )

    expectNavigationEggStock(2)

    expectNavigationMilkStock(1)

    const milkHistoryBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    const eggsHistoryBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    await openNavigationMovementDialog(
      user,
      NAVIGATION_MILK,
    )

    expectNavigationDefaultMovementForm()

    await configureNavigationMovementDraft(
      user,
      {
        direction: 'in',
        quantity: 2,
        reason: 'purchase',
      },
    )

    await user.click(
      getNavigationMovementSubmit(),
    )

    expectNavigationDialogsClosed()

    expectNavigationMilkStock(3)

    expectNavigationEggStock(2)

    const milkHistoryAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    const eggsHistoryAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    expectNavigationHistoryCount(
      milkHistoryAfter,
      milkHistoryBefore.movements.length + 1,
    )

    expectNavigationHistoryMovement(
      milkHistoryAfter,
      {
        reason: 'Compra',
        quantity: '+2 L',
        stockAfter: '3 L',
      },
    )

    expect(eggsHistoryAfter).toEqual(
      eggsHistoryBefore,
    )

    await openNavigationMovementDialog(
      user,
      NAVIGATION_EGGS,
    )

    expectNavigationDefaultMovementForm()

    await cancelNavigationMovementDialog(
      user,
    )

    expect(
      document.body.style.overflow,
    ).toBe(initialOverflow)
  }, 30000)
})

/* =========================================
   BLOCK 6.4.5.D
   THEME PREFERENCE LIFECYCLE
   ========================================= */

/* =========================================
   THEME TEST TYPES
   ========================================= */

type NavigationVisualTheme =
  | 'dark'
  | 'light'

/* =========================================
   THEME ASSERTION HELPERS
   ========================================= */

function expectNavigationVisualTheme(
  theme: NavigationVisualTheme,
) {
  expect(
    document.documentElement,
  ).toHaveAttribute(
    'data-theme',
    theme,
  )

  expect(
    localStorage.getItem(
      THEME_STORAGE_KEY,
    ),
  ).toBe(theme)

  expect(
    screen.getByRole('button', {
      name:
        theme === 'dark'
          ? 'Activar tema claro'
          : 'Activar tema oscuro',
    }),
  ).toBeInTheDocument()
}

/* =========================================
   THEME MUTATION HELPERS
   ========================================= */

async function changeNavigationVisualTheme(
  user: RouterTestUser,
  theme: NavigationVisualTheme,
) {
  const currentTheme =
    document.documentElement.dataset.theme

  if (currentTheme !== theme) {
    await user.click(
      screen.getByRole('button', {
        name:
          theme === 'light'
            ? 'Activar tema claro'
            : 'Activar tema oscuro',
      }),
    )
  }

  await waitFor(() => {
    expectNavigationVisualTheme(
      theme,
    )
  })
}

/* =========================================
   THEME PREFERENCE LIFECYCLE TESTS
   4 TESTS
   ========================================= */

describe('AppRouter visual theme lifecycle', () => {
  /* =======================================
     NAV-LC17
     LIGHT THEME PERSISTENCE
     ======================================= */

  it('should preserve the light theme across home module navigation', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationVisualTheme(
      'dark',
    )

    await changeNavigationVisualTheme(
      user,
      'light',
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectNavigationVisualTheme(
      'light',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectNavigationVisualTheme(
      'light',
    )

    await navigateFromHomeSidebar(
      user,
      'inventory',
    )

    expectNavigationVisualTheme(
      'light',
    )

    expectNavigationInitialInventory()

    expectNavigationDefaultFilters()

    expectNavigationDefaultPresentation()
  })

  /* =======================================
     NAV-LC18
     DARK THEME AND ROUTER HISTORY
     ======================================= */

  it('should preserve the dark theme across navigation and browser history', async () => {
    localStorage.setItem(
      THEME_STORAGE_KEY,
      'light',
    )

    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationVisualTheme(
      'light',
    )

    await changeNavigationVisualTheme(
      user,
      'dark',
    )

    await navigateFromHomeSidebar(
      user,
      'dashboard',
    )

    expectNavigationVisualTheme(
      'dark',
    )

    await navigateFromBottom(
      user,
      'shopping',
    )

    expectNavigationVisualTheme(
      'dark',
    )

    await navigateBack(
      HOME_PATH,
    )

    expectNavigationVisualTheme(
      'dark',
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectNavigationVisualTheme(
      'dark',
    )

    await navigateForward(
      HOME_PATH,
    )

    expectNavigationVisualTheme(
      'dark',
    )

    await navigateForward(
      SHOPPING_PATH,
    )

    expectNavigationVisualTheme(
      'dark',
    )
  })

  /* =======================================
     NAV-LC19
     SAVED THEME RESTORATION
     ======================================= */

  it('should restore the saved theme after unmounting and remounting the application', async () => {
    const firstRender =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await changeNavigationVisualTheme(
      firstRender.user,
      'light',
    )

    firstRender.unmount()

    expect(
      localStorage.getItem(
        THEME_STORAGE_KEY,
      ),
    ).toBe('light')

    const secondRender =
      renderAppRouter({
        initialEntries: [
          SHOPPING_PATH,
        ],
      })

    expectNavigationVisualTheme(
      'light',
    )

    await changeNavigationVisualTheme(
      secondRender.user,
      'dark',
    )

    secondRender.unmount()

    expect(
      localStorage.getItem(
        THEME_STORAGE_KEY,
      ),
    ).toBe('dark')

    renderAppRouter({
      initialEntries: [
        HOME_PATH,
      ],
    })

    expectNavigationVisualTheme(
      'dark',
    )
  })

  /* =======================================
     NAV-LC20
     THEME AND HOME DATA RESET
     ======================================= */

  it('should preserve the visual theme when restoring demonstration home data', async () => {
    const { user } =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await changeNavigationVisualTheme(
      user,
      'light',
    )

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    expectNavigationMilkStock(4)

    expectNavigationVisualTheme(
      'light',
    )

    await openNavigationResetDialog(
      user,
    )

    await cancelNavigationReset(
      user,
    )

    expectNavigationMilkStock(4)

    expectNavigationVisualTheme(
      'light',
    )

    await openNavigationResetDialog(
      user,
    )

    await confirmNavigationReset(
      user,
    )

    expectNavigationInitialInventory()

    expectNavigationVisualTheme(
      'light',
    )

    await navigateThroughHomeModules(
      user,
    )

    expectNavigationVisualTheme(
      'light',
    )

    expectNavigationInitialInventory()

    await changeNavigationVisualTheme(
      user,
      'dark',
    )

    expectNavigationInitialInventory()
  }, 30000)
})

/* =========================================
   BLOCK 6.4.5.E
   HOME DATA PROVIDER LIFECYCLE
   ========================================= */

/* =========================================
   PROVIDER LIFECYCLE CONSTANTS
   ========================================= */

const NAVIGATION_OUTSIDE_HOME_PATH =
  '/provider-lifecycle-not-found'

/* =========================================
   PROVIDER LIFECYCLE HELPERS
   ========================================= */

function renderProviderLifecycleTest() {
  return renderAppRouter({
    initialEntries: [
      NAVIGATION_OUTSIDE_HOME_PATH,
      INVENTORY_PATH,
    ],
    initialIndex: 1,
  })
}

async function leaveNavigationHomeRoute() {
  await navigateBack(
    NAVIGATION_OUTSIDE_HOME_PATH,
  )

  expectInventoryPageAbsent()

  expectNotFoundPage()

  expectNavigationDialogsClosed()
}

async function returnNavigationHomeRoute() {
  await navigateForward(
    INVENTORY_PATH,
  )

  expectInventoryPage()

  expectHomeLayout()

  expectActiveDestination(
    'inventory',
  )
}

/* =========================================
   HOME DATA PROVIDER LIFECYCLE TESTS
   5 TESTS
   ========================================= */

describe('AppRouter home data provider lifecycle', () => {
  /* =======================================
     NAV-LC21
     PROVIDER RETENTION INSIDE HOME ROUTE
     ======================================= */

  it('should retain the home data provider while navigating between home modules', async () => {
    const { user } =
      renderProviderLifecycleTest()

    expectNavigationInitialInventory()

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    expectNavigationMilkStock(3)

    const historyBefore =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    await navigateThroughHomeModules(
      user,
    )

    expectNavigationMilkStock(3)

    const historyAfter =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(historyAfter).toEqual(
      historyBefore,
    )

    expectNavigationHistoryCount(
      historyAfter,
      3,
    )
  })

  /* =======================================
     NAV-LC22
     PROVIDER UNMOUNT ON ROUTE EXIT
     ======================================= */

  it('should initialize fresh home data after leaving and reentering the home route', async () => {
    const { user } =
      renderProviderLifecycleTest()

    const initialHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      3,
    )

    await editNavigationConfiguration(
      user,
      NAVIGATION_MILK,
      {
        minStock: 8,
        location: 'Despensa',
      },
    )

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_COFFEE,
        stock: 5,
        minStock: 2,
        location: 'Despensa',
      },
    )

    expectNavigationMilkStock(
      4,
      8,
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    await leaveNavigationHomeRoute()

    await returnNavigationHomeRoute()

    expectNavigationInitialInventory()

    expectNavigationDefaultFilters()

    expectNavigationDefaultPresentation()

    await expectNavigationSavedConfiguration(
      user,
      NAVIGATION_MILK,
      3,
      'Nevera',
    )

    const restoredHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    expect(restoredHistory).toEqual(
      initialHistory,
    )
  }, 30000)

  /* =======================================
     NAV-LC23
     APPLICATION REMOUNT
     ======================================= */

  it('should restore initial home data when the application is unmounted and mounted again', async () => {
    const firstRender =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    await changeNavigationVisualTheme(
      firstRender.user,
      'light',
    )

    await increaseNavigationStock(
      firstRender.user,
      NAVIGATION_MILK,
      4,
    )

    expectNavigationMilkStock(5)

    const modifiedHistory =
      await readNavigationHistory(
        firstRender.user,
        NAVIGATION_MILK,
      )

    expectNavigationHistoryCount(
      modifiedHistory,
      5,
    )

    firstRender.unmount()

    expect(
      screen.queryByRole('main'),
    ).not.toBeInTheDocument()

    expectNavigationDialogsClosed()

    const secondRender =
      renderAppRouter({
        initialEntries: [
          INVENTORY_PATH,
        ],
      })

    expectNavigationInitialInventory()

    expectNavigationVisualTheme(
      'light',
    )

    const restoredHistory =
      await readNavigationHistory(
        secondRender.user,
        NAVIGATION_MILK,
      )

    expectNavigationHistoryCount(
      restoredHistory,
      1,
    )

    expectNavigationHistoryMovement(
      restoredHistory,
      {
        reason: 'Stock inicial',
        quantity: '+1 L',
        stockAfter: '1 L',
      },
    )
  })

  /* =======================================
     NAV-LC24
     SUCCESSIVE PROVIDER ISOLATION
     ======================================= */

  it('should isolate successive home data provider instances from previous mutations', async () => {
    const { user } =
      renderProviderLifecycleTest()

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    expectNavigationMilkStock(3)

    await leaveNavigationHomeRoute()

    await returnNavigationHomeRoute()

    expectNavigationMilkStock(1)

    await decreaseNavigationStock(
      user,
      NAVIGATION_EGGS,
      1,
    )

    expectNavigationEggStock(1)

    expectNavigationMilkStock(1)

    const secondInstanceHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    expectNavigationHistoryCount(
      secondInstanceHistory,
      2,
    )

    await leaveNavigationHomeRoute()

    await returnNavigationHomeRoute()

    expectNavigationInitialInventory()

    const milkHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    const eggsHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_EGGS,
      )

    expectNavigationHistoryCount(
      milkHistory,
      1,
    )

    expectNavigationHistoryCount(
      eggsHistory,
      1,
    )
  }, 30000)

  /* =======================================
     NAV-LC25
     NEW MUTATIONS AFTER PROVIDER REMOUNT
     ======================================= */

  it('should support new inventory mutations after remounting the home data provider', async () => {
    const { user } =
      renderProviderLifecycleTest()

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      2,
    )

    await leaveNavigationHomeRoute()

    await returnNavigationHomeRoute()

    expectNavigationInitialInventory()

    await increaseNavigationStock(
      user,
      NAVIGATION_MILK,
      1,
    )

    await addNavigationInventoryProduct(
      user,
      {
        name: NAVIGATION_COFFEE,
        stock: 3,
        minStock: 1,
        location: 'Despensa',
      },
    )

    expectNavigationMilkStock(2)

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '3 paquetes',
      '1 paquete',
      'Despensa',
    )

    await navigateThroughHomeModules(
      user,
    )

    expectNavigationMilkStock(2)

    expectNavigationAddedProduct(
      NAVIGATION_COFFEE,
      '3 paquetes',
      '1 paquete',
      'Despensa',
    )

    expect(
      getNavigationInventoryCount(),
    ).toBe(8)

    const milkHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_MILK,
      )

    const coffeeHistory =
      await readNavigationHistory(
        user,
        NAVIGATION_COFFEE,
      )

    expectNavigationHistoryCount(
      milkHistory,
      2,
    )

    expectNavigationHistoryCount(
      coffeeHistory,
      1,
    )

    expectNavigationHistoryMovement(
      milkHistory,
      {
        reason: 'Movimiento manual',
        quantity: '+1 L',
        stockAfter: '2 L',
      },
    )

    expectNavigationHistoryMovement(
      coffeeHistory,
      {
        reason: 'Stock inicial',
        quantity: '+3 paq.',
        stockAfter: '3 paq.',
      },
    )
  }, 30000)
})