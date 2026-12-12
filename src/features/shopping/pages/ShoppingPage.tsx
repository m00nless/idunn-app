
import { useState } from 'react'

import {
  CircleCheck,
  RefreshCw,
  SearchX,
  ShoppingBasket,
  ShoppingCart,
  Users,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'

import { ShoppingItem } from '../components/ShoppingItem'
import { ShoppingSummary } from '../components/ShoppingSummary'
import { ShoppingFilters } from '../components/ShoppingFilters'
import { AddShoppingItem } from '../components/AddShoppingItem'

import { shoppingMock } from '../mocks/shopping.mock'
import { shoppingCatalogMock } from '../mocks/shoppingCatalog.mock'

import type {
  ShoppingItemChanges,
  ShoppingItemData,
  ShoppingFilterValues,
  NewShoppingItem,
  AddShoppingItemResult,
} from '../types/shopping.types'

import {
  DEFAULT_SHOPPING_FILTERS,
  filterShoppingItems,
  findShoppingDuplicate,
  getShoppingCategories,
  getShoppingCounts,
  getActiveFilterCount,
  isValidShoppingQuantity,
} from '../utils/shopping.utils'

import './ShoppingPage.css'

/* ========================================
   SHOPPING PAGE
   ======================================== */

export function ShoppingPage() {
  const [items, setItems] =
    useState<ShoppingItemData[]>(() =>
      shoppingMock.map((item) => ({
        ...item,
      })),
    )

  const [filters, setFilters] =
    useState<ShoppingFilterValues>({
      ...DEFAULT_SHOPPING_FILTERS,
    })

  const [demoVersion, setDemoVersion] =
    useState(0)

  const [actionMessage, setActionMessage] =
    useState('')

  /* ========================================
     DERIVED DATA
     ======================================== */

  const counts = getShoppingCounts(items)

  const categories =
    getShoppingCategories(items)

  const visibleItems =
    filterShoppingItems(items, filters)

  const activeFilterCount =
    getActiveFilterCount(filters)

  const pendingItems = visibleItems.filter(
    (item) => !item.purchased,
  )

  const purchasedItems = visibleItems.filter(
    (item) => item.purchased,
  )

  const groups = [
    {
      id: 'pending',
      title: 'Por comprar',
      icon: ShoppingCart,
      items: pendingItems,
      emptyText: 'No tienes productos pendientes.',
    },
    {
      id: 'completed',
      title: 'Comprados',
      icon: CircleCheck,
      items: purchasedItems,
      emptyText: 'Todavía no hay productos comprados.',
    },
  ] as const

  /* ========================================
     CLEAR FILTERS
     ======================================== */

  function clearFilters() {
    setFilters({
      ...DEFAULT_SHOPPING_FILTERS,
    })
  }

  /* ========================================
     ADD SHOPPING ITEM
     ======================================== */

  function addItem(
    draft: NewShoppingItem,
    mergeId?: string,
  ): AddShoppingItemResult {
    const name = draft.name.trim()
    const unit = draft.unit.trim()

    if (
      !name ||
      !unit ||
      !isValidShoppingQuantity(draft.quantity)
    ) {
      return {
        status: 'error',
        message: 'Revisa los datos del artículo.',
      }
    }

    let candidate: NewShoppingItem = {
      ...draft,
      name,
      unit,
    }

    /* Validate linked product information */

    if (draft.productId) {
      const product = shoppingCatalogMock.find(
        (entry) =>
          entry.id === draft.productId,
      )

      if (!product) {
        return {
          status: 'error',
          message:
            'El producto ya no está disponible.',
        }
      }

      candidate = {
        productId: product.id,
        name: product.name,
        quantity: draft.quantity,
        unit: product.unit,
        category: product.category,
        icon: product.icon,

        ...(product.inventory
          ? {
              homeProductId:
                product.inventory.id,
            }
          : {}),
      }
    } else if (draft.homeProductId) {
      return {
        status: 'error',
        message:
          'La vinculación del producto no es válida.',
      }
    }

    /* Check for duplicate pending items */

    const duplicate =
      findShoppingDuplicate(
        items,
        candidate,
      )

    if (duplicate) {
      if (mergeId !== duplicate.id) {
        return {
          status: 'duplicate',
          item: duplicate,
        }
      }

      const nextQuantity =
        duplicate.quantity +
        candidate.quantity

      if (
        !isValidShoppingQuantity(nextQuantity)
      ) {
        return {
          status: 'error',
          message:
            'La cantidad total supera el máximo permitido.',
        }
      }

      setItems((currentItems) =>
        currentItems.map((item) =>
          item.id === duplicate.id &&
          !item.purchased
            ? {
                ...item,
                quantity: nextQuantity,
              }
            : item,
        ),
      )

      clearFilters()
      setActionMessage('')

      return {
        status: 'merged',
      }
    }

    /* A stale merge confirmation must not
       silently create a new item. */

    if (mergeId) {
      return {
        status: 'error',
        message:
          'El artículo ha cambiado. Revisa la selección.',
      }
    }

    /* Create a new pending item */

    const newItem: ShoppingItemData = {
      ...candidate,
      id: crypto.randomUUID(),
      purchased: false,
    }

    setItems((currentItems) => [
      newItem,
      ...currentItems,
    ])

    clearFilters()
    setActionMessage('')

    return {
      status: 'added',
    }
  }

  /* ========================================
     TOGGLE PURCHASED
     ======================================== */

  function toggleItem(
    id: string,
    purchased: boolean,
  ) {
    const target = items.find(
      (item) => item.id === id,
    )

    if (!target) return

    if (!purchased) {
      const duplicate =
        findShoppingDuplicate(
          items,
          target,
          id,
        )

      if (duplicate) {
        setActionMessage(
          `Ya tienes ${target.name} pendiente. ` +
          'No se ha cambiado el artículo comprado.',
        )

        return
      }
    }

    setActionMessage('')

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id
          ? { ...item, purchased }
          : item,
      ),
    )
  }

  /* ========================================
     UPDATE QUANTITY
     ======================================== */

  function updateQuantity(
    id: string,
    quantity: number,
  ) {
    if (
      !isValidShoppingQuantity(quantity)
    ) {
      return
    }

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id && !item.purchased
          ? {
              ...item,
              quantity,
            }
          : item,
      ),
    )
  }

  /* ========================================
     EDIT ITEM
     ======================================== */

  function editItem(
    id: string,
    changes: ShoppingItemChanges,
  ): string | void {
    const target = items.find(
      (item) => item.id === id,
    )

    if (!target || target.purchased) {
      return 'El artículo no se puede editar.'
    }

    const isLinked =
      Boolean(target.productId) ||
      Boolean(target.homeProductId)

    const name = isLinked
      ? target.name
      : changes.name.trim()

    const unit = isLinked
      ? target.unit
      : changes.unit.trim()

    if (
      !name ||
      !unit ||
      !isValidShoppingQuantity(changes.quantity)
    ) {
      return 'Revisa los datos del artículo.'
    }

    const candidate: NewShoppingItem = {
      ...target,
      name,
      unit,
      quantity: changes.quantity,
    }

    const duplicate =
      findShoppingDuplicate(
        items,
        candidate,
        id,
      )

    if (duplicate) {
      return (
        'Ya existe un artículo pendiente ' +
        'con ese nombre o producto y unidad.'
      )
    }

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id && !item.purchased
          ? {
              ...item,
              name,
              unit,
              quantity: changes.quantity,
            }
          : item,
      ),
    )
  }

  /* ========================================
     REMOVE ITEM
     ======================================== */

  function removeItem(id: string) {
    setItems((currentItems) =>
      currentItems.filter(
        (item) => item.id !== id,
      ),
    )

    setActionMessage('')
  }

  /* ========================================
     RESET TEMPORARY DEMO
     ======================================== */

  function resetDemo() {
    setItems(
      shoppingMock.map((item) => ({
        ...item,
      })),
    )

    setDemoVersion(
      (current) => current + 1,
    )

    setActionMessage('')
    clearFilters()
  }

  /* ========================================
     PAGE CONTENT
     ======================================== */

  return (
    <section className="shopping-page">

      {/* PAGE HEADER */}

      <PageHeader
        eyebrow="Organiza tus compras"
        title="Lista de la compra"
        description="Cada pequeño gesto cuenta."
      />

      {/* SHOPPING SUMMARY */}

      <ShoppingSummary
        totalItems={counts.total}
        completedItems={counts.completed}
        homeName="Mi hogar"
      />

      {/* SMART ADD SHOPPING ITEM */}

      <AddShoppingItem
        key={`add-${demoVersion}`}
        products={shoppingCatalogMock}
        items={items}
        onAdd={addItem}
      />

      {/* SHOPPING FILTERS */}

      <ShoppingFilters
        key={`filters-${demoVersion}`}
        filters={filters}
        counts={counts}
        categories={categories}
        visibleCount={visibleItems.length}
        onChange={setFilters}
      />

      {/* ACTION FEEDBACK */}

      {actionMessage && (
        <Card variant="outline" padding="md">
          <p role="status">
            {actionMessage}
          </p>
        </Card>
      )}

      {/* EMPTY SHOPPING LIST */}

      {counts.total === 0 ? (
        <Card
          padding="lg"
          className="shopping-page__empty"
        >
          <div className="shopping-page__empty-icon">
            <ShoppingBasket
              size={32}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </div>

          <h2>Tu lista está vacía</h2>

          <p>
            Añade un producto desde tu despensa,
            catálogo o como artículo libre.
          </p>
        </Card>
      ) : visibleItems.length === 0 ? (
        /* NO FILTER RESULTS */

        <Card
          padding="lg"
          className="shopping-page__empty"
        >
          <div className="shopping-page__empty-icon">
            <SearchX
              size={32}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </div>

          <h2>No encontramos artículos</h2>

          <p>
            Prueba con otro nombre o cambia los
            filtros para encontrar lo que necesitas.
          </p>

          <Button
            type="button"
            variant="secondary"
            onClick={clearFilters}
          >
            Limpiar filtros
          </Button>
        </Card>
      ) : (
        /* SHOPPING GROUPS */

        groups.map((group) => {
          const GroupIcon = group.icon

          const headingId =
            `shopping-group-${group.id}`

          if (
            activeFilterCount > 0 &&
            group.items.length === 0
          ) {
            return null
          }

          return (
            <section
              key={group.id}
              className="shopping-page__group"
              aria-labelledby={headingId}
            >
              <header className="shopping-page__group-header">
                <div className="shopping-page__group-heading">
                  <GroupIcon
                    size={21}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <h2 id={headingId}>
                    {group.title}
                  </h2>

                  <span className="shopping-page__group-count">
                    {group.items.length}
                  </span>
                </div>
              </header>

              {group.items.length === 0 ? (
                <Card className="shopping-page__empty">
                  <GroupIcon
                    size={28}
                    aria-hidden="true"
                  />

                  <p>{group.emptyText}</p>
                </Card>
              ) : (
                <ul className="shopping-page__items">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <ShoppingItem
                        item={item}
                        onToggle={toggleItem}
                        onQuantityChange={updateQuantity}
                        onEdit={editItem}
                        onRemove={removeItem}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })
      )}

      {/* DEMO FOOTER */}

      <footer className="shopping-page__footer">
        <div className="shopping-page__shared">
          <Users
            size={18}
            aria-hidden="true"
          />

          <span>
            Lista de tu hogar · Modo demostración
          </span>
        </div>

        <Button
          type="button"
          variant="secondary"
          leftIcon={<RefreshCw size={17} />}
          onClick={resetDemo}
        >
          Restablecer demostración
        </Button>
      </footer>

    </section>
  )
}
