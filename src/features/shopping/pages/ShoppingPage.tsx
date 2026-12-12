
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

import { shoppingMock } from '../mocks/shopping.mock'

import type {
  ShoppingItemChanges,
  ShoppingItemData,
  ShoppingFilterValues,
} from '../types/shopping.types'

import {
  DEFAULT_SHOPPING_FILTERS,
  filterShoppingItems,
  getShoppingCategories,
  getShoppingCounts,
  getActiveFilterCount,
} from '../utils/shopping.utils'

import './ShoppingPage.css'

/* ========================================
   SHOPPING PAGE
   ======================================== */

export function ShoppingPage() {
  const [items, setItems] =
    useState<ShoppingItemData[]>(shoppingMock)

  const [filters, setFilters] =
    useState<ShoppingFilterValues>({
      ...DEFAULT_SHOPPING_FILTERS,
    })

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
     TOGGLE PURCHASED
     ======================================== */

  function toggleItem(
    id: string,
    purchased: boolean,
  ) {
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
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    ) {
      return
    }

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id && !item.purchased
          ? { ...item, quantity }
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
  ) {
    const name = changes.name.trim()
    const unit = changes.unit.trim()

    if (
      !name ||
      !unit ||
      !Number.isSafeInteger(changes.quantity) ||
      changes.quantity < 1
    ) {
      return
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
  }

  /* ========================================
     FILTER ACTIONS
     ======================================== */

  function clearFilters() {
    setFilters({
      ...DEFAULT_SHOPPING_FILTERS,
    })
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

      {/* SHOPPING FILTERS */}

      <ShoppingFilters
        filters={filters}
        counts={counts}
        categories={categories}
        visibleCount={visibleItems.length}
        onChange={setFilters}
      />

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
            Todavía no tienes artículos en tu
            lista de la compra.
          </p>

          <Button
            type="button"
            variant="secondary"
            onClick={resetDemo}
          >
            Restablecer demostración
          </Button>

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
            Prueba con otro nombre o cambia
            los filtros para encontrar lo que
            necesitas.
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
