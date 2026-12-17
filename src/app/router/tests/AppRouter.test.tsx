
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

/* =========================================
   NAVIGATION HELPERS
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

    expect(
      screen.getByRole('heading', {
        name: 'Mi despensa',
      }),
    ).toBeInTheDocument()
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
   ROUTE NAVIGATION HELPERS
   ========================================= */

type RouterTestUser =
  ReturnType<typeof userEvent.setup>

async function navigateFromSidebar(
  user: RouterTestUser,
  name: string,
  expectedPath: string,
) {
  await user.click(
    getSidebarLink(name),
  )

  await waitFor(() => {
    expectCurrentPath(expectedPath)
  })
}

async function navigateFromBottomNavigation(
  user: RouterTestUser,
  name: string,
  expectedPath: string,
) {
  await user.click(
    getBottomNavigationLink(name),
  )

  await waitFor(() => {
    expectCurrentPath(expectedPath)
  })
}

async function navigateBack(
  expectedPath: string,
) {
  fireEvent.click(
    screen.getByTestId('router-back'),
  )

  await waitFor(() => {
    expectCurrentPath(expectedPath)
  })
}

async function navigateForward(
  expectedPath: string,
) {
  fireEvent.click(
    screen.getByTestId('router-forward'),
  )

  await waitFor(() => {
    expectCurrentPath(expectedPath)
  })
}

function expectInventoryPage() {
  expect(
    screen.getByRole('heading', {
      name: 'Mi despensa',
    }),
  ).toBeInTheDocument()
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


/* =========================================
   BLOCK 6.4.3.A
   ROUTES AND REDIRECTIONS
   ========================================= */

describe('AppRouter routes and redirections', () => {
  it('should redirect the root route to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: ['/'],
    })

    await waitFor(() => {
      expectCurrentPath(HOME_PATH)
    })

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

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Inicio',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Inicio',
    )
  })

  it('should resolve the shopping route directly', () => {
    renderAppRouter({
      initialEntries: [SHOPPING_PATH],
    })

    expectCurrentPath(SHOPPING_PATH)

    expectHomeLayout()

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Lista de la compra',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Compra',
    )
  })

  it('should redirect an unknown home to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: [
        '/homes/unknown',
      ],
    })

    await waitFor(() => {
      expectCurrentPath(HOME_PATH)
    })

    expectHomeLayout()
  })

  it('should redirect an unknown home inventory route to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: [
        '/homes/unknown/inventory',
      ],
    })

    await waitFor(() => {
      expectCurrentPath(HOME_PATH)
    })

    expectHomeLayout()

    expect(
      screen.queryByRole('heading', {
        name: 'Mi despensa',
      }),
    ).not.toBeInTheDocument()
  })

  it('should redirect an unknown home shopping route to the demonstration home', async () => {
    renderAppRouter({
      initialEntries: [
        '/homes/unknown/shopping',
      ],
    })

    await waitFor(() => {
      expectCurrentPath(HOME_PATH)
    })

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

    expect(
      screen.queryByRole('heading', {
        name: 'Mi despensa',
      }),
    ).not.toBeInTheDocument()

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

    expect(
      screen.queryByRole('heading', {
        name: 'Mi despensa',
      }),
    ).not.toBeInTheDocument()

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

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Inicio',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Inicio',
    )
  })

  it('should mark only the inventory links as active on the inventory route', () => {
    renderAppRouter({
      initialEntries: [
        INVENTORY_PATH,
      ],
    })

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Despensa',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Despensa',
    )
  })

  it('should mark only the shopping links as active on the shopping route', () => {
    renderAppRouter({
      initialEntries: [
        SHOPPING_PATH,
      ],
    })

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Lista de la compra',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Compra',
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

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Despensa',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Despensa',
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

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Lista de la compra',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Compra',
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

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Despensa',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Despensa',
    )

    await navigateFromBottomNavigation(
      user,
      'Compra',
      SHOPPING_PATH,
    )

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Lista de la compra',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Compra',
    )

    await navigateFromSidebar(
      user,
      'Inicio',
      HOME_PATH,
    )

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Inicio',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Inicio',
    )
  })
})


/* =========================================
   BLOCK 6.4.3.D
   NAVIGATION HISTORY
   ========================================= */

describe('AppRouter navigation history', () => {
  it('should navigate backwards to the previous route', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromSidebar(
      user,
      'Despensa',
      INVENTORY_PATH,
    )

    await navigateFromSidebar(
      user,
      'Lista de la compra',
      SHOPPING_PATH,
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Despensa',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Despensa',
    )
  })

  it('should navigate forwards after navigating backwards', async () => {
    const { user } =
      renderAppRouter()

    await navigateFromSidebar(
      user,
      'Despensa',
      INVENTORY_PATH,
    )

    await navigateFromBottomNavigation(
      user,
      'Compra',
      SHOPPING_PATH,
    )

    await navigateBack(
      INVENTORY_PATH,
    )

    expectInventoryPage()

    await navigateForward(
      SHOPPING_PATH,
    )

    expectActiveNavigationLink(
      getSidebarNavigation(),
      'Lista de la compra',
    )

    expectActiveNavigationLink(
      getBottomNavigation(),
      'Compra',
    )
  })

  it('should replace the root route instead of adding a redirect history entry', async () => {
    const previousPath =
      '/previous-page'

    renderAppRouter({
      initialEntries: [
        previousPath,
        '/',
      ],

      initialIndex: 1,
    })

    await waitFor(() => {
      expectCurrentPath(HOME_PATH)
    })

    await navigateBack(
      previousPath,
    )

    expectNotFoundPage()

    await navigateForward(
      HOME_PATH,
    )

    expectHomeLayout()
  })

  it('should replace an invalid home route instead of adding a redirect history entry', async () => {
    const previousPath =
      '/previous-page'

    renderAppRouter({
      initialEntries: [
        previousPath,
        '/homes/unknown/inventory',
      ],

      initialIndex: 1,
    })

    await waitFor(() => {
      expectCurrentPath(HOME_PATH)
    })

    await navigateBack(
      previousPath,
    )

    expectNotFoundPage()

    await navigateForward(
      HOME_PATH,
    )

    expectHomeLayout()
  })
})
