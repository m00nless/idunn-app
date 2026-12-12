
import {
  useId,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
} from 'react'

import type {
  ComponentPropsWithRef,
} from 'react'

import {
  Check,
  Minus,
} from 'lucide-react'

import './Checkbox.css'

export type CheckboxSize =
  | 'sm'
  | 'md'
  | 'lg'

export interface CheckboxProps
  extends Omit<
    ComponentPropsWithRef<'input'>,
    'type' | 'size'
  > {
  label?: string
  description?: string
  error?: string
  size?: CheckboxSize
  indeterminate?: boolean
  strikeThrough?: boolean
}

export function Checkbox({
  id,
  label,
  description,
  error,
  ref,
  size = 'md',
  disabled = false,
  required = false,
  indeterminate = false,
  strikeThrough = false,
  className = '',
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: CheckboxProps) {
  const generatedId = useId()

  const inputRef =
    useRef<HTMLInputElement>(null)

  const inputId = id ?? generatedId

  const descriptionId =
    `${inputId}-description`

  const errorId =
    `${inputId}-error`

  const hasError = Boolean(error)

  useImperativeHandle(
    ref,
    () => inputRef.current!,
    [],
  )

  useLayoutEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate =
        indeterminate
    }
  })

  const describedBy = [
    ariaDescribedBy,
    description ? descriptionId : undefined,
    hasError ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(' ') || undefined

  const classes = [
    'idunn-checkbox',
    `idunn-checkbox--${size}`,
    disabled && 'idunn-checkbox--disabled',
    hasError && 'idunn-checkbox--error',
    strikeThrough && 'idunn-checkbox--strike',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>

      {/* CHECKBOX CONTROL */}

      <label
        htmlFor={inputId}
        className="idunn-checkbox__control"
      >
        {/* NATIVE INPUT */}

        <input
          {...props}
          ref={inputRef}
          id={inputId}
          type="checkbox"
          className="idunn-checkbox__input"
          disabled={disabled}
          required={required}
          aria-invalid={
            hasError ? true : ariaInvalid
          }
          aria-describedby={describedBy}
        />

        {/* VISUAL INDICATOR */}

        <span
          className="idunn-checkbox__indicator"
          aria-hidden="true"
        >
          <Check
            className="idunn-checkbox__check"
            strokeWidth={2.5}
          />

          <Minus
            className="idunn-checkbox__minus"
            strokeWidth={2.5}
          />
        </span>

        {/* LABEL AND DESCRIPTION */}

        {(label || description) && (
          <span className="idunn-checkbox__content">

            {label && (
              <span className="idunn-checkbox__label">
                {label}

                {required && (
                  <span
                    className="idunn-checkbox__required"
                    aria-hidden="true"
                  >
                    {' '}*
                  </span>
                )}
              </span>
            )}

            {description && (
              <span
                id={descriptionId}
                className="idunn-checkbox__description"
              >
                {description}
              </span>
            )}

          </span>
        )}

      </label>

      {/* ERROR MESSAGE */}

      {hasError && (
        <p
          id={errorId}
          className="idunn-checkbox__error"
          role="alert"
        >
          {error}
        </p>
      )}

    </div>
  )
}
