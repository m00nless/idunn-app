
import { useState } from 'react'

import {
  ArrowDownUp,
  PackageOpen,
  RefreshCw,
  SearchX,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'
import { Dialog } from '../../../shared/components/Dialog'

import { InventorySummary } from '../components/InventorySummary'
import { LocationSelector } from '../components/LocationSelector'
import { InventoryFilters } from '../components/InventoryFilters'
import { InventoryItem } from '../components/InventoryItem'
import { StockMovementForm } from '../components/StockMovementForm'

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
  inventoryCategoriesMock,
  stockMovementsMock,
} from '../mocks/inventory.mock'

import {
  calculateStockAdjustment,
  filterInventoryItems,
  getInventoryCounts,
  getInventoryActiveFilterCount,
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

  movementProductId: string | null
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

    movementProductId: null,
  }
}

/* ========================================
   DEFAULT FILTERS
   ======================================== */

function createDefaultFilters():
  InventoryFilterValues {
  return {
    ...DEFAULT_INVENTORY_FILTERS,

    category: {
      kind: 'all',
    },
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

  const {
    items,
    error,
    movementProductId,
  } = demo

  /* ========================================
     INVENTORY FILTERS
     ======================================== */

  const [filters, setFilters] =
    useState<InventoryFilterValues>(
      createDefaultFilters,
    )

  /* ========================================
     SELECTED PRODUCT

     Resolve from current inventory,
     never from a stale product snapshot.
     ======================================== */

  const movementProduct =
    movementProductId === null
      ? undefined
      : items.find(
          (item) =>
            item.id ===
            movementProductId,
        )

  /* ========================================
     GLOBAL COUNTS
     ======================================== */

  const counts =
    getInventoryCounts(items)

  /* ========================================
     FILTERED INVENTORY
     ======================================== */

  const visibleItems =
    filterInventoryItems(
      items,
      filters,
    )

  const locationItems =
    filterInventoryItems(items, {
      ...createDefaultFilters(),

      location: filters.location,
    })

  const activeFilterCount =
    getInventoryActiveFilterCount(
      filters,
    )

  const hasActiveFilters =
    activeFilterCount > 0

  /* ========================================
     EMPTY STATE
     ======================================== */

  const isInventoryEmpty =
    items.length === 0

  const isLocationEmpty =
    !isInventoryEmpty &&
    filters.location !== 'all' &&
    locationItems.length === 0

  const EmptyIcon =
    isInventoryEmpty ||
    isLocationEmpty
      ? PackageOpen
      : SearchX

  const emptyTitle =
    isInventoryEmpty
      ? 'Tu despensa está vacía'
      : isLocationEmpty
        ? 'Este espacio está vacío'
        : 'No encontramos productos'

  const emptyDescription =
    isInventoryEmpty
      ? 'Cuando añadas productos, aparecerán aquí.'
      : isLocationEmpty
        ? 'Todavía no tienes productos en esta ubicación.'
        : 'Prueba con otros filtros o términos de búsqueda.'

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
     FILTER CHANGE
     ======================================== */

  function handleFiltersChange(
    nextFilters: InventoryFilterValues,
  ) {
    setFilters(nextFilters)
  }

  /* ========================================
     CLEAR FILTERS
     ======================================== */

  function clearFilters() {
    setFilters(createDefaultFilters())
  }

  /* ========================================
     OPEN MOVEMENT DIALOG
     ======================================== */

  function openMovementDialog(
    item: InventoryItemData,
  ) {
    setDemo((current) => {
      const currentItem =
        current.items.find(
          (entry) =>
            entry.id === item.id,
        )

      if (
        !currentItem ||
        currentItem.product.archivedAt !== null
      ) {
        return {
          ...current,

          error:
            'El producto no está disponible para movimientos.',
        }
      }

      return {
        ...current,

        error: null,

        movementProductId:
          currentItem.id,
      }
    })
  }

  /* ========================================
     CLOSE MOVEMENT DIALOG
     ======================================== */

  function closeMovementDialog() {
    setDemo((current) => ({
      ...current,

      error: null,

      movementProductId: null,
    }))
  }

  /* ========================================
     REGISTER STOCK ADJUSTMENT

     Shared operation for quick controls
     and advanced movement form.
     ======================================== */

  function registerStockAdjustment(
    adjustment: StockAdjustment,

    closeDialogOnSuccess = false,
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

      if (
        closeDialogOnSuccess &&
        current.movementProductId !==
          adjustment.homeProductId
      ) {
        return current
      }

      if (!item) {
        return {
          ...current,

          error:
            'El producto ya no está disponible.',

          movementProductId: null,
        }
      }

      if (item.product.archivedAt !== null) {
        return {
          ...current,

          error:
            'No se puede modificar un producto archivado.',
        }
      }

      /* Validate movement semantics */

      if (
        (
          adjustment.reason === 'purchase' &&
          adjustment.delta <= 0
        ) ||
        (
          adjustment.reason === 'consumption' &&
          adjustment.delta >= 0
        )
      ) {
        return {
          ...current,

          error:
            'El motivo no corresponde al tipo de movimiento.',
        }
      }

      /* Validate against latest stock */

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

      /* Create simulated history entry */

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
        ...current,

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

        movementProductId:
          closeDialogOnSuccess
            ? null
            : current.movementProductId,
      }
    })
  }

  /* ========================================
     QUICK STOCK ADJUSTMENT
     ======================================== */

  function handleAdjustStock(
    adjustment: StockAdjustment,
  ) {
    registerStockAdjustment(
      adjustment,
    )
  }

  /* ========================================
     ADVANCED STOCK MOVEMENT
     ======================================== */

  function handleStockMovementSubmit(
    adjustment: StockAdjustment,
  ) {
    registerStockAdjustment(
      adjustment,
      true,
    )
  }

  /* ========================================
     RESET DEMONSTRATION
     ======================================== */

  function resetDemo() {
    setDemo(createDemoState())

    clearFilters()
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

      {/* INVENTORY FILTERS */}

      <InventoryFilters
        items={items}
        categories={inventoryCategoriesMock}
        filters={filters}
        onChange={handleFiltersChange}
      />

      {/* INVENTORY FEEDBACK */}

      {error && !movementProduct && (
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
        aria-label="Productos de la despensa"
      >

        <header className="inventory-page__results-header">

          <h2>
            Mis productos
          </h2>

          <p className="inventory-page__results-count">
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
                  onStockMovement={
                    openMovementDialog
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
              <EmptyIcon
                size={30}
                strokeWidth={1.8}
              />
            </div>

            <h3>
              {emptyTitle}
            </h3>

            <p>
              {emptyDescription}
            </p>

            {!isInventoryEmpty &&
              hasActiveFilters && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={clearFilters}
                >
                  {isLocationEmpty
                    ? 'Ver todos los productos'
                    : 'Limpiar filtros'}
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
          leftIcon={
            <RefreshCw size={17} />
          }
          onClick={resetDemo}
        >
          Restablecer demostración
        </Button>

      </footer>

      {/* STOCK MOVEMENT DIALOG */}

      {movementProduct && (
        <Dialog
          open
          title="Registrar movimiento"
          description="Actualiza las existencias de tu despensa."
          icon={
            <ArrowDownUp
              strokeWidth={1.8}
            />
          }
          size="md"
          onClose={
            closeMovementDialog
          }
        >

          {error && (
            <p
              className="stock-movement-form__error"
              role="alert"
            >
              {error}
            </p>
          )}

          <StockMovementForm
            key={movementProduct.id}
            item={movementProduct}
            onSubmit={
              handleStockMovementSubmit
            }
            onCancel={
              closeMovementDialog
            }
          />

        </Dialog>
      )}

    </section>
  )
}
