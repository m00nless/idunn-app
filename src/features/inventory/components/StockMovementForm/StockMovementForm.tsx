
import {
  useId,
  useState,
} from 'react'

import type { FormEvent } from 'react'

import {
  ArrowDownLeft,
  ArrowDownUp,
  ArrowUpRight,
  Check,
  CircleAlert,
  CircleCheck,
  Package,
  PackageX,
  TriangleAlert,
} from 'lucide-react'

import { Input } from '../../../../shared/components/Input'
import { Button } from '../../../../shared/components/Button'
import { Badge } from '../../../../shared/components/Badge'

import {
  formatProductQuantity,
  getProductUnitLabel,
} from '../../../../shared/constants/product.constants'

import type {
  InventoryItemData,
  StockAdjustment,
  StockMovementReason,
} from '../../types/inventory.types'

import {
  MAX_INVENTORY_STOCK,
  STOCK_MOVEMENT_REASONS,
} from '../../constants/inventory.constants'

import {
  calculateStockAdjustment,
  getStorageLocationLabel,
  isValidStockDelta,
} from '../../utils/inventory.utils'

import './StockMovementForm.css'

/* ========================================
   MOVEMENT TYPES
   ======================================== */

export type StockMovementDirection =
  | 'in'
  | 'out'

type MovementReason = Exclude<
  StockMovementReason,
  'initial'
>

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface StockMovementFormProps {
  item: InventoryItemData

  onSubmit: (
    adjustment: StockAdjustment,
  ) => void

  onCancel: () => void

  disabled?: boolean

  className?: string
}

/* ========================================
   AVAILABLE REASONS
   ======================================== */

const movementReasons: Record<
  StockMovementDirection,
  readonly MovementReason[]
> = {
  in: [
    'manual',
    'purchase',
    'adjustment',
  ],

  out: [
    'manual',
    'consumption',
    'adjustment',
  ],
}

/* ========================================
   QUICK QUANTITIES
   ======================================== */

const quickQuantities = [
  1,
  2,
  5,
  10,
] as const

/* ========================================
   STOCK MOVEMENT FORM
   FOREST PREMIUM
   ======================================== */

export function StockMovementForm({
  item,

  onSubmit,
  onCancel,

  disabled = false,

  className = '',
}: StockMovementFormProps) {
  const generatedId = useId()

  const quantityId =
    `${generatedId}-quantity`

  const reasonId =
    `${generatedId}-reason`

  /* ========================================
     FORM STATE
     ======================================== */

  const [direction, setDirection] =
    useState<StockMovementDirection>(
      'in',
    )

  const [quantity, setQuantity] =
    useState('1')

  const [reason, setReason] =
    useState<MovementReason>(
      'manual',
    )

  const [submitAttempted, setSubmitAttempted] =
    useState(false)

  /* ========================================
     PRODUCT DATA
     ======================================== */

  const {
    product,
    stock,
    minStock,
  } = item

  const isArchived =
    product.archivedAt !== null

  const controlsDisabled =
    disabled || isArchived

  const unitLabel =
    getProductUnitLabel(
      product.unit,
      2,
    )

  const locationLabel =
    getStorageLocationLabel(
      item.location,
    )

  /* ========================================
     MAXIMUM MOVEMENT
     ======================================== */

  const maxQuantity =
    direction === 'in'
      ? MAX_INVENTORY_STOCK - stock
      : stock

  /* ========================================
     QUANTITY VALIDATION
     ======================================== */

  const trimmedQuantity =
    quantity.trim()

  const parsedQuantity =
    Number(trimmedQuantity)

  const hasIntegerQuantity =
    /^\d+$/.test(trimmedQuantity) &&
    Number.isSafeInteger(
      parsedQuantity,
    ) &&
    parsedQuantity > 0

  const delta =
    direction === 'in'
      ? parsedQuantity
      : -parsedQuantity

  const adjustment: StockAdjustment = {
    homeProductId: item.id,

    delta,

    reason,
  }

  const validReason =
    movementReasons[direction]
      .includes(reason)

  /* ========================================
     STOCK VALIDATION
     ======================================== */

  const result =
    hasIntegerQuantity &&
    isValidStockDelta(delta)
      ? calculateStockAdjustment(
          item,
          adjustment,
        )
      : null

  let validationMessage = ''

  if (isArchived) {
    validationMessage =
      'No se puede modificar un producto archivado.'
  } else if (!hasIntegerQuantity) {
    validationMessage =
      'Introduce una cantidad entera mayor que cero.'
  } else if (
    !isValidStockDelta(delta)
  ) {
    validationMessage =
      'La cantidad supera el máximo permitido.'
  } else if (
    result?.status === 'error'
  ) {
    validationMessage =
      result.message
  } else if (!validReason) {
    validationMessage =
      'Selecciona un motivo válido.'
  }

  const stockAfter =
    result?.status === 'valid'
      ? result.stockAfter
      : null

  const isValid =
    !controlsDisabled &&
    !validationMessage &&
    stockAfter !== null

  const showError =
    Boolean(validationMessage) &&
    (
      trimmedQuantity !== '' ||
      submitAttempted ||
      isArchived
    )

  /* ========================================
     RESULTING STOCK STATUS
     ======================================== */

  const isResultEmpty =
    stockAfter === 0

  const isResultLow =
    stockAfter !== null &&
    stockAfter < minStock

  const resultVariant =
    isResultEmpty
      ? 'danger'
      : isResultLow
        ? 'warning'
        : 'success'

  /* ========================================
     CHANGE DIRECTION
     ======================================== */

  function handleDirectionChange(
    nextDirection: StockMovementDirection,
  ) {
    if (controlsDisabled) {
      return
    }

    setDirection(nextDirection)

    if (
      !movementReasons[nextDirection]
        .includes(reason)
    ) {
      setReason('manual')
    }
  }

  /* ========================================
     CHANGE REASON
     ======================================== */

  function handleReasonChange(
    value: string,
  ) {
    const nextReason =
      movementReasons[direction].find(
        (entry) => entry === value,
      )

    if (nextReason) {
      setReason(nextReason)
    }
  }

  /* ========================================
     SUBMIT MOVEMENT
     ======================================== */

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    setSubmitAttempted(true)

    if (!isValid) {
      return
    }

    onSubmit(adjustment)
  }

  const classes = [
    'stock-movement-form',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     RENDER COMPONENT
     ======================================== */

  return (
    <form
      className={classes}
      onSubmit={handleSubmit}
      noValidate
    >

      {/* PRODUCT SUMMARY */}

      <div className="stock-movement-form__product">

        <div
          className="stock-movement-form__product-icon"
          aria-hidden="true"
        >
          <Package
            size={24}
            strokeWidth={1.8}
          />
        </div>

        <div className="stock-movement-form__product-info">

          <strong>
            {product.name}
          </strong>

          <span>
            {item.categoryName ??
              'Sin categoría'}

            {' · '}

            {locationLabel}
          </span>

        </div>

        <div className="stock-movement-form__available">

          <strong>
            {formatProductQuantity(
              stock,
              product.unit,
              true,
            )}
          </strong>

          <span>
            Disponible
          </span>

        </div>

      </div>

      {/* MOVEMENT DIRECTION */}

      <fieldset className="stock-movement-form__fieldset">

        <legend>
          Tipo de movimiento
        </legend>

        <div
          className="stock-movement-form__directions"
          role="group"
          aria-label="Tipo de movimiento"
        >

          {([
            {
              value: 'in',
              label: 'Entrada',
              description: 'Añadir stock',
              icon: ArrowDownLeft,
            },
            {
              value: 'out',
              label: 'Salida',
              description: 'Reducir stock',
              icon: ArrowUpRight,
            },
          ] as const).map((option) => {
            const DirectionIcon =
              option.icon

            const selected =
              direction === option.value

            return (
              <button
                key={option.value}
                type="button"
                className={[
                  'stock-movement-form__direction',

                  `stock-movement-form__direction--${option.value}`,

                  selected &&
                    'stock-movement-form__direction--selected',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={selected}
                disabled={controlsDisabled}
                onClick={() =>
                  handleDirectionChange(
                    option.value,
                  )
                }
              >

                <span className="stock-movement-form__direction-top">

                  <DirectionIcon
                    size={24}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  {selected && (
                    <CircleCheck
                      size={18}
                      aria-hidden="true"
                    />
                  )}

                </span>

                <strong>
                  {option.label}
                </strong>

                <span className="stock-movement-form__direction-description">
                  {option.description}
                </span>

              </button>
            )
          })}

        </div>

      </fieldset>

      {/* QUANTITY */}

      <div className="stock-movement-form__quantity">

        <Input
          id={quantityId}
          label={`Cantidad (${unitLabel})`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={quantity}
          onChange={(event) =>
            setQuantity(
              event.target.value,
            )
          }
          placeholder="Introduce una cantidad"
          helperText={
            `Máximo disponible: ${
              formatProductQuantity(
                maxQuantity,
                product.unit,
              )
            }`
          }
          disabled={controlsDisabled}
          required
          fullWidth
        />

        <div
          className="stock-movement-form__quick"
          role="group"
          aria-label="Cantidades rápidas"
        >

          <span>
            Cantidad rápida
          </span>

          <div className="stock-movement-form__quick-options">

            {quickQuantities.map(
              (value) => (
                <button
                  key={value}
                  type="button"
                  className={[
                    'stock-movement-form__quick-button',

                    quantity === String(value) &&
                      'stock-movement-form__quick-button--selected',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-pressed={
                    quantity ===
                    String(value)
                  }
                  disabled={
                    controlsDisabled ||
                    value > maxQuantity
                  }
                  onClick={() =>
                    setQuantity(
                      String(value),
                    )
                  }
                >
                  {value}
                </button>
              ),
            )}

            <button
              type="button"
              className="stock-movement-form__quick-button"
              disabled={
                controlsDisabled ||
                maxQuantity <= 0
              }
              onClick={() =>
                setQuantity(
                  String(maxQuantity),
                )
              }
            >
              Máx.
            </button>

          </div>

        </div>

      </div>

      {/* MOVEMENT REASON */}

      <div className="stock-movement-form__reason">

        <label htmlFor={reasonId}>
          Motivo del movimiento
        </label>

        <select
          id={reasonId}
          value={reason}
          disabled={controlsDisabled}
          onChange={(event) =>
            handleReasonChange(
              event.target.value,
            )
          }
        >

          {movementReasons[direction]
            .map((value) => (
              <option
                key={value}
                value={value}
              >
                {
                  STOCK_MOVEMENT_REASONS[
                    value
                  ]
                }
              </option>
            ))}

        </select>

      </div>

      {/* STOCK PREVIEW */}

      <section
        className="stock-movement-form__preview"
        aria-label="Previsión de existencias"
        aria-live="polite"
        aria-atomic="true"
      >

        <div className="stock-movement-form__preview-heading">

          <ArrowDownUp
            size={17}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <h3>
            Previsión de existencias
          </h3>

        </div>

        <dl className="stock-movement-form__values">

          <div className="stock-movement-form__value">

            <dt>Actual</dt>

            <dd>
              {formatProductQuantity(
                stock,
                product.unit,
                true,
              )}
            </dd>

          </div>

          <div
            className={[
              'stock-movement-form__value',

              direction === 'in'
                ? 'stock-movement-form__value--positive'
                : 'stock-movement-form__value--negative',
            ].join(' ')}
          >

            <dt>Movimiento</dt>

            <dd>
              {hasIntegerQuantity &&
              isValidStockDelta(delta)
                ? `${
                    direction === 'in'
                      ? '+'
                      : '−'
                  }${
                    formatProductQuantity(
                      parsedQuantity,
                      product.unit,
                      true,
                    )
                  }`
                : '—'}
            </dd>

          </div>

          <div
            className={[
              'stock-movement-form__value',

              `stock-movement-form__value--${resultVariant}`,
            ].join(' ')}
          >

            <dt>Resultado</dt>

            <dd>
              {stockAfter !== null
                ? formatProductQuantity(
                    stockAfter,
                    product.unit,
                    true,
                  )
                : '—'}
            </dd>

          </div>

        </dl>

        <div className="stock-movement-form__minimum">

          Stock mínimo:{' '}

          <strong>
            {formatProductQuantity(
              minStock,
              product.unit,
            )}
          </strong>

        </div>

        {stockAfter !== null && (
          <div className="stock-movement-form__result">

            <Badge
              variant={resultVariant}
              icon={
                isResultEmpty
                  ? <PackageX size={15} />
                  : isResultLow
                    ? <TriangleAlert size={15} />
                    : <CircleCheck size={15} />
              }
            >
              {isResultEmpty
                ? 'Quedará agotado'
                : isResultLow
                  ? 'Quedará bajo mínimos'
                  : 'Stock suficiente'}
            </Badge>

            <p>
              {minStock === 0
                ? 'Este producto no tiene un mínimo exigido.'
                : isResultLow
                  ? `Faltarán ${
                      formatProductQuantity(
                        minStock - stockAfter,
                        product.unit,
                      )
                    } para alcanzar el mínimo.`
                  : 'Las existencias alcanzarán el mínimo establecido.'}
            </p>

          </div>
        )}

      </section>

      {/* VALIDATION FEEDBACK */}

      {showError && (
        <div
          className="stock-movement-form__error"
          role="alert"
        >

          <CircleAlert
            size={20}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <p>
            {validationMessage}
          </p>

        </div>
      )}

      {/* FORM ACTIONS */}

      <footer className="stock-movement-form__actions">

        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={disabled}
        >
          Cancelar
        </Button>

        <Button
          type="submit"
          variant={
            direction === 'out'
              ? 'danger'
              : 'primary'
          }
          leftIcon={
            <Check size={18} />
          }
          disabled={!isValid}
        >
          Confirmar movimiento
        </Button>

      </footer>

    </form>
  )
}
