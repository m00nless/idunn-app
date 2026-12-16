import { useState } from 'react'

import {
  ArrowDownUp,
  History,
  PackagePlus,
  RefreshCw,
  Settings2,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'
import { Dialog } from '../../../shared/components/Dialog'

import { InventorySummary } from '../components/InventorySummary'
import { LocationSelector } from '../components/LocationSelector'
import { InventoryFilters } from '../components/InventoryFilters'
import { InventoryList } from '../components/InventoryList'
import { StockMovementForm } from '../components/StockMovementForm'
import { StockHistory } from '../components/StockHistory'
import { EditInventoryProduct } from '../components/EditInventoryProduct'

import {
  AddInventoryProduct,
  isAvailableCatalogProduct,
} from '../components/AddInventoryProduct'

import type {
  AddInventoryProductValues,
} from '../components/AddInventoryProduct'

import type {
  InventoryFilterValues,
  InventoryItemData,
  InventoryItemChanges,
  InventoryLocationFilter,
  StorageLocation,
  StockAdjustment,
  StockMovement,
} from '../types/inventory.types'

import {
  DEFAULT_INVENTORY_FILTERS,
  STORAGE_LOCATION_OPTIONS,
} from '../constants/inventory.constants'

import {
  inventoryMock,
  inventoryCategoriesMock,
  stockMovementsMock,
} from '../mocks/inventory.mock'

import {
  inventoryCatalogMock,
} from '../mocks/inventoryCatalog.mock'

import {
  calculateStockAdjustment,
  filterInventoryItems,
  getInventoryCounts,
  getInventoryActiveFilterCount,
  isValidInventoryStock,
  findExistingInventoryProduct,
} from '../utils/inventory.utils'

import './InventoryPage.css'

/* =========================================
   DEMONSTRATION HOME
   ========================================= */

const demoHomeId =
  inventoryMock[0]?.homeId ?? 'demo'

/* =========================================
   TYPES
   ========================================= */

type InventoryDialog =
  | { kind: 'add' }
  | {
      kind: 'movement'
      itemId: string
    }
  | {
      kind: 'edit'
      itemId: string
    }
  | {
      kind: 'history'
      itemId: string
    }
  | null

interface InventoryDemoState {
  items: InventoryItemData[]
  movements: StockMovement[]
  error: string | null
  dialog: InventoryDialog
}

/* =========================================
   INITIAL STATE
   ========================================= */

function createDemoState(): InventoryDemoState {
  return {
    items: inventoryMock.map((item) => ({
      ...item,
      product: {
        ...item.product,
      },
    })),

    movements: stockMovementsMock.map(
      (movement) => ({
        ...movement,
      }),
    ),

    error: null,
    dialog: null,
  }
}

function createDefaultFilters(): InventoryFilterValues {
  return {
    ...DEFAULT_INVENTORY_FILTERS,
    category: {
      kind: 'all',
    },
  }
}

function isValidLocation(
  location: StorageLocation | null,
): boolean {
  return (
    location === null ||
    STORAGE_LOCATION_OPTIONS.includes(location)
  )
}

/* =========================================
   INVENTORY PAGE
   ========================================= */

export function InventoryPage() {
  const [demo, setDemo] =
    useState<InventoryDemoState>(createDemoState)

  const [demoVersion, setDemoVersion] =
    useState(0)

  const {
    items,
    movements,
    error,
    dialog,
  } = demo

  /* FILTERS */

  const [filters, setFilters] =
    useState<InventoryFilterValues>(
      createDefaultFilters,
    )

  /* SELECTED PRODUCT */

  const dialogItemId =
    dialog?.kind === 'movement' ||
    dialog?.kind === 'edit' ||
    dialog?.kind === 'history'
      ? dialog.itemId
      : null

  const selectedItem =
    dialogItemId === null
      ? undefined
      : items.find(
          (item) =>
            item.id === dialogItemId &&
            item.homeId === demoHomeId,
        )

  /* DERIVED DATA */

  const counts = getInventoryCounts(items)

  const visibleItems =
    filterInventoryItems(items, filters)

  const locationItems =
    filterInventoryItems(items, {
      ...createDefaultFilters(),
      location: filters.location,
    })

  const hasActiveFilters =
    getInventoryActiveFilterCount(filters) > 0

  /* =========================================
     FILTER ACTIONS
     ========================================= */

  function handleLocationChange(
    location: InventoryLocationFilter,
  ) {
    setFilters((current) => ({
      ...current,
      location,
    }))
  }

  function clearFilters() {
    setFilters(createDefaultFilters())
  }

  /* =========================================
     DIALOG ACTIONS
     ========================================= */

  function openAddDialog() {
    setDemo((current) => ({
      ...current,
      error: null,
      dialog: {
        kind: 'add',
      },
    }))
  }

  function openProductDialog(
    kind: 'movement' | 'edit' | 'history',
    itemId: string,
  ) {
    setDemo((current) => {
      const item = current.items.find(
        (entry) =>
          entry.id === itemId &&
          entry.homeId === demoHomeId,
      )

      if (
        !item ||
        (kind !== 'history' && item.product.archivedAt !== null)
      ) {
        return {
          ...current,
          error:
            'El producto no está disponible para esta operación.',
        }
      }

      return {
        ...current,
        error: null,
        dialog: {
          kind,
          itemId: item.id,
        },
      }
    })
  }

  function openMovementDialog(
    item: InventoryItemData,
  ) {
    openProductDialog('movement', item.id)
  }

  function openEditDialog(
    item: InventoryItemData,
  ) {
    openProductDialog('edit', item.id)
  }

  function openHistoryDialog(
    item: InventoryItemData,
  ) {
    openProductDialog('history', item.id)
  }

  function closeDialog() {
    setDemo((current) => ({
      ...current,
      error: null,
      dialog: null,
    }))
  }

  /* =========================================
     ADD INVENTORY PRODUCT
     ========================================= */

  function handleAddProduct(
    values: AddInventoryProductValues,
  ) {
    const itemId = crypto.randomUUID()
    const movementId = crypto.randomUUID()
    const timestamp = new Date().toISOString()

    setDemo((current) => {
      if (current.dialog?.kind !== 'add') {
        return current
      }

      const entry = inventoryCatalogMock.find(
        (candidate) =>
          candidate.product.id === values.productId,
      )

      if (
        !entry ||
        !isAvailableCatalogProduct(entry, demoHomeId)
      ) {
        return {
          ...current,
          error:
            'El producto no está disponible en el catálogo del hogar.',
        }
      }

      const existingProduct =
        findExistingInventoryProduct(
          current.items,
          demoHomeId,
          values.productId,
        )

      if (existingProduct) {
        return {
          ...current,
          error:
            'Este producto ya existe en tu despensa.',
        }
      }

      if (
        !isValidInventoryStock(values.stock) ||
        !isValidInventoryStock(values.minStock)
      ) {
        return {
          ...current,
          error:
            'Introduce cantidades enteras dentro de los límites permitidos.',
        }
      }

      if (!isValidLocation(values.location)) {
        return {
          ...current,
          error:
            'Selecciona una ubicación válida.',
        }
      }

      const newItem: InventoryItemData = {
        id: itemId,
        homeId: demoHomeId,
        productId: entry.product.id,

        product: {
          ...entry.product,
        },

        stock: values.stock,
        minStock: values.minStock,
        location: values.location,
        createdBy: null,
        updatedAt: timestamp,
        categoryName: entry.categoryName,
        icon: entry.icon,
      }

      const initialMovement: StockMovement | null =
        values.stock > 0
          ? {
              id: movementId,
              homeProductId: itemId,
              delta: values.stock,
              stockAfter: values.stock,
              reason: 'initial',
              userId: null,
              createdAt: timestamp,
            }
          : null

      return {
        ...current,

        items: [
          newItem,
          ...current.items,
        ],

        movements:
          initialMovement
            ? [
                initialMovement,
                ...current.movements,
              ]
            : current.movements,

        error: null,
        dialog: null,
      }
    })
  }

  /* =========================================
     EDIT INVENTORY PRODUCT
     ========================================= */

  function handleEditProduct(
    changes: InventoryItemChanges,
  ) {
    const timestamp = new Date().toISOString()

    setDemo((current) => {
      if (current.dialog?.kind !== 'edit') {
        return current
      }

      const itemId = current.dialog.itemId

      const item = current.items.find(
        (entry) =>
          entry.id === itemId &&
          entry.homeId === demoHomeId,
      )

      if (!item) {
        return {
          ...current,
          error: 'El producto ya no está disponible.',
          dialog: null,
        }
      }

      if (item.product.archivedAt !== null) {
        return {
          ...current,
          error:
            'No se puede modificar un producto archivado.',
        }
      }

      if (!isValidInventoryStock(changes.minStock)) {
        return {
          ...current,
          error: 'El stock mínimo no es válido.',
        }
      }

      if (!isValidLocation(changes.location)) {
        return {
          ...current,
          error:
            'La ubicación seleccionada no es válida.',
        }
      }

      const hasChanges =
        item.minStock !== changes.minStock ||
        item.location !== changes.location

      if (!hasChanges) {
        return {
          ...current,
          error: null,
          dialog: null,
        }
      }

      return {
        ...current,

        items: current.items.map(
          (entry) =>
            entry.id === itemId
              ? {
                  ...entry,
                  minStock: changes.minStock,
                  location: changes.location,
                  updatedAt: timestamp,
                }
              : entry,
        ),

        error: null,
        dialog: null,
      }
    })
  }

  /* =========================================
     STOCK ADJUSTMENTS
     ========================================= */

  function registerStockAdjustment(
    adjustment: StockAdjustment,
    closeDialogOnSuccess = false,
  ) {
    const movementId = crypto.randomUUID()
    const timestamp = new Date().toISOString()

    setDemo((current) => {
      if (
        closeDialogOnSuccess &&
        (
          current.dialog?.kind !== 'movement' ||
          current.dialog.itemId !==
            adjustment.homeProductId
        )
      ) {
        return current
      }

      const item = current.items.find(
        (entry) =>
          entry.id === adjustment.homeProductId &&
          entry.homeId === demoHomeId,
      )

      if (!item) {
        return {
          ...current,
          error: 'El producto ya no está disponible.',
          dialog: null,
        }
      }

      if (item.product.archivedAt !== null) {
        return {
          ...current,
          error:
            'No se puede modificar un producto archivado.',
        }
      }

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

      const result =
        calculateStockAdjustment(item, adjustment)

      if (result.status === 'error') {
        return {
          ...current,
          error: result.message,
        }
      }

      const movement: StockMovement = {
        id: movementId,
        homeProductId: item.id,
        delta: adjustment.delta,
        stockAfter: result.stockAfter,
        reason: adjustment.reason,
        userId: null,
        createdAt: timestamp,
      }

      return {
        ...current,

        items: current.items.map(
          (entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  stock: result.stockAfter,
                  updatedAt: timestamp,
                }
              : entry,
        ),

        movements: [
          movement,
          ...current.movements,
        ],

        error: null,

        dialog:
          closeDialogOnSuccess
            ? null
            : current.dialog,
      }
    })
  }

  function handleAdjustStock(
    adjustment: StockAdjustment,
  ) {
    registerStockAdjustment(adjustment)
  }

  function handleStockMovementSubmit(
    adjustment: StockAdjustment,
  ) {
    registerStockAdjustment(adjustment, true)
  }

  /* =========================================
     RESET DEMONSTRATION
     ========================================= */

  function resetDemo() {
    setDemo(createDemoState())
    clearFilters()
    setDemoVersion((current) => current + 1)
  }

  /* =========================================
     DIALOG ERROR
     ========================================= */

  const dialogError = error ? (
    <Card
      variant="outline"
      padding="sm"
      className="inventory-page__feedback"
    >
      <p role="alert">{error}</p>
    </Card>
  ) : null

  /* =========================================
     PAGE CONTENT
     ========================================= */

  return (
    <section className="inventory-page">

      {/* PAGE HEADER */}

      <PageHeader
        eyebrow="Cuida lo que tienes"
        title="Mi despensa"
        description="Todo en su lugar, todo en equilibrio."
        actions={
          <Button
            type="button"
            variant="primary"
            leftIcon={<PackagePlus size={20} />}
            onClick={openAddDialog}
          >
            Añadir producto
          </Button>
        }
      />

      {/* INVENTORY SUMMARY */}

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
        onChange={setFilters}
      />

      {/* PAGE ERROR */}

      {error && !dialog && (
        <Card
          variant="outline"
          padding="md"
          className="inventory-page__feedback"
        >
          <p role="alert">{error}</p>
        </Card>
      )}

      {/* INVENTORY LIST */}

      <InventoryList
        key={demoVersion}
        items={visibleItems}
        totalCount={items.length}
        locationCount={locationItems.length}
        hasLocationFilter={filters.location !== 'all'}
        hasActiveFilters={hasActiveFilters}
        onAddProduct={openAddDialog}
        onClearFilters={clearFilters}
        onAdjustStock={handleAdjustStock}
        onStockMovement={openMovementDialog}
        onEdit={openEditDialog}
        onHistory={openHistoryDialog}
      />

      {/* DEMONSTRATION FOOTER */}

      <footer className="inventory-page__footer">
        <p>
          Inventario del hogar · Modo demostración
        </p>

        <Button
          type="button"
          variant="secondary"
          leftIcon={<RefreshCw size={17} />}
          onClick={resetDemo}
        >
          Restablecer demostración
        </Button>
      </footer>

      {/* ADD PRODUCT DIALOG */}

      {dialog?.kind === 'add' && (
        <Dialog
          open
          title="Añadir a mi despensa"
          description="Organiza lo que tienes en casa."
          icon={<PackagePlus strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          {dialogError}

          <AddInventoryProduct
            products={inventoryCatalogMock}
            items={items}
            homeId={demoHomeId}
            onSubmit={handleAddProduct}
            onCancel={closeDialog}
          />
        </Dialog>
      )}

      {/* STOCK MOVEMENT DIALOG */}

      {dialog?.kind === 'movement' && selectedItem && (
        <Dialog
          open
          title="Registrar movimiento"
          description="Actualiza las existencias de tu despensa."
          icon={<ArrowDownUp strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          {dialogError}

          <StockMovementForm
            key={selectedItem.id}
            item={selectedItem}
            onSubmit={handleStockMovementSubmit}
            onCancel={closeDialog}
          />
        </Dialog>
      )}

      {/* EDIT PRODUCT DIALOG */}

      {dialog?.kind === 'edit' && selectedItem && (
        <Dialog
          open
          title="Configurar producto"
          description="Adapta las existencias a tu hogar."
          icon={<Settings2 strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          {dialogError}

          <EditInventoryProduct
            key={selectedItem.id}
            item={selectedItem}
            onSubmit={handleEditProduct}
            onCancel={closeDialog}
          />
        </Dialog>
      )}

      {/* STOCK HISTORY DIALOG */}

      {dialog?.kind === 'history' && selectedItem && (
        <Dialog
          open
          title="Historial de movimientos"
          description="Consulta las entradas y salidas de este producto."
          icon={<History strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          <StockHistory
            key={selectedItem.id}
            item={selectedItem}
            movements={movements}
            onClose={closeDialog}
          />
        </Dialog>
      )}

    </section>
  )
}
