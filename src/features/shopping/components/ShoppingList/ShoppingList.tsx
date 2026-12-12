
import {
  useId,
  useState,
} from 'react'

import {
  ChevronDown,
  CircleCheck,
  SearchX,
  ShoppingBasket,
  ShoppingCart,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Button } from '../../../../shared/components/Button'

import { ShoppingItem } from '../ShoppingItem'

import type {
  ShoppingItemProps,
} from '../ShoppingItem'

import type {
  ShoppingItemData,
  ShoppingFilterValues,
} from '../../types/shopping.types'

import {
  getActiveFilterCount,
} from '../../utils/shopping.utils'

import './ShoppingList.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface ShoppingListProps
  extends Pick<
    ShoppingItemProps,
    | 'onToggle'
    | 'onQuantityChange'
    | 'onEdit'
    | 'onRemove'
    | 'disabled'
  > {
  items: readonly ShoppingItemData[]
  totalCount: number
  filters: ShoppingFilterValues
  onClearFilters: () => void
  className?: string
}

/* ========================================
   SHOPPING LIST
   ======================================== */

export function ShoppingList({
  items,
  totalCount,
  filters,
  onToggle,
  onQuantityChange,
  onEdit,
  onRemove,
  onClearFilters,
  disabled = false,
  className = '',
}: ShoppingListProps) {
  const generatedId = useId()

  const pendingTitleId =
    `${generatedId}-pending`

  const purchasedTitleId =
    `${generatedId}-purchased`

  const purchasedPanelId =
    `${generatedId}-purchased-panel`

  const [purchasedExpanded, setPurchasedExpanded] =
    useState(false)

  /* ========================================
     DERIVED DATA
     ======================================== */

  const pendingItems = items.filter(
    (item) => !item.purchased,
  )

  const purchasedItems = items.filter(
    (item) => item.purchased,
  )

  const activeFilterCount =
    getActiveFilterCount(filters)

  const hasActiveFilters =
    activeFilterCount > 0

  const showPending =
    filters.status !== 'completed' &&
    (
      !hasActiveFilters ||
      pendingItems.length > 0
    )

  const showPurchased =
    filters.status !== 'pending' &&
    (
      !hasActiveFilters ||
      purchasedItems.length > 0
    )

  const isPurchaseCompleted =
    totalCount > 0 &&
    items.length === totalCount &&
    pendingItems.length === 0

  const forcePurchasedExpanded =
    filters.status === 'completed' ||
    Boolean(filters.query.trim()) ||
    Boolean(filters.category) ||
    isPurchaseCompleted

  const isPurchasedExpanded =
    purchasedExpanded ||
    forcePurchasedExpanded

  const classes = [
    'shopping-list',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     RENDER ITEMS
     ======================================== */

  function renderItems(
    groupItems: readonly ShoppingItemData[],
  ) {
    return (
      <ul className="shopping-list__items">
        {groupItems.map((item) => (
          <li key={item.id}>
            <ShoppingItem
              item={item}
              onToggle={onToggle}
              onQuantityChange={onQuantityChange}
              onEdit={onEdit}
              onRemove={onRemove}
              disabled={disabled}
            />
          </li>
        ))}
      </ul>
    )
  }

  /* ========================================
     EMPTY SHOPPING LIST
     ======================================== */

  if (totalCount === 0) {
    return (
      <section
        className={classes}
        aria-label="Artículos de la compra"
      >
        <Card
          padding="lg"
          className="shopping-list__empty"
        >
          <div
            className="shopping-list__empty-icon"
            aria-hidden="true"
          >
            <ShoppingBasket
              size={34}
              strokeWidth={1.7}
            />
          </div>

          <h2>Tu lista está vacía</h2>

          <p>
            Añade productos desde tu despensa,
            catálogo o como artículos libres.
            Todo lo que necesita tu hogar,
            en un solo lugar.
          </p>
        </Card>
      </section>
    )
  }

  /* ========================================
     NO FILTER RESULTS
     ======================================== */

  if (items.length === 0) {
    return (
      <section
        className={classes}
        aria-label="Artículos de la compra"
      >
        <Card
          padding="lg"
          className="shopping-list__empty"
        >
          <div
            className="shopping-list__empty-icon"
            aria-hidden="true"
          >
            <SearchX
              size={34}
              strokeWidth={1.7}
            />
          </div>

          <h2>No encontramos artículos</h2>

          <p>
            Prueba con otro nombre o cambia
            los filtros para encontrar lo que
            necesitas.
          </p>

          <Button
            type="button"
            variant="secondary"
            onClick={onClearFilters}
          >
            Limpiar filtros
          </Button>
        </Card>
      </section>
    )
  }

  /* ========================================
     SHOPPING GROUPS
     ======================================== */

  return (
    <div className={classes}>

      {/* PENDING ITEMS */}

      {showPending && (
        <section
          className="shopping-list__group"
          aria-labelledby={pendingTitleId}
        >

          <header className="shopping-list__group-header">
            <div
              className="shopping-list__group-icon"
              aria-hidden="true"
            >
              <ShoppingCart
                size={23}
                strokeWidth={1.8}
              />
            </div>

            <div className="shopping-list__group-content">
              <h2 id={pendingTitleId}>
                Por comprar
              </h2>

              <p>
                Lo que necesita tu hogar.
              </p>
            </div>

            <span
              className="shopping-list__group-count"
              aria-label={`${pendingItems.length} artículos pendientes`}
            >
              {pendingItems.length}
            </span>
          </header>

          {pendingItems.length > 0 ? (
            renderItems(pendingItems)
          ) : (
            <Card
              padding="lg"
              className="shopping-list__empty shopping-list__empty--success"
            >
              <div
                className="shopping-list__empty-icon"
                aria-hidden="true"
              >
                <CircleCheck
                  size={34}
                  strokeWidth={1.7}
                />
              </div>

              <h3>Todo en equilibrio</h3>

              <p>
                No quedan artículos pendientes.
                Has completado tu compra.
              </p>
            </Card>
          )}

        </section>
      )}

      {/* PURCHASED ITEMS */}

      {showPurchased && (
        <section
          className="shopping-list__group"
          aria-labelledby={purchasedTitleId}
        >

          <Card
            padding="none"
            className="shopping-list__purchased-header"
          >
            <h2
              id={purchasedTitleId}
              className="shopping-list__purchased-title"
            >
              <button
                type="button"
                className="shopping-list__purchased-toggle"
                aria-expanded={isPurchasedExpanded}
                aria-controls={purchasedPanelId}
                aria-disabled={
                  forcePurchasedExpanded
                    ? true
                    : undefined
                }
                onClick={() => {
                  if (!forcePurchasedExpanded) {
                    setPurchasedExpanded(
                      (current) => !current,
                    )
                  }
                }}
              >
                <span
                  className="shopping-list__group-icon shopping-list__group-icon--success"
                  aria-hidden="true"
                >
                  <CircleCheck
                    size={24}
                    strokeWidth={1.8}
                  />
                </span>

                <span className="shopping-list__group-content">
                  <span className="shopping-list__purchased-label">
                    Comprados
                  </span>

                  <span className="shopping-list__purchased-description">
                    {purchasedItems.length}
                    {' '}
                    {purchasedItems.length === 1
                      ? 'artículo completado'
                      : 'artículos completados'}
                  </span>
                </span>

                <ChevronDown
                  size={22}
                  className={[
                    'shopping-list__chevron',
                    isPurchasedExpanded &&
                      'shopping-list__chevron--expanded',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-hidden="true"
                />

              </button>
            </h2>
          </Card>

          <div
            id={purchasedPanelId}
            className="shopping-list__purchased-panel"
            hidden={!isPurchasedExpanded}
          >
            {purchasedItems.length > 0 ? (
              renderItems(purchasedItems)
            ) : (
              <Card
                className="shopping-list__empty shopping-list__empty--compact"
              >
                <ShoppingBasket
                  size={30}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />

                <h3>
                  Todavía no hay artículos comprados
                </h3>

                <p>
                  Aquí aparecerán los productos
                  que marques como comprados.
                </p>
              </Card>
            )}
          </div>

        </section>
      )}

    </div>
  )
}
