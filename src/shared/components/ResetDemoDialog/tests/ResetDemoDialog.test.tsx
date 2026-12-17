
// @vitest-environment jsdom

import { useState } from 'react'

import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'

import userEvent from '@testing-library/user-event'

import {
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { ResetDemoDialog } from '..'

/* =========================================
   IDUNN - RESET DEMO DIALOG TESTS
   ========================================= */

/* =========================================
   TEST HELPERS
   ========================================= */

function renderResetDialog(open = true) {
  const onConfirm = vi.fn()
  const onClose = vi.fn()

  const view = render(
    <ResetDemoDialog
      open={open}
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  )

  return {
    ...view,
    onConfirm,
    onClose,
  }
}

function getDialog() {
  return screen.getByRole('dialog', {
    name: 'Restablecer demostración',
  })
}

function getConfirmButton() {
  return within(getDialog()).getByRole(
    'button',
    {
      name: 'Restablecer',
    },
  )
}

function getCancelButton() {
  return within(getDialog()).getByRole(
    'button',
    {
      name: 'Cancelar',
    },
  )
}

/* =========================================
   CONTROLLED COMPONENT HARNESS
   ========================================= */

interface ControlledDialogProps {
  onConfirm: () => void
  onClose: () => void
}

function ControlledDialog({
  onConfirm,
  onClose,
}: ControlledDialogProps) {
  const [open, setOpen] = useState(false)

  function handleConfirm() {
    onConfirm()
    setOpen(false)
  }

  function handleClose() {
    onClose()
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
      >
        Abrir confirmación
      </button>

      <ResetDemoDialog
        open={open}
        onConfirm={handleConfirm}
        onClose={handleClose}
      />
    </>
  )
}

/* =========================================
   RENDERING
   ========================================= */

describe('ResetDemoDialog rendering', () => {
  it('should render an open dialog', () => {
    renderResetDialog()

    expect(
      getDialog(),
    ).toBeInTheDocument()

    expect(
      getDialog(),
    ).toBeVisible()
  })

  it('should not expose a closed dialog', () => {
    renderResetDialog(false)

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()
  })

  it('should render the dialog title', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        'Restablecer demostración',
        { exact: true },
      ),
    ).toBeInTheDocument()
  })

  it('should render the dialog description', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        'Esta acción afecta a todo el hogar.',
      ),
    ).toBeInTheDocument()
  })
})

/* =========================================
   INFORMATION AND WARNINGS
   ========================================= */

describe('ResetDemoDialog information', () => {
  it('should explain the loss of demonstration changes', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        /Se perderán los cambios realizados en los datos compartidos de demostración/,
      ),
    ).toBeInTheDocument()
  })

  it('should explain the inventory reset scope', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        'Existencias y productos de despensa',
      ),
    ).toBeInTheDocument()
  })

  it('should explain the stock history reset scope', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        'Historial de movimientos',
      ),
    ).toBeInTheDocument()
  })

  it('should explain the shopping list reset scope', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        'Lista de la compra compartida',
      ),
    ).toBeInTheDocument()
  })

  it('should explain the purchase applications reset scope', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        'Registro de compras incorporadas',
      ),
    ).toBeInTheDocument()
  })

  it('should warn that the operation cannot be undone', () => {
    renderResetDialog()

    expect(
      within(getDialog()).getByText(
        'Esta operación no se puede deshacer.',
      ),
    ).toBeInTheDocument()
  })
})

/* =========================================
   CONFIRMATION
   ========================================= */

describe('ResetDemoDialog confirmation', () => {
  it('should call onConfirm when confirmation is clicked', async () => {
    const user = userEvent.setup()

    const { onConfirm } =
      renderResetDialog()

    await user.click(
      getConfirmButton(),
    )

    expect(
      onConfirm,
    ).toHaveBeenCalledTimes(1)
  })

  it('should not call onClose when confirmation is clicked', async () => {
    const user = userEvent.setup()

    const {
      onConfirm,
      onClose,
    } = renderResetDialog()

    await user.click(
      getConfirmButton(),
    )

    expect(
      onConfirm,
    ).toHaveBeenCalledTimes(1)

    expect(
      onClose,
    ).not.toHaveBeenCalled()
  })

  it('should not confirm automatically when opened', () => {
    const {
      onConfirm,
      onClose,
    } = renderResetDialog()

    expect(
      onConfirm,
    ).not.toHaveBeenCalled()

    expect(
      onClose,
    ).not.toHaveBeenCalled()
  })
})

/* =========================================
   CANCELLATION
   ========================================= */

describe('ResetDemoDialog cancellation', () => {
  it('should call onClose when cancellation is clicked', async () => {
    const user = userEvent.setup()

    const { onClose } =
      renderResetDialog()

    await user.click(
      getCancelButton(),
    )

    expect(
      onClose,
    ).toHaveBeenCalledTimes(1)
  })

  it('should never confirm when cancellation is clicked', async () => {
    const user = userEvent.setup()

    const {
      onConfirm,
      onClose,
    } = renderResetDialog()

    await user.click(
      getCancelButton(),
    )

    expect(
      onClose,
    ).toHaveBeenCalledTimes(1)

    expect(
      onConfirm,
    ).not.toHaveBeenCalled()
  })

  it('should request cancellation on a native dialog cancel event', () => {
    const {
      onConfirm,
      onClose,
    } = renderResetDialog()

    fireEvent(
      getDialog(),
      new Event('cancel', {
        bubbles: true,
        cancelable: true,
      }),
    )

    expect(
      onClose,
    ).toHaveBeenCalledTimes(1)

    expect(
      onConfirm,
    ).not.toHaveBeenCalled()
  })
})

/* =========================================
   ACCESSIBILITY
   ========================================= */

describe('ResetDemoDialog accessibility', () => {
  it('should provide an accessible dialog name', () => {
    renderResetDialog()

    expect(
      getDialog(),
    ).toHaveAccessibleName(
      'Restablecer demostración',
    )
  })

  it('should provide accessible action buttons', () => {
    renderResetDialog()

    expect(
      getCancelButton(),
    ).toHaveAccessibleName('Cancelar')

    expect(
      getConfirmButton(),
    ).toHaveAccessibleName('Restablecer')

    expect(
      getCancelButton(),
    ).toBeEnabled()

    expect(
      getConfirmButton(),
    ).toBeEnabled()
  })

  it('should use non-submit action buttons', () => {
    renderResetDialog()

    expect(
      getCancelButton(),
    ).toHaveAttribute('type', 'button')

    expect(
      getConfirmButton(),
    ).toHaveAttribute('type', 'button')
  })

  it('should allow cancellation using the keyboard', async () => {
    const user = userEvent.setup()

    const {
      onConfirm,
      onClose,
    } = renderResetDialog()

    getCancelButton().focus()

    expect(
      getCancelButton(),
    ).toHaveFocus()

    await user.keyboard('{Enter}')

    expect(
      onClose,
    ).toHaveBeenCalledTimes(1)

    expect(
      onConfirm,
    ).not.toHaveBeenCalled()
  })
})

/* =========================================
   CONTROLLED LIFECYCLE
   ========================================= */

describe('ResetDemoDialog lifecycle', () => {
  it('should react to changes in the open property', () => {
    const {
      rerender,
      onConfirm,
      onClose,
    } = renderResetDialog(false)

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()

    rerender(
      <ResetDemoDialog
        open
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    expect(
      getDialog(),
    ).toBeVisible()

    rerender(
      <ResetDemoDialog
        open={false}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()

    expect(
      onConfirm,
    ).not.toHaveBeenCalled()
  })

  it('should close after cancellation when controlled by its parent', async () => {
    const user = userEvent.setup()

    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(
      <ControlledDialog
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Abrir confirmación',
      }),
    )

    expect(
      getDialog(),
    ).toBeVisible()

    await user.click(
      getCancelButton(),
    )

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()

    expect(
      onClose,
    ).toHaveBeenCalledTimes(1)

    expect(
      onConfirm,
    ).not.toHaveBeenCalled()
  })

  it('should close after confirmation when controlled by its parent', async () => {
    const user = userEvent.setup()

    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(
      <ControlledDialog
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Abrir confirmación',
      }),
    )

    await user.click(
      getConfirmButton(),
    )

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()

    expect(
      onConfirm,
    ).toHaveBeenCalledTimes(1)

    expect(
      onClose,
    ).not.toHaveBeenCalled()
  })

  it('should reopen safely after cancellation', async () => {
    const user = userEvent.setup()

    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(
      <ControlledDialog
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    const openButton = screen.getByRole(
      'button',
      {
        name: 'Abrir confirmación',
      },
    )

    await user.click(openButton)

    await user.click(
      getCancelButton(),
    )

    await user.click(openButton)

    expect(
      getDialog(),
    ).toBeVisible()

    expect(
      onConfirm,
    ).not.toHaveBeenCalled()

    expect(
      onClose,
    ).toHaveBeenCalledTimes(1)

    await user.click(
      getConfirmButton(),
    )

    expect(
      onConfirm,
    ).toHaveBeenCalledTimes(1)

    expect(
      screen.queryByRole('dialog'),
    ).not.toBeInTheDocument()
  })
})
