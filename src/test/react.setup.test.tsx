
// @vitest-environment jsdom

import {
  useState,
} from 'react'

import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  render,
  screen,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

/* ========================================
   IDUNN - REACT TEST ENVIRONMENT
   ======================================== */

/* ========================================
   TEST COMPONENT
   ======================================== */

function TestCounter() {
  const [count, setCount] = useState(0)

  return (
    <section aria-label="Contador de prueba">
      <h1>Idunn Testing</h1>

      <p role="status">
        Cantidad: {count}
      </p>

      <button
        type="button"
        onClick={() =>
          setCount((current) => current + 1)
        }
      >
        Incrementar
      </button>

      <button
        type="button"
        disabled={count === 0}
        onClick={() =>
          setCount((current) => current - 1)
        }
      >
        Reducir
      </button>
    </section>
  )
}

/* ========================================
   ENVIRONMENT TESTS
   ======================================== */

describe('React testing environment', () => {
  it('should provide a DOM environment', () => {
    expect(document).toBeDefined()

    expect(window).toBeDefined()

    expect(document.body).toBeInTheDocument()
  })

  it('should render React components', () => {
    render(<TestCounter />)

    expect(
      screen.getByRole('heading', {
        name: 'Idunn Testing',
      }),
    ).toBeInTheDocument()
  })

  it('should render the initial component state', () => {
    render(<TestCounter />)

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Cantidad: 0')
  })

  it('should support accessible queries', () => {
    render(<TestCounter />)

    expect(
      screen.getByRole('region', {
        name: 'Contador de prueba',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Incrementar',
      }),
    ).toBeVisible()
  })

  it('should support disabled controls', () => {
    render(<TestCounter />)

    expect(
      screen.getByRole('button', {
        name: 'Reducir',
      }),
    ).toBeDisabled()
  })

  it('should update React state after user interaction', async () => {
    const user = userEvent.setup()

    render(<TestCounter />)

    await user.click(
      screen.getByRole('button', {
        name: 'Incrementar',
      }),
    )

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Cantidad: 1')

    expect(
      screen.getByRole('button', {
        name: 'Reducir',
      }),
    ).toBeEnabled()
  })

  it('should support consecutive user interactions', async () => {
    const user = userEvent.setup()

    render(<TestCounter />)

    const incrementButton = screen.getByRole(
      'button',
      {
        name: 'Incrementar',
      },
    )

    await user.click(incrementButton)

    await user.click(incrementButton)

    await user.click(incrementButton)

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Cantidad: 3')
  })

  it('should support keyboard interaction', async () => {
    const user = userEvent.setup()

    render(<TestCounter />)

    await user.tab()

    expect(
      screen.getByRole('button', {
        name: 'Incrementar',
      }),
    ).toHaveFocus()

    await user.keyboard('{Enter}')

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Cantidad: 1')
  })

  it('should prevent interaction with disabled controls', async () => {
    const user = userEvent.setup()

    render(<TestCounter />)

    await user.click(
      screen.getByRole('button', {
        name: 'Reducir',
      }),
    )

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Cantidad: 0')
  })

  it('should support component unmounting', () => {
    const { unmount } = render(
      <TestCounter />,
    )

    unmount()

    expect(
      screen.queryByRole('heading', {
        name: 'Idunn Testing',
      }),
    ).not.toBeInTheDocument()
  })

  it('should clean the DOM between tests', () => {
    expect(
      screen.queryByRole('heading', {
        name: 'Idunn Testing',
      }),
    ).not.toBeInTheDocument()
  })

  it('should initialize independent component instances', async () => {
    const user = userEvent.setup()

    const first = render(<TestCounter />)

    await user.click(
      screen.getByRole('button', {
        name: 'Incrementar',
      }),
    )

    first.unmount()

    render(<TestCounter />)

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Cantidad: 0')
  })
})
