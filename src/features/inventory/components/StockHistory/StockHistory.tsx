
import { useId, useState } from 'react'

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  History,
  PackageOpen,
  SearchX,
  ShieldCheck,
  Sprout,
  UserRound,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Button } from '../../../../shared/components/Button'

import {
  formatProductQuantity,
} from '../../../../shared/constants/product.constants'

import type {
  InventoryItemData,
  StockMovement,
  StockMovementReason,
} from '../../types/inventory.types'

import {
  STOCK_MOVEMENT_REASONS,
} from '../../constants/inventory.constants'

import {
  getStorageLocationLabel,
} from '../../utils/inventory.utils'

import {
  getProductStockMovements,
  filterStockMovements,
  getStockHistorySummary,
  formatStockMovementDate,
} from '../../utils/stockHistory.utils'

import type {
  StockHistoryFilter,
} from '../../utils/stockHistory.utils'

import './StockHistory.css'

/* =========================================
   TYPES
   ========================================= */

export interface StockHistoryProps {
  item: InventoryItemData
  movements: readonly StockMovement[]
  userNames?: Readonly<Record<string, string>>
  onClose?: () => void
  className?: string
}

/* =========================================
   FILTER OPTIONS
   ========================================= */

const directionOptions: readonly {
  value: StockHistoryFilter
  label: string
}[] = [
  {
    value: 'all',
    label: 'Todos',
  },
  {
    value: 'in',
    label: 'Entradas',
  },
  {
    value: 'out',
    label: 'Salidas',
  },
]

const reasonOptions: readonly StockMovementReason[] = [
  'initial',
  'manual',
  'purchase',
  'consumption',
  'adjustment',
]

/* =========================================
   STOCK HISTORY
   ========================================= */

export function StockHistory({
  item,
  movements,
  userNames,
  onClose,
  className = '',
}: StockHistoryProps) {
  const generatedId = useId()

  const titleId = `${generatedId}-title`
  const reasonId = `${generatedId}-reason`

  /* FILTER STATE */

  const [direction, setDirection] =
    useState<StockHistoryFilter>('all')

  const [reason, setReason] =
    useState<StockMovementReason | 'all'>('all')

  /* PRODUCT DATA */

  const unit = item.product.unit

  const locationLabel =
    getStorageLocationLabel(item.location)

  /* PRODUCT MOVEMENTS */

  const productMovements =
    getProductStockMovements(
      movements,
      item.id,
    )

  const summary =
    getStockHistorySummary(productMovements)

  const visibleMovements =
    filterStockMovements(
      productMovements,
      direction,
      reason,
    )

  /* DERIVED STATE */

  const hasMovements =
    productMovements.length > 0

  const hasVisibleMovements =
    visibleMovements.length > 0

  const hasActiveFilters =
    direction !== 'all' ||
    reason !== 'all'

  /* ACTIONS */

  function clearFilters() {
    setDirection('all')
    setReason('all')
  }

  /* FORMATTERS */

  function formatQuantity(value: number) {
    return formatProductQuantity(
      value,
      unit,
      true,
    )
  }

  function formatSignedQuantity(value: number) {
    const sign =
      value > 0
        ? '+'
        : value < 0
          ? '−'
          : ''

    return `${sign}${formatQuantity(
      Math.abs(value),
    )}`
  }

  function getUserLabel(
    userId: string | null,
  ): string {
    if (userId === null) {
      return 'Usuario no registrado'
    }

    return (
      userNames?.[userId] ??
      'Usuario no identificado'
    )
  }

  /* CLASSES */

  const classes = [
    'stock-history',
    className,
  ].filter(Boolean).join(' ')

  return (
    <section
      className={classes}
      aria-labelledby={titleId}
    >

      {/* =====================================
          PRODUCT HEADER
          ===================================== */}

      <header className="stock-history__product">

        <div
          className="stock-history__product-icon"
          aria-hidden="true"
        >
          <History
            size={24}
            strokeWidth={1.8}
          />
        </div>

        <div className="stock-history__product-info">
          <h3 id={titleId}>
            {item.product.name}
          </h3>

          <p>
            {item.categoryName ?? 'Sin categoría'}
            {' · '}
            {locationLabel}
          </p>
        </div>

      </header>

      {/* =====================================
          FEATURED SUMMARY
          ===================================== */}

      <Card
        variant="featured"
        padding="md"
        className="stock-history__summary"
      >

        <div className="stock-history__summary-header">

          <div className="stock-history__current">
            <span className="stock-history__eyebrow">
              Existencias actuales
            </span>

            <strong className="stock-history__current-value">
              {formatQuantity(item.stock)}
            </strong>

            <span className="stock-history__current-location">
              {locationLabel}
            </span>
          </div>

          <div
            className="stock-history__illustration"
            aria-hidden="true"
          >
            <Sprout
              size={38}
              strokeWidth={1.5}
            />
          </div>

        </div>

        <dl className="stock-history__metrics">

          <div className="stock-history__metric">

            <dt>
              <ArrowDownLeft
                size={17}
                aria-hidden="true"
              />

              Entradas
            </dt>

            <dd>
              {formatSignedQuantity(
                summary.totalEntries,
              )}
            </dd>

          </div>

          <div className="stock-history__metric stock-history__metric--out">

            <dt>
              <ArrowUpRight
                size={17}
                aria-hidden="true"
              />

              Salidas
            </dt>

            <dd>
              {formatSignedQuantity(
                -summary.totalExits,
              )}
            </dd>

          </div>

          <div className="stock-history__metric">

            <dt>
              <History
                size={17}
                aria-hidden="true"
              />

              Movimientos
            </dt>

            <dd>
              {summary.totalMovements.toLocaleString(
                'es-ES',
              )}
            </dd>

          </div>

        </dl>

      </Card>

      {/* =====================================
          FILTERS
          ===================================== */}

      {hasMovements && (
        <div className="stock-history__filters">

          <div
            className="stock-history__directions"
            role="group"
            aria-label="Dirección del movimiento"
          >
            {directionOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={[
                  'stock-history__direction',
                  direction === option.value &&
                    'stock-history__direction--active',
                ].filter(Boolean).join(' ')}
                aria-pressed={
                  direction === option.value
                }
                onClick={() =>
                  setDirection(option.value)
                }
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="stock-history__reason">

            <label htmlFor={reasonId}>
              Motivo del movimiento
            </label>

            <select
              id={reasonId}
              value={reason}
              onChange={(event) => {
                const value = event.target.value

                if (value === 'all') {
                  setReason('all')
                  return
                }

                const selected =
                  reasonOptions.find(
                    (option) => option === value,
                  )

                if (selected) {
                  setReason(selected)
                }
              }}
            >
              <option value="all">
                Todos los motivos
              </option>

              {reasonOptions.map((option) => (
                <option
                  key={option}
                  value={option}
                >
                  {STOCK_MOVEMENT_REASONS[option]}
                </option>
              ))}
            </select>

          </div>

          {hasActiveFilters && (
            <div className="stock-history__clear">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
              >
                Limpiar filtros
              </Button>
            </div>
          )}

        </div>
      )}

      {/* =====================================
          HISTORY HEADER
          ===================================== */}

      <div className="stock-history__list-header">

        <h4>Movimientos registrados</h4>

        <span role="status">
          {visibleMovements.length}
          {' de '}
          {productMovements.length}
        </span>

      </div>

      {/* =====================================
          MOVEMENT LIST
          ===================================== */}

      {hasVisibleMovements ? (
        <ol
          className="stock-history__movements"
          aria-label="Historial cronológico de existencias"
        >

          {visibleMovements.map((movement) => {
            const isEntry = movement.delta > 0
            const isExit = movement.delta < 0

            const MovementIcon =
              isEntry
                ? ArrowDownLeft
                : isExit
                  ? ArrowUpRight
                  : ArrowLeftRight

            const movementClass = [
              'stock-history__movement',
              isEntry &&
                'stock-history__movement--in',
              isExit &&
                'stock-history__movement--out',
            ].filter(Boolean).join(' ')

            const validDate = Number.isFinite(
              Date.parse(movement.createdAt),
            )

            return (
              <li
                key={movement.id}
                className={movementClass}
              >

                <div className="stock-history__movement-header">

                  <div
                    className="stock-history__movement-icon"
                    aria-hidden="true"
                  >
                    <MovementIcon
                      size={22}
                      strokeWidth={1.8}
                    />
                  </div>

                  <div className="stock-history__movement-info">

                    <strong>
                      {
                        STOCK_MOVEMENT_REASONS[
                          movement.reason
                        ]
                      }
                    </strong>

                    <time
                      dateTime={
                        validDate
                          ? movement.createdAt
                          : undefined
                      }
                    >
                      {formatStockMovementDate(
                        movement.createdAt,
                      )}
                    </time>

                  </div>

                  <strong className="stock-history__movement-quantity">
                    {formatSignedQuantity(
                      movement.delta,
                    )}
                  </strong>

                </div>

                <dl className="stock-history__movement-details">

                  <div className="stock-history__movement-stock">

                    <dt>Stock resultante</dt>

                    <dd>
                      {formatQuantity(
                        movement.stockAfter,
                      )}
                    </dd>

                  </div>

                  <div className="stock-history__movement-user">

                    <dt>
                      <UserRound
                        size={15}
                        aria-hidden="true"
                      />

                      <span className="stock-history__sr-only">
                        Usuario responsable
                      </span>
                    </dt>

                    <dd>
                      {getUserLabel(
                        movement.userId,
                      )}
                    </dd>

                  </div>

                </dl>

              </li>
            )
          })}

        </ol>
      ) : (
        <Card
          padding="lg"
          className="stock-history__empty"
        >

          <div
            className="stock-history__empty-icon"
            aria-hidden="true"
          >
            {hasMovements ? (
              <SearchX
                size={30}
                strokeWidth={1.7}
              />
            ) : (
              <PackageOpen
                size={30}
                strokeWidth={1.7}
              />
            )}
          </div>

          <h4>
            {hasMovements
              ? 'No hay coincidencias'
              : 'Todavía no hay movimientos'}
          </h4>

          <p>
            {hasMovements
              ? 'Prueba con otros filtros para consultar el historial.'
              : 'Las entradas, salidas y ajustes de este producto aparecerán aquí.'}
          </p>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="secondary"
              onClick={clearFilters}
            >
              Limpiar filtros
            </Button>
          )}

        </Card>
      )}

      {/* =====================================
          READ ONLY NOTICE
          ===================================== */}

      <div className="stock-history__notice">

        <ShieldCheck
          size={20}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <div>
          <strong>Historial de solo lectura</strong>

          <p>
            Los movimientos registrados no se
            modifican desde esta pantalla.
          </p>
        </div>

      </div>

      {/* =====================================
          FOOTER
          ===================================== */}

      {onClose && (
        <footer className="stock-history__actions">

          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            fullWidth
          >
            Cerrar historial
          </Button>

        </footer>
      )}

    </section>
  )
}
