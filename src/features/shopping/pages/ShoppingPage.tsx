
import {
  RefreshCw,
  Users,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'

import { ShoppingSummary } from '../components/ShoppingSummary'
import { ShoppingFilters } from '../components/ShoppingFilters'
import { AddShoppingItem } from '../components/AddShoppingItem'
import { ShoppingList } from '../components/ShoppingList'

import { useShoppingList } from '../hooks'

import { shoppingMock } from '../mocks/shopping.mock'
import { shoppingCatalogMock } from '../mocks/shoppingCatalog.mock'

import './ShoppingPage.css'

/* ========================================
   SHOPPING PAGE
   ======================================== */

export function ShoppingPage() {

  /* ========================================
     SHOPPING LIST STATE
     ======================================== */

  const {
    items,
    products,
    visibleItems,
    counts,
    categories,
    filters,
    actionMessage,
    demoVersion,

    setFilters,
    clearFilters,
    addItem,
    toggleItem,
    updateQuantity,
    editItem,
    removeItem,
    resetDemo,
  } = useShoppingList({
    initialItems: shoppingMock,
    products: shoppingCatalogMock,
  })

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
        products={products}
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
        <Card
          variant="outline"
          padding="md"
          className="shopping-page__feedback"
        >
          <p role="status">
            {actionMessage}
          </p>
        </Card>
      )}

      {/* SHOPPING LIST */}

      <ShoppingList
        key={`list-${demoVersion}`}
        items={visibleItems}
        totalCount={counts.total}
        filters={filters}
        onToggle={toggleItem}
        onQuantityChange={updateQuantity}
        onEdit={editItem}
        onRemove={removeItem}
        onClearFilters={clearFilters}
      />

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
