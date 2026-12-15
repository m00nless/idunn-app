
import {
  useId,
  useState,
} from 'react'

import type { FormEvent } from 'react'

import {
  ArrowRight,
  Check,
  CircleCheck,
  LockKeyhole,
  Package,
  PackageX,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'

import { Input } from '../../../../shared/components/Input'
import { Button } from '../../../../shared/components/Button'
import { Badge } from '../../../../shared/components/Badge'
import { ProgressBar } from '../../../../shared/components/ProgressBar'

import {
  StorageLocationPicker,
} from '../StorageLocationPicker'

import {
  formatProductQuantity,
  getProductUnitLabel,
} from '../../../../shared/constants/product.constants'

import type {
  InventoryItemData,
  InventoryItemChanges,
  StorageLocation,
} from '../../types/inventory.types'

import {
  isValidInventoryStock,
  getInventoryStockStatus,
  isInventoryLowStock,
  getStorageLocationLabel,
} from '../../utils/inventory.utils'

import './EditInventoryProduct.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface EditInventoryProductProps {
  item: InventoryItemData

  onSubmit: (
    changes: InventoryItemChanges,
  ) => void

  onCancel: () => void

  disabled?: boolean

  className?: string
}

/* ========================================
   QUICK MINIMUM VALUES
   ======================================== */

const quickMinimums = [
  0,
  1,
  3,
  5,
  10,
] as const

/* ========================================
   EDIT INVENTORY PRODUCT
   ======================================== */

export function EditInventoryProduct({
  item,

  onSubmit,
  onCancel,

  disabled = false,

  className = '',
}: EditInventoryProductProps) {
  const generatedId = useId()

  const minimumId =
    `${generatedId}-minimum`

  /* ========================================
     FORM STATE
     ======================================== */

  const [minStock, setMinStock] =
    useState(
      String(item.minStock),
    )

  const [location, setLocation] =
    useState<StorageLocation | null>(
      item.location,
    )

  /* ========================================
     PRODUCT DATA
     ======================================== */

  const { product, stock } = item

  const isArchived =
    product.archivedAt !== null

  const controlsDisabled =
    disabled || isArchived

  const unitLabel =
    getProductUnitLabel(
      product.unit,
      2,
    )

  /* ========================================
     MINIMUM VALIDATION
     ======================================== */

  const trimmedMinimum =
    minStock.trim()

  const parsedMinimum =
    Number(trimmedMinimum)

  const minimumValid =
    /^\d+$/.test(trimmedMinimum) &&
    isValidInventoryStock(parsedMinimum)

  const hasChanges =
    minimumValid &&
    (
      parsedMinimum !== item.minStock ||
      location !== item.location
    )

  const canSubmit =
    !controlsDisabled &&
    minimumValid &&
    hasChanges

  /* ========================================
     PREVIEW INVENTORY ITEM
     ======================================== */

  const previewItem: InventoryItemData = {
    ...item,

    minStock:
      minimumValid
        ? parsedMinimum
        : item.minStock,

    location,
  }

  const previewStatus =
    getInventoryStockStatus(
      previewItem,
    )

  const previewLowStock =
    isInventoryLowStock(
      previewItem,
    )

  const previewPresentation = {
    empty: {
      label: 'Agotado',
      icon: PackageX,
      variant: 'danger',
    },

    low: {
      label: 'Stock bajo',
      icon: TriangleAlert,
      variant: 'warning',
    },

    sufficient: {
      label: 'Stock suficiente',
      icon: CircleCheck,
      variant: 'success',
    },
  } as const

  const presentation =
    previewPresentation[previewStatus]

  const StatusIcon =
    presentation.icon

  const minimumDescription =
    parsedMinimum === 0
      ? 'El producto no tendrá un mínimo exigido.'
      : previewLowStock
        ? `Faltan ${
            formatProductQuantity(
              parsedMinimum - stock,
              product.unit,
            )
          } para alcanzar el nuevo mínimo.`
        : 'Las existencias alcanzan el nuevo mínimo.'

  /* ========================================
     SUBMIT CONFIGURATION
     ======================================== */

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!canSubmit) {
      return
    }

    onSubmit({
      minStock: parsedMinimum,

      location,
    })
  }

  const classes = [
    'edit-inventory-product',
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

      <section
        className="edit-inventory-product__product"
        aria-label="Producto seleccionado"
      >

        <div className="edit-inventory-product__identity">

          <div
            className="edit-inventory-product__product-icon"
            aria-hidden="true"
          >
            <Package
              size={24}
              strokeWidth={1.8}
            />
          </div>

          <div className="edit-inventory-product__product-info">

            <strong>
              {product.name}
            </strong>

            <span>
              {item.categoryName ??
                'Sin categoría'}

              {' · '}

              {unitLabel}
            </span>

          </div>

          <LockKeyhole
            className="edit-inventory-product__lock"
            size={18}
            aria-hidden="true"
          />

        </div>

        <div className="edit-inventory-product__current-stock">

          <div>
            <span>Stock actual</span>

            <small>
              No se modificará
            </small>
          </div>

          <strong>
            {formatProductQuantity(
              stock,
              product.unit,
              true,
            )}
          </strong>

        </div>

      </section>

      {/* ARCHIVED NOTICE */}

      {isArchived && (
        <div
          className="edit-inventory-product__notice"
          role="alert"
        >

          <TriangleAlert
            size={20}
            aria-hidden="true"
          />

          <p>
            Este producto está archivado y
            no se puede modificar.
          </p>

        </div>
      )}

      {/* MINIMUM STOCK */}

      <section
        className="edit-inventory-product__minimum"
        aria-label="Configurar stock mínimo"
      >

        <Input
          id={minimumId}
          label={`Stock mínimo (${unitLabel})`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={minStock}
          onChange={(event) =>
            setMinStock(
              event.target.value,
            )
          }
          helperText="Utiliza 0 si no deseas exigir un mínimo."
          error={
            !minimumValid
              ? 'Introduce un entero entre 0 y 2147483647.'
              : undefined
          }
          disabled={controlsDisabled}
          required
          fullWidth
        />

        <div
          className="edit-inventory-product__quick"
          role="group"
          aria-label="Valores rápidos de stock mínimo"
        >

          <span>
            Mínimo rápido
          </span>

          <div className="edit-inventory-product__quick-options">

            {quickMinimums.map((value) => (
              <button
                key={value}
                type="button"
                className={[
                  'edit-inventory-product__quick-button',

                  minStock === String(value) &&
                    'edit-inventory-product__quick-button--selected',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={
                  minStock === String(value)
                }
                disabled={controlsDisabled}
                onClick={() =>
                  setMinStock(
                    String(value),
                  )
                }
              >
                {value}
              </button>
            ))}

          </div>

        </div>

      </section>

      {/* STORAGE LOCATION */}

      <StorageLocationPicker
        value={location}
        onChange={setLocation}
        disabled={controlsDisabled}
      />

      {/* CONFIGURATION PREVIEW */}

      <section
        className="edit-inventory-product__preview"
        aria-label="Previsión de la configuración"
        aria-live="polite"
        aria-atomic="true"
      >

        <h3>
          Previsión de la configuración
        </h3>

        {/* MINIMUM COMPARISON */}

        <dl className="edit-inventory-product__comparison">

          <div>

            <dt>
              Mínimo anterior
            </dt>

            <dd>
              {formatProductQuantity(
                item.minStock,
                product.unit,
                true,
              )}
            </dd>

          </div>

          <ArrowRight
            className="edit-inventory-product__arrow"
            size={20}
            aria-hidden="true"
          />

          <div>

            <dt>
              Nuevo mínimo
            </dt>

            <dd>
              {minimumValid
                ? formatProductQuantity(
                    parsedMinimum,
                    product.unit,
                    true,
                  )
                : '—'}
            </dd>

          </div>

        </dl>

        {/* RESULTING STOCK STATUS */}

        {minimumValid && (
          <>

            {parsedMinimum > 0 && (
              <ProgressBar
                value={Math.min(
                  stock,
                  parsedMinimum,
                )}
                max={parsedMinimum}
                size="sm"
                variant={
                  previewLowStock
                    ? stock === 0
                      ? 'danger'
                      : 'warning'
                    : 'success'
                }
                aria-label="Cumplimiento del nuevo stock mínimo"
                valueText={
                  minimumDescription
                }
              />
            )}

            <Badge
              variant={presentation.variant}
              icon={
                <StatusIcon
                  size={15}
                  aria-hidden="true"
                />
              }
            >
              {presentation.label}
            </Badge>

            <p>
              {minimumDescription}
            </p>

          </>
        )}

        {/* LOCATION COMPARISON */}

        {location !== item.location && (
          <div className="edit-inventory-product__location-change">

            <span>
              {getStorageLocationLabel(
                item.location,
              )}
            </span>

            <ArrowRight
              size={16}
              aria-hidden="true"
            />

            <strong>
              {getStorageLocationLabel(
                location,
              )}
            </strong>

          </div>
        )}

        {/* DATA INTEGRITY */}

        <div className="edit-inventory-product__integrity">

          <ShieldCheck
            size={20}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <p>
            El stock actual y el historial de
            movimientos no se modificarán.
          </p>

        </div>

      </section>

      {/* UNSAVED CHANGES */}

      <p className="edit-inventory-product__change-status">

        {hasChanges
          ? 'Tienes cambios pendientes de guardar.'
          : minimumValid
            ? 'No hay cambios pendientes.'
            : 'Revisa los valores introducidos.'}

      </p>

      {/* FORM ACTIONS */}

      <footer className="edit-inventory-product__actions">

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
          variant="primary"
          leftIcon={
            <Check size={18} />
          }
          disabled={!canSubmit}
        >
          Guardar cambios
        </Button>

      </footer>

    </form>
  )
}
