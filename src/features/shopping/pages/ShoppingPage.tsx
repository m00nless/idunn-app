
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
import { RestockSuggestions } from '../components/RestockSuggestions'

import { useShoppingList } from '../hooks'

import { shoppingMock } from '../mocks/shopping.mock'
import { shoppingCatalogMock } from '../mocks/shoppingCatalog.mock'

import './ShoppingPage.css'

/* ========================================
   SHOPPING PAGE - FOREST PREMIUM V3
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

      {/* GLOBAL SHOPPING SUMMARY */}

      <ShoppingSummary
        totalItems={counts.total}
        completedItems={counts.completed}
        homeName="Mi hogar"
      />

      {/* RESPONSIVE WORKSPACE */}

      <div className="shopping-page__workspace">

        {/* SHOPPING TOOLS */}

        <aside
          className="shopping-page__tools"
          aria-label="Añadir productos y sugerencias"
        >

          {/* SMART PRODUCT SEARCH */}

          <AddShoppingItem
            key={`add-${demoVersion}`}
            products={products}
            items={items}
            onAdd={addItem}
          />

          {/* RESTOCK SUGGESTIONS */}

          <RestockSuggestions
            key={`restock-${demoVersion}`}
            products={products}
            items={items}
            onAdd={addItem}
            maxItems={5}
          />

        </aside>

        {/* MAIN SHOPPING CONTENT */}

        <div className="shopping-page__list-column">

          {/* SEARCH AND FILTERS */}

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

          {/* SHOPPING ITEMS */}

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

        </div>

      </div>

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
