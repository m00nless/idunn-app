
import { useState } from 'react'

import {
  CircleCheck,
  RefreshCw,
  ShoppingBasket,
  ShoppingCart,
  Users,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'

import { ShoppingItem } from '../components/ShoppingItem'
import { ShoppingSummary } from '../components/ShoppingSummary'

import { shoppingMock } from '../mocks/shopping.mock'

import type {
  ShoppingItemChanges,
  ShoppingItemData,
} from '../types/shopping.types'

import './ShoppingPage.css'

/* ========================================
   SHOPPING PAGE
   ======================================== */

export function ShoppingPage() {
  const [items, setItems] =
    useState<ShoppingItemData[]>(shoppingMock)

  const pendingItems = items.filter(
    (item) => !item.purchased,
  )

  const purchasedItems = items.filter(
    (item) => item.purchased,
  )

  const totalCount = items.length

  const pendingCount = pendingItems.length

  const purchasedCount = purchasedItems.length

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
     RESET TEMPORARY DEMO
     ======================================== */

  function resetDemo() {
    setItems(
      shoppingMock.map((item) => ({
        ...item,
      })),
    )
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

      {/* SHOPPING SUMMARY PREMIUM */}

      <ShoppingSummary
        totalItems={totalCount}
        completedItems={purchasedCount}
        homeName="Mi hogar"
      />

      {/* PENDING ITEMS */}

      <section
        className="shopping-page__group"
        aria-labelledby="shopping-pending-title"
      >
        <header className="shopping-page__group-header">

          <div className="shopping-page__group-heading">

            <ShoppingCart
              size={21}
              aria-hidden="true"
            />

            <h2 id="shopping-pending-title">
              Por comprar
            </h2>

            <span className="shopping-page__group-count">
              {pendingCount}
            </span>

          </div>

        </header>

        {pendingItems.length === 0 ? (

          <Card className="shopping-page__empty">

            {totalCount === 0 ? (
              <ShoppingBasket
                size={32}
                aria-hidden="true"
              />
            ) : (
              <CircleCheck
                size={32}
                aria-hidden="true"
              />
            )}

            <h3>
              {totalCount === 0
                ? 'Tu lista está vacía'
                : 'Todo en equilibrio'}
            </h3>

            <p>
              No tienes productos pendientes.
            </p>

          </Card>

        ) : (

          <ul className="shopping-page__items">

            {pendingItems.map((item) => (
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

      {/* PURCHASED ITEMS */}

      <section
        className="shopping-page__group"
        aria-labelledby="shopping-purchased-title"
      >
        <header className="shopping-page__group-header">

          <div className="shopping-page__group-heading">

            <CircleCheck
              size={21}
              aria-hidden="true"
            />

            <h2 id="shopping-purchased-title">
              Comprados
            </h2>

            <span className="shopping-page__group-count">
              {purchasedCount}
            </span>

          </div>

        </header>

        {purchasedItems.length === 0 ? (

          <Card className="shopping-page__empty">

            <ShoppingBasket
              size={28}
              aria-hidden="true"
            />

            <p>
              Todavía no hay productos comprados.
            </p>

          </Card>

        ) : (

          <ul className="shopping-page__items">

            {purchasedItems.map((item) => (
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
