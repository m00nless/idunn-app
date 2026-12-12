
import { useId, useState } from 'react'

import {
  Apple,
  Carrot,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Egg,
  Info,
  Lightbulb,
  Milk,
  Package,
  Plus,
  Sandwich,
  Sprout,
  Wheat,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Button } from '../../../../shared/components/Button'
import { Badge } from '../../../../shared/components/Badge'

import type {
  ShoppingCatalogProduct,
  ShoppingCategoryIcon,
  ShoppingItemData,
  NewShoppingItem,
  AddShoppingItemResult,
} from '../../types/shopping.types'

import {
  createRestockItem,
  getRestockSuggestions,
} from '../../utils/restock.utils'

import type {
  RestockSuggestion,
} from '../../utils/restock.utils'

import {
  findShoppingDuplicate,
  isValidShoppingQuantity,
} from '../../utils/shopping.utils'

import './RestockSuggestions.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface RestockSuggestionsProps {
  products: readonly ShoppingCatalogProduct[]

  items: readonly ShoppingItemData[]

  onAdd: (
    item: NewShoppingItem,
    mergeId?: string,
  ) => AddShoppingItemResult

  maxItems?: number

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
  ShoppingCategoryIcon,
  typeof Package
>

/* ========================================
   MERGE CONFIRMATION
   ======================================== */

interface MergeConfirmation {
  productId: string
  itemId: string
  currentQuantity: number
  additionalQuantity: number
}

/* ========================================
   RESTOCK SUGGESTIONS
   ======================================== */

export function RestockSuggestions({
  products,
  items,
  onAdd,
  maxItems = 5,
  className = '',
}: RestockSuggestionsProps) {
  const generatedId = useId()

  const listId = `${generatedId}-list`

  const [expanded, setExpanded] =
    useState(false)

  const [confirmation, setConfirmation] =
    useState<MergeConfirmation | null>(null)

  const [message, setMessage] =
    useState('')

  const [error, setError] =
    useState('')

  /* ========================================
     DERIVED DATA
     ======================================== */

  const suggestions = getRestockSuggestions(
    products,
    items,
  )

  const actionableCount = suggestions.filter(
    (suggestion) =>
      suggestion.status === 'needed',
  ).length

  const reviewCount = suggestions.filter(
    (suggestion) =>
      suggestion.status === 'review',
  ).length

  const limit = Number.isFinite(maxItems)
    ? Math.max(1, Math.trunc(maxItems))
    : 5

  const visibleSuggestions = expanded
    ? suggestions
    : suggestions.slice(0, limit)

  const hiddenCount = Math.max(
    0,
    suggestions.length - limit,
  )

  const classes = [
    'restock-suggestions',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     HANDLE ADD RESULT
     ======================================== */

  function handleResult(
    result: AddShoppingItemResult,
    candidate: NewShoppingItem,
  ) {
    if (result.status === 'error') {
      setError(result.message)
      return
    }

    if (result.status === 'duplicate') {
      if (!candidate.productId) return

      setConfirmation({
        productId: candidate.productId,
        itemId: result.item.id,
        currentQuantity: result.item.quantity,
        additionalQuantity: candidate.quantity,
      })

      return
    }

    setConfirmation(null)

    setMessage(
      result.status === 'merged'
        ? `Cantidad de ${candidate.name} actualizada.`
        : `${candidate.name} añadido a la compra.`,
    )
  }

  /* ========================================
     REQUEST RESTOCK
     ======================================== */

  function requestRestock(
    suggestion: RestockSuggestion,
  ) {
    setError('')
    setMessage('')
    setConfirmation(null)

    const candidate =
      createRestockItem(suggestion)

    if (!candidate) {
      return
    }

    const duplicate =
      findShoppingDuplicate(
        items,
        candidate,
      )

    if (duplicate) {
      const newQuantity =
        duplicate.quantity +
        candidate.quantity

      if (
        !isValidShoppingQuantity(newQuantity)
      ) {
        setError(
          'La cantidad total supera el máximo permitido.',
        )

        return
      }

      setConfirmation({
        productId: suggestion.product.id,
        itemId: duplicate.id,
        currentQuantity: duplicate.quantity,
        additionalQuantity: candidate.quantity,
      })

      return
    }

    handleResult(
      onAdd(candidate),
      candidate,
    )
  }

  /* ========================================
     CONFIRM MERGE
     ======================================== */

  function confirmRestock() {
    if (!confirmation) return

    setError('')

    const suggestion = suggestions.find(
      (entry) =>
        entry.product.id ===
        confirmation.productId,
    )

    const candidate = suggestion
      ? createRestockItem(suggestion)
      : null

    const duplicate = candidate
      ? findShoppingDuplicate(
          items,
          candidate,
        )
      : undefined

    /* Reject outdated confirmations */

    if (
      !candidate ||
      !duplicate ||
      duplicate.id !== confirmation.itemId ||
      duplicate.quantity !==
        confirmation.currentQuantity ||
      candidate.quantity !==
        confirmation.additionalQuantity
    ) {
      setConfirmation(null)

      setError(
        'La lista ha cambiado. Revisa la sugerencia actualizada.',
      )

      return
    }

    const newQuantity =
      duplicate.quantity +
      candidate.quantity

    if (
      !isValidShoppingQuantity(newQuantity)
    ) {
      setConfirmation(null)

      setError(
        'La cantidad total supera el máximo permitido.',
      )

      return
    }

    const result = onAdd(
      candidate,
      duplicate.id,
    )

    handleResult(
      result,
      candidate,
    )
  }

  /* ========================================
     RENDER COMPONENT
     ======================================== */

  return (
    <section
      className={classes}
      aria-label="Sugerencias de reposición"
    >
      <Card
        padding="md"
        className="restock-suggestions__card"
      >
        {/* HEADER */}

        <header className="restock-suggestions__header">
          <div
            className="restock-suggestions__brand"
            aria-hidden="true"
          >
            <Lightbulb
              size={25}
              strokeWidth={1.8}
            />
          </div>

          <div className="restock-suggestions__heading">
            <h2>Tu hogar necesita</h2>

            <p>
              Reposición inteligente
            </p>
          </div>
        </header>

        {/* INTRODUCTION */}

        {suggestions.length > 0 && (
          <div className="restock-suggestions__overview">
            <span>
              {actionableCount > 0
                ? `${actionableCount} ${
                    actionableCount === 1
                      ? 'producto necesita'
                      : 'productos necesitan'
                  } reposición adicional.`
                : 'No necesitas añadir más reposiciones ahora.'}
            </span>

            {reviewCount > 0 && (
              <span>
                {reviewCount}{' '}
                {reviewCount === 1
                  ? 'producto requiere'
                  : 'productos requieren'}
                {' '}revisar su compra.
              </span>
            )}
          </div>
        )}

        {/* EMPTY STATE */}

        {suggestions.length === 0 ? (
          <div className="restock-suggestions__empty">
            <div
              className="restock-suggestions__empty-icon"
              aria-hidden="true"
            >
              <Sprout
                size={32}
                strokeWidth={1.7}
              />
            </div>

            <h3>Todo en equilibrio</h3>

            <p>
              No hay productos con stock bajo
              entre los datos disponibles.
            </p>
          </div>
        ) : (
          /* SUGGESTIONS LIST */

          <ul
            id={listId}
            className="restock-suggestions__list"
          >
            {visibleSuggestions.map(
              (suggestion) => {
                const {
                  product,
                  currentStock,
                  minimumStock,
                  pendingQuantity,
                  purchasedQuantity,
                  missingQuantity,
                  status,
                } = suggestion

                const ProductIcon =
                  productIcons[product.icon] ??
                  Package

                const stockPercentage =
                  Math.min(
                    100,
                    currentStock /
                      minimumStock * 100,
                  )

                const isConfirming =
                  confirmation?.productId ===
                  product.id

                return (
                  <li
                    key={product.id}
                    className={[
                      'restock-suggestions__item',
                      `restock-suggestions__item--${status}`,
                    ].join(' ')}
                  >
                    <div className="restock-suggestions__item-main">
                      <div
                        className="restock-suggestions__product-icon"
                        aria-hidden="true"
                      >
                        <ProductIcon
                          size={23}
                          strokeWidth={1.8}
                        />
                      </div>

                      <div className="restock-suggestions__product-info">
                        <h3>{product.name}</h3>

                        <p>
                          Stock: {currentStock}
                          {' / '}
                          {minimumStock}
                          {' '}
                          {product.unit}
                        </p>
                      </div>

                      {status === 'needed' ? (
                        <button
                          type="button"
                          className="restock-suggestions__add"
                          aria-label={
                            `Añadir ${missingQuantity} ` +
                            `${product.unit} de ${product.name}`
                          }
                          onClick={() =>
                            requestRestock(suggestion)
                          }
                        >
                          <Plus
                            size={21}
                            aria-hidden="true"
                          />
                        </button>
                      ) : status === 'covered' ? (
                        <CircleCheck
                          size={22}
                          className="restock-suggestions__status-icon"
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock
                          size={22}
                          className="restock-suggestions__review-icon"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    {/* CURRENT STOCK TRACK */}

                    <div
                      className="restock-suggestions__stock-track"
                      aria-hidden="true"
                    >
                      <div
                        className="restock-suggestions__stock-fill"
                        style={{
                          width: `${stockPercentage}%`,
                        }}
                      />
                    </div>

                    {/* STATUS AND QUANTITY */}

                    <div className="restock-suggestions__status">
                      {status === 'needed' && (
                        <Badge
                          variant="warning"
                          size="sm"
                        >
                          Faltan {missingQuantity}
                          {' '}
                          {product.unit}
                        </Badge>
                      )}

                      {status === 'covered' && (
                        <Badge
                          variant="success"
                          size="sm"
                          icon={<Check size={14} />}
                        >
                          Cubierto en lista
                        </Badge>
                      )}

                      {status === 'review' && (
                        <Badge
                          variant="neutral"
                          size="sm"
                        >
                          Revisar compra
                        </Badge>
                      )}

                      {pendingQuantity > 0 && (
                        <span>
                          {pendingQuantity}
                          {' '}
                          {product.unit} en lista
                        </span>
                      )}
                    </div>

                    {status === 'review' && (
                      <p className="restock-suggestions__review-text">
                        Hay {purchasedQuantity}
                        {' '}
                        {product.unit} marcados
                        como comprados. Comprueba
                        su incorporación al inventario.
                      </p>
                    )}

                    {/* MERGE CONFIRMATION */}

                    {isConfirming && confirmation && (
                      <div className="restock-suggestions__confirmation">
                        <div className="restock-suggestions__confirmation-title">
                          <Info
                            size={18}
                            aria-hidden="true"
                          />

                          <strong>
                            Este producto ya está
                            en tu lista
                          </strong>
                        </div>

                        <p>
                          Sumarás{' '}
                          {confirmation.additionalQuantity}
                          {' '}
                          {product.unit} adicionales.
                        </p>

                        <div className="restock-suggestions__quantity-preview">
                          <span>
                            Nueva cantidad
                          </span>

                          <strong>
                            {confirmation.currentQuantity}
                            {' → '}
                            {confirmation.currentQuantity +
                              confirmation.additionalQuantity}
                          </strong>
                        </div>

                        <div className="restock-suggestions__confirmation-actions">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              setConfirmation(null)
                            }
                          >
                            Cancelar
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            onClick={confirmRestock}
                          >
                            Confirmar
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              },
            )}
          </ul>
        )}

        {/* SHOW MORE */}

        {hiddenCount > 0 && (
          <button
            type="button"
            className="restock-suggestions__expand"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => {
              setExpanded(
                (current) => !current,
              )

              setConfirmation(null)
            }}
          >
            <span>
              {expanded
                ? 'Mostrar menos'
                : `Ver ${hiddenCount} sugerencias más`}
            </span>

            <ChevronDown
              size={18}
              className={
                expanded
                  ? 'restock-suggestions__chevron--expanded'
                  : undefined
              }
              aria-hidden="true"
            />
          </button>
        )}

        {/* FEEDBACK */}

        <div
          className="restock-suggestions__feedback"
          role="status"
        >
          {message && (
            <>
              <CircleCheck
                size={18}
                aria-hidden="true"
              />

              <span>{message}</span>
            </>
          )}
        </div>

        {error && (
          <p
            className="restock-suggestions__error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* FOOTER */}

        <footer className="restock-suggestions__footer">
          <Sprout
            size={16}
            aria-hidden="true"
          />

          <span>
            Compra lo necesario.
            Cuida tu hogar.
          </span>
        </footer>
      </Card>
    </section>
  )
}
