
import {
  useEffect,
  useId,
  useRef,
} from 'react'

import type { ReactNode } from 'react'

import { X } from 'lucide-react'

import './Dialog.css'

/* ========================================
   DIALOG TYPES
   ======================================== */

export type DialogSize =
  | 'sm'
  | 'md'
  | 'lg'

export interface DialogProps {
  open: boolean

  title: string
  description?: string

  icon?: ReactNode

  children: ReactNode

  onClose: () => void

  size?: DialogSize

  closeDisabled?: boolean

  className?: string
}

/* ========================================
   DIALOG
   FOREST PREMIUM
   ======================================== */

export function Dialog({
  open,

  title,
  description,
  icon,

  children,

  onClose,

  size = 'md',

  closeDisabled = false,

  className = '',
}: DialogProps) {
  const generatedId = useId()

  const titleId = `${generatedId}-title`
  const descriptionId =
    `${generatedId}-description`

  const dialogRef =
    useRef<HTMLDialogElement>(null)

  /* ========================================
     NATIVE MODAL LIFECYCLE
     ======================================== */

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (open && !dialog.open) {
      dialog.showModal()
    }

    if (!open && dialog.open) {
      dialog.close()
    }

    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [open])

  /* ========================================
     DOCUMENT SCROLL LOCK
     ======================================== */

  useEffect(() => {
    if (!open) {
      return
    }

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow =
      'hidden'

    return () => {
      document.body.style.overflow =
        previousOverflow
    }
  }, [open])

  /* ========================================
     CLOSE REQUEST
     ======================================== */

  function requestClose() {
    if (!closeDisabled) {
      onClose()
    }
  }

  const classes = [
    'idunn-dialog',
    `idunn-dialog--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     RENDER COMPONENT
     ======================================== */

  return (
    <dialog
      ref={dialogRef}
      className={classes}
      aria-labelledby={titleId}
      aria-describedby={
        description
          ? descriptionId
          : undefined
      }
      onCancel={(event) => {
        event.preventDefault()

        requestClose()
      }}
    >

      <div className="idunn-dialog__container">

        {/* HEADER */}

        <header className="idunn-dialog__header">

          {icon && (
            <div
              className="idunn-dialog__icon"
              aria-hidden="true"
            >
              {icon}
            </div>
          )}

          <div className="idunn-dialog__heading">

            <h2 id={titleId}>
              {title}
            </h2>

            {description && (
              <p id={descriptionId}>
                {description}
              </p>
            )}

          </div>

          <button
            type="button"
            className="idunn-dialog__close"
            aria-label="Cerrar ventana"
            disabled={closeDisabled}
            onClick={requestClose}
          >
            <X
              size={22}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>

        </header>

        {/* CONTENT */}

        <div className="idunn-dialog__body">
          {children}
        </div>

      </div>

    </dialog>
  )
}
