
import { useId } from 'react'

import type {
  ComponentPropsWithRef,
  ReactNode,
} from 'react'

import { AlertCircle } from 'lucide-react'

import './Input.css'

export type InputSize =
  | 'sm'
  | 'md'
  | 'lg'

export interface InputProps
  extends Omit<
    ComponentPropsWithRef<'input'>,
    'size'
  > {
  label?: string
  helperText?: string
  error?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
  size?: InputSize
}

export function Input({
  id,
  label,
  helperText,
  error,
  leftIcon,
  rightIcon,
  fullWidth = false,
  size = 'md',
  disabled = false,
  required = false,
  className = '',
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: InputProps) {
  const generatedId = useId()

  const inputId = id ?? generatedId

  const helperId = `${inputId}-helper`
  const errorId = `${inputId}-error`

  const hasError = Boolean(error)

  const describedBy = [
    ariaDescribedBy,
    helperText ? helperId : undefined,
    hasError ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(' ') || undefined

  const classes = [
    'idunn-input',
    `idunn-input--${size}`,
    fullWidth && 'idunn-input--full-width',
    disabled && 'idunn-input--disabled',
    hasError && 'idunn-input--error',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>

      {/* LABEL */}

      {label && (
        <label
          htmlFor={inputId}
          className="idunn-input__label"
        >
          {label}

          {required && (
            <span
              className="idunn-input__required"
              aria-hidden="true"
            >
              *
            </span>
          )}
        </label>
      )}

      {/* INPUT CONTROL */}

      <div className="idunn-input__control">

        {leftIcon && (
          <span
            className="idunn-input__icon"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}

        <input
          {...props}
          id={inputId}
          className="idunn-input__field"
          disabled={disabled}
          required={required}
          aria-invalid={
            hasError ? true : ariaInvalid
          }
          aria-describedby={describedBy}
        />

        {hasError ? (
          <span
            className="idunn-input__icon idunn-input__icon--error"
            aria-hidden="true"
          >
            <AlertCircle />
          </span>
        ) : rightIcon ? (
          <span
            className="idunn-input__icon"
            aria-hidden="true"
          >
            {rightIcon}
          </span>
        ) : null}

      </div>

      {/* HELPER TEXT */}

      {helperText && (
        <p
          id={helperId}
          className="idunn-input__helper"
        >
          {helperText}
        </p>
      )}

      {/* ERROR MESSAGE */}

      {hasError && (
        <p
          id={errorId}
          className="idunn-input__error"
          role="alert"
        >
          {error}
        </p>
      )}

    </div>
  )
}
