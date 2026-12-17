import { useState } from 'react'

import {
  RefreshCw,
  Users,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'
import { ResetDemoDialog } from '../../../shared/components/ResetDemoDialog'

import { ShoppingSummary } from '../components/ShoppingSummary'
import { ShoppingFilters } from '../components/ShoppingFilters'
import { AddShoppingItem } from '../components/AddShoppingItem'
import { ShoppingList } from '../components/ShoppingList'
import { RestockSuggestions } from '../components/RestockSuggestions'

import { useShoppingList } from '../hooks'

import './ShoppingPage.css'

/* ========================================
   SHOPPING PAGE - FOREST PREMIUM V3

   Shared home data integration.
   ======================================== */

export function ShoppingPage() {
  /* ========================================
     SHOPPING LIST STATE
     ======================================== */

  const {
    items,
    products,
    restockItems,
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
  } = useShoppingList()

  /* ========================================
     RESET CONFIRMATION STATE
     ======================================== */

  const [
    resetDialogOpen,
    setResetDialogOpen,
  ] = useState(false)

  const [
    resetDialogDemoVersion,
    setResetDialogDemoVersion,
  ] = useState(demoVersion)

  /* ========================================
     SYNCHRONIZE EXTERNAL RESET
     ======================================== */

  if (
    resetDialogDemoVersion !== demoVersion
  ) {
    setResetDialogDemoVersion(
      demoVersion,
    )

    setResetDialogOpen(false)
  }

  /* ========================================
     RESET DIALOG ACTIONS
     ======================================== */

  function openResetDialog() {
    setResetDialogOpen(true)
  }

  function closeResetDialog() {
    setResetDialogOpen(false)
  }

  function handleConfirmReset() {
    if (
      !resetDialogOpen ||
      resetDialogDemoVersion !== demoVersion
    ) {
      return
    }

    resetDemo()

    setResetDialogOpen(false)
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

          {/* SMART PRODUCT SEARCH */}

          <AddShoppingItem
            key={`add-${demoVersion}`}
            products={products}
            items={items}
            restockItems={restockItems}
            onAdd={addItem}
          />

          {/* RESTOCK SUGGESTIONS */}

          <RestockSuggestions
            key={`restock-${demoVersion}`}
            products={products}
            items={restockItems}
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
          onClick={openResetDialog}
        >
          Restablecer demostración
        </Button>

      </footer>

      {/* SHARED RESET CONFIRMATION */}

      {resetDialogOpen && (
        <ResetDemoDialog
          open={resetDialogOpen}
          onConfirm={handleConfirmReset}
          onClose={closeResetDialog}
        />
      )}

    </section>
  )
}