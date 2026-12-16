import { useState } from 'react'

import { isAvailableCatalogProduct } from '../utils/inventoryCatalog.utils'

import type {
  InventoryFilterValues,
  InventoryItemData,
  InventoryItemChanges,
  NewInventoryProduct,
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
   INVENTORY HOOK
   ========================================= */

export function useInventory() {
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
    values: NewInventoryProduct,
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

  return {
    demoHomeId,
    items,
    movements,
    error,
    dialog,
    demoVersion,
    filters,
    selectedItem,
    counts,
    visibleItems,
    locationItems,
    hasActiveFilters,
    categories: inventoryCategoriesMock,
    catalog: inventoryCatalogMock,
    setFilters,
    handleLocationChange,
    clearFilters,
    openAddDialog,
    openMovementDialog,
    openEditDialog,
    openHistoryDialog,
    closeDialog,
    handleAddProduct,
    handleEditProduct,
    handleAdjustStock,
    handleStockMovementSubmit,
    resetDemo,
  }
}
