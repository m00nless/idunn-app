
import { useState } from 'react'

import {
  PackageOpen,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'

import { InventorySummary } from '../components/InventorySummary'
import { LocationSelector } from '../components/LocationSelector'
import { InventoryItem } from '../components/InventoryItem'

import type {
  InventoryFilterValues,
  InventoryItemData,
  InventoryLocationFilter,
  StockAdjustment,
  StockMovement,
} from '../types/inventory.types'

import {
  DEFAULT_INVENTORY_FILTERS,
} from '../constants/inventory.constants'

import {
  inventoryMock,
  stockMovementsMock,
} from '../mocks/inventory.mock'

import {
  calculateStockAdjustment,
  filterInventoryItems,
  getInventoryCounts,
} from '../utils/inventory.utils'

import './InventoryPage.css'

/* ========================================
   TEMPORARY INVENTORY STATE

   Will be extracted to useInventory.
   ======================================== */

interface InventoryDemoState {
  items: InventoryItemData[]

  movements: StockMovement[]

  error: string | null
}

/* ========================================
   INITIAL DEMO STATE
   ======================================== */

function createDemoState():
  InventoryDemoState {
  return {
    items: inventoryMock.map(
      (item) => ({
        ...item,
        product: {
          ...item.product,
        },
      }),
    ),

    movements: stockMovementsMock.map(
      (movement) => ({
        ...movement,
      }),
    ),

    error: null,
  }
}

/* ========================================
   INVENTORY PAGE
   FOREST PREMIUM
   ======================================== */

export function InventoryPage() {
  /* ========================================
     INVENTORY DEMO STATE
     ======================================== */

  const [demo, setDemo] =
    useState<InventoryDemoState>(
      createDemoState,
    )

  const { items, error } = demo

  /* ========================================
     INVENTORY FILTERS
     ======================================== */

  const [filters, setFilters] =
    useState<InventoryFilterValues>({
      ...DEFAULT_INVENTORY_FILTERS,
    })

  /* ========================================
     GLOBAL COUNTS
     ======================================== */

  const counts =
    getInventoryCounts(items)

  /* ========================================
     FILTERED ITEMS
     ======================================== */

  const visibleItems =
    filterInventoryItems(
      items,
      filters,
    )

  /* ========================================
     LOCATION CHANGE
     ======================================== */

  function handleLocationChange(
    location: InventoryLocationFilter,
  ) {
    setFilters((currentFilters) => ({
      ...currentFilters,
      location,
    }))
  }

  /* ========================================
     STOCK ADJUSTMENT

     Temporary local simulation.
     ======================================== */

  function handleAdjustStock(
    adjustment: StockAdjustment,
  ) {
    const movementId =
      crypto.randomUUID()

    const timestamp =
      new Date().toISOString()

    setDemo((current) => {
      const item = current.items.find(
        (entry) =>
          entry.id ===
            adjustment.homeProductId,
      )

      if (!item) {
        return {
          ...current,

          error:
            'El producto ya no está disponible.',
        }
      }

      if (item.product.archivedAt !== null) {
        return {
          ...current,

          error:
            'No se puede modificar un producto archivado.',
        }
      }

      const result =
        calculateStockAdjustment(
          item,
          adjustment,
        )

      if (result.status === 'error') {
        return {
          ...current,
          error: result.message,
        }
      }

      /* Register a simulated movement */

      const movement: StockMovement = {
        id: movementId,

        homeProductId: item.id,

        delta: adjustment.delta,

        stockAfter: result.stockAfter,

        reason: adjustment.reason,

        userId: null,

        createdAt: timestamp,
      }

      /* Update stock and history together */

      return {
        items: current.items.map(
          (entry) =>
            entry.id === item.id
              ? {
                  ...entry,

                  stock:
                    result.stockAfter,

                  updatedAt:
                    timestamp,
                }
              : entry,
        ),

        movements: [
          movement,
          ...current.movements,
        ],

        error: null,
      }
    })
  }

  /* ========================================
     RESET DEMONSTRATION
     ======================================== */

  function resetDemo() {
    setDemo(createDemoState())

    setFilters({
      ...DEFAULT_INVENTORY_FILTERS,
    })
  }

  /* ========================================
     PAGE CONTENT
     ======================================== */

  return (
    <section className="inventory-page">

      {/* PAGE HEADER */}

      <PageHeader
        eyebrow="Cuida lo que tienes"
        title="Mi despensa"
        description="Todo en su lugar, todo en equilibrio."
      />

      {/* GLOBAL INVENTORY SUMMARY */}

      <InventorySummary
        counts={counts}
        homeName="Mi hogar"
      />

      {/* LOCATION SELECTOR */}

      <LocationSelector
        items={items}
        value={filters.location}
        onChange={handleLocationChange}
      />

      {/* INVENTORY FEEDBACK */}

      {error && (
        <Card
          variant="outline"
          padding="md"
          className="inventory-page__feedback"
        >
          <p role="alert">
            {error}
          </p>
        </Card>
      )}

      {/* TEMPORARY INVENTORY LIST */}

      <section
        className="inventory-page__results"
        aria-label="Productos de la ubicación seleccionada"
      >

        <header className="inventory-page__results-header">

          <h2>Mis productos</h2>

          <p
            className="inventory-page__results-count"
            role="status"
            aria-atomic="true"
          >
            {visibleItems.length} de {items.length}
            {' '}productos
          </p>

        </header>

        {visibleItems.length > 0 ? (
          <ul className="inventory-page__products">

            {visibleItems.map((item) => (
              <li key={item.id}>

                <InventoryItem
                  item={item}
                  onAdjustStock={
                    handleAdjustStock
                  }
                />

              </li>
            ))}

          </ul>
        ) : (
          <Card
            padding="lg"
            className="inventory-page__empty"
          >

            <div
              className="inventory-page__empty-icon"
              aria-hidden="true"
            >
              <PackageOpen
                size={30}
                strokeWidth={1.8}
              />
            </div>

            <h3>
              Este espacio está vacío
            </h3>

            <p>
              Todavía no tienes productos
              en esta ubicación.
            </p>

            {filters.location !== 'all' && (
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  handleLocationChange('all')
                }
              >
                Ver todos los productos
              </Button>
            )}

          </Card>
        )}

      </section>

      {/* DEMONSTRATION FOOTER */}

      <footer className="inventory-page__footer">

        <p>
          Inventario del hogar · Modo demostración
        </p>

        <Button
          type="button"
          variant="secondary"
          onClick={resetDemo}
        >
          Restablecer demostración
        </Button>

      </footer>

    </section>
  )
}
