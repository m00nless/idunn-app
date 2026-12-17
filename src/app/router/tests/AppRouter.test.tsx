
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
  render,
  screen,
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
