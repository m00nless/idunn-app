
import {
  useId,
  useState,
} from 'react'

import {
  Apple,
  Carrot,
  CircleCheck,
  Egg,
  EllipsisVertical,
  History,
  Milk,
  Minus,
  Package,
  PackageX,
  Plus,
  Sandwich,
  Settings2,
  ShoppingCart,
  SlidersHorizontal,
  TriangleAlert,
  Wheat,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Badge } from '../../../../shared/components/Badge'
import { ProgressBar } from '../../../../shared/components/ProgressBar'

import {
  formatProductQuantity,
  getProductUnitLabel,
} from '../../../../shared/constants/product.constants'

import type {
  ProductIcon,
} from '../../../../shared/types/product.types'

import type {
  InventoryItemData,
  StockAdjustment,
} from '../../types/inventory.types'

import {
  MAX_INVENTORY_STOCK,
} from '../../constants/inventory.constants'

import {
  getInventoryStockStatus,
  getStorageLocationLabel,
  isInventoryLowStock,
} from '../../utils/inventory.utils'

import './InventoryItem.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface InventoryItemProps {
  item: InventoryItemData

  onAdjustStock: (
    adjustment: StockAdjustment,
  ) => void

  onEdit?: (
    item: InventoryItemData,
  ) => void

  onStockMovement?: (
    item: InventoryItemData,
  ) => void

  onHistory?: (
    item: InventoryItemData,
  ) => void

  onAddToShopping?: (
    item: InventoryItemData,
  ) => void

  disabled?: boolean

  className?: string
}

/* ========================================
   PRODUCT ICONS
   ======================================== */

const productIcons = {
  milk: Milk,
  egg: Egg,
  apple: Apple,
  carrot: Carrot,
  wheat: Wheat,
  bread: Sandwich,
  package: Package,
} satisfies Record<
  ProductIcon,
  typeof Package
>

/* ========================================
   INVENTORY ITEM
   FOREST PREMIUM
   ======================================== */

export function InventoryItem({
  item,

  onAdjustStock,
  onEdit,
  onStockMovement,
  onHistory,
  onAddToShopping,

  disabled = false,

  className = '',
}: InventoryItemProps) {
  const generatedId = useId()

  const titleId = `${generatedId}-title`
  const optionsId = `${generatedId}-options`

  const [optionsOpen, setOptionsOpen] =
    useState(false)

  /* ========================================
     PRODUCT DATA
     ======================================== */

  const {
    product,
    stock,
    minStock,
    categoryName,
    location,
  } = item

  const ProductIcon =
    productIcons[item.icon] ?? Package

  const status =
    getInventoryStockStatus(item)

  const isLowStock =
    isInventoryLowStock(item)

  const isArchived =
    product.archivedAt !== null

  const missingStock =
    Math.max(0, minStock - stock)

  const unitLabel =
    getProductUnitLabel(
      product.unit,
      stock,
    )

  const adjustmentUnitLabel =
    getProductUnitLabel(
      product.unit,
      1,
    )

  const locationLabel =
    getStorageLocationLabel(location)

  /* ========================================
     STOCK STATUS PRESENTATION
     ======================================== */

  const statusPresentation = {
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
    statusPresentation[status]

  const StatusIcon =
    presentation.icon

  /* ========================================
     AVAILABLE OPERATIONS
     ======================================== */

  const controlsDisabled =
    disabled || isArchived

  const canDecrease =
    !controlsDisabled &&
    stock > 0

  const canIncrease =
    !controlsDisabled &&
    stock < MAX_INVENTORY_STOCK

  const hasOptions = Boolean(
    onEdit ||
    onStockMovement ||
    onHistory ||
    onAddToShopping,
  )

  /* ========================================
     STOCK DESCRIPTION
     ======================================== */

  const stockDescription =
    minStock === 0
      ? 'Sin mínimo exigido.'
      : isLowStock
        ? `Faltan ${
            formatProductQuantity(
              missingStock,
              product.unit,
            )
          } para alcanzar el mínimo.`
        : 'El stock alcanza el mínimo establecido.'

  const progressVariant = isLowStock
    ? status === 'empty'
      ? 'danger'
      : 'warning'
    : 'success'

  /* ========================================
     QUICK STOCK ADJUSTMENT
     ======================================== */

  function handleQuickAdjustment(
    delta: -1 | 1,
  ) {
    if (
      controlsDisabled ||
      (delta < 0 && !canDecrease) ||
      (delta > 0 && !canIncrease)
    ) {
      return
    }

    onAdjustStock({
      homeProductId: item.id,
      delta,
      reason: 'manual',
    })
  }

  /* ========================================
     CONTEXTUAL ACTIONS
     ======================================== */

  function executeAction(
    action?: (
      item: InventoryItemData,
    ) => void,
  ) {
    if (!action || disabled) {
      return
    }

    setOptionsOpen(false)

    action(item)
  }

  const classes = [
    'inventory-item',
    `inventory-item--${status}`,

    isArchived &&
      'inventory-item--archived',

    disabled &&
      'inventory-item--disabled',

    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     RENDER COMPONENT
     ======================================== */

  return (
    <article
      className={classes}
      aria-labelledby={titleId}
    >
      <Card
        padding="md"
        className="inventory-item__card"
      >

        {/* PRODUCT HEADER */}

        <header className="inventory-item__header">

          <div
            className="inventory-item__icon"
            aria-hidden="true"
          >
            <ProductIcon strokeWidth={1.8} />
          </div>

          <div className="inventory-item__identity">

            <h3 id={titleId}>
              {product.name}
            </h3>

            <p>
              {categoryName ??
                'Sin categoría'}

              {' · '}

              {locationLabel}
            </p>

          </div>

          {hasOptions && (
            <button
              type="button"
              className="inventory-item__options-button"
              aria-label={`Opciones de ${product.name}`}
              aria-expanded={optionsOpen}
              aria-controls={
                optionsOpen
                  ? optionsId
                  : undefined
              }
              disabled={disabled}
              onClick={() =>
                setOptionsOpen(
                  (current) => !current,
                )
              }
            >
              <EllipsisVertical
                size={21}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>
          )}

        </header>

        {/* STATUS */}

        <div className="inventory-item__statuses">

          <Badge
            variant={presentation.variant}
            size="sm"
            icon={
              <StatusIcon
                size={15}
                strokeWidth={1.8}
              />
            }
          >
            {presentation.label}
          </Badge>

          {isArchived && (
            <Badge
              variant="neutral"
              size="sm"
            >
              Archivado
            </Badge>
          )}

        </div>

        {/* STOCK VALUES */}

        <dl className="inventory-item__stock-values">

          <div className="inventory-item__current-stock">

            <dt>Stock actual</dt>

            <dd
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="inventory-item__stock-number">
                {stock.toLocaleString('es-ES')}
              </span>

              <span className="inventory-item__stock-unit">
                {unitLabel}
              </span>
            </dd>

          </div>

          <div className="inventory-item__minimum-stock">

            <dt>Stock mínimo</dt>

            <dd>
              {formatProductQuantity(
                minStock,
                product.unit,
                true,
              )}
            </dd>

          </div>

        </dl>

        {/* STOCK PROGRESS */}

        <div className="inventory-item__stock-progress">

          {minStock > 0 ? (
            <ProgressBar
              value={Math.min(stock, minStock)}
              max={minStock}
              size="sm"
              variant={progressVariant}
              aria-label={`Cumplimiento del stock mínimo de ${product.name}`}
              valueText={
                `Stock actual: ${
                  formatProductQuantity(
                    stock,
                    product.unit,
                  )
                }. Mínimo: ${
                  formatProductQuantity(
                    minStock,
                    product.unit,
                  )
                }.`
              }
            />
          ) : (
            <div
              className="inventory-item__no-minimum"
              aria-hidden="true"
            />
          )}

          <p>
            {stockDescription}
          </p>

        </div>

        {/* QUICK STOCK CONTROLS */}

        <div className="inventory-item__controls">

          <div className="inventory-item__controls-info">

            <span className="inventory-item__controls-label">
              Ajuste rápido
            </span>

            <span className="inventory-item__controls-description">
              1 {adjustmentUnitLabel}
              {' '}por pulsación
            </span>

          </div>

          <div
            className="inventory-item__stepper"
            role="group"
            aria-label={`Ajustar existencias de ${product.name}`}
          >

            <button
              type="button"
              className="inventory-item__stepper-button"
              aria-label={`Reducir stock de ${product.name}`}
              disabled={!canDecrease}
              onClick={() =>
                handleQuickAdjustment(-1)
              }
            >
              <Minus
                size={19}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              className="inventory-item__stepper-button"
              aria-label={`Aumentar stock de ${product.name}`}
              disabled={!canIncrease}
              onClick={() =>
                handleQuickAdjustment(1)
              }
            >
              <Plus
                size={19}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>

          </div>

        </div>

        {/* ARCHIVED PRODUCT NOTICE */}

        {isArchived && (
          <p className="inventory-item__archived-notice">
            Este producto está archivado.
          </p>
        )}

        {/* CONTEXTUAL OPTIONS */}

        {hasOptions && optionsOpen && (
          <div
            id={optionsId}
            className="inventory-item__options"
            role="group"
            aria-label={`Operaciones de ${product.name}`}
          >

            {onStockMovement && (
              <button
                type="button"
                className="inventory-item__menu-action"
                disabled={controlsDisabled}
                onClick={() =>
                  executeAction(
                    onStockMovement,
                  )
                }
              >
                <SlidersHorizontal
                  size={19}
                  aria-hidden="true"
                />

                <span>
                  Registrar movimiento
                </span>
              </button>
            )}

            {onEdit && (
              <button
                type="button"
                className="inventory-item__menu-action"
                disabled={controlsDisabled}
                onClick={() =>
                  executeAction(onEdit)
                }
              >
                <Settings2
                  size={19}
                  aria-hidden="true"
                />

                <span>
                  Configurar producto
                </span>
              </button>
            )}

            {onAddToShopping && (
              <button
                type="button"
                className="inventory-item__menu-action"
                disabled={controlsDisabled}
                onClick={() =>
                  executeAction(
                    onAddToShopping,
                  )
                }
              >
                <ShoppingCart
                  size={19}
                  aria-hidden="true"
                />

                <span>
                  Añadir a la compra
                </span>
              </button>
            )}

            {onHistory && (
              <button
                type="button"
                className="inventory-item__menu-action"
                disabled={disabled}
                onClick={() =>
                  executeAction(onHistory)
                }
              >
                <History
                  size={19}
                  aria-hidden="true"
                />

                <span>
                  Ver historial
                </span>
              </button>
            )}

          </div>
        )}

      </Card>
    </article>
  )
}
