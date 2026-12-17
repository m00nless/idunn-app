
import {
  useMemo,
  useState,
} from 'react'

import {
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  HomeMutationMetadata,
  HomeMutationResult,
} from '../../../app/providers/HomeDataProvider'

import type {
  InventoryFilterValues,
  InventoryItemData,
  InventoryItemChanges,
  NewInventoryProduct,
  InventoryLocationFilter,
  StockAdjustment,
} from '../types/inventory.types'

import {
  DEFAULT_INVENTORY_FILTERS,
} from '../constants/inventory.constants'

import {
  filterInventoryItems,
  getInventoryCounts,
  getInventoryActiveFilterCount,
} from '../utils/inventory.utils'

import {
  selectInventoryItems,
  selectInventoryCatalog,
  selectInventoryCategories,
  selectInventoryMovements,
} from '../utils/inventory.selectors'

/* =========================================
   IDUNN - INVENTORY HOOK
   SHARED HOME STATE
   ========================================= */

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

/* =========================================
   LOCAL INTERFACE STATE
   ========================================= */

interface InventoryInterfaceState {
  error: string | null
  dialog: InventoryDialog
}

function createInterfaceState():
  InventoryInterfaceState {
  return {
    error: null,
    dialog: null,
  }
}

/* =========================================
   DEFAULT FILTERS
   ========================================= */

function createDefaultFilters():
  InventoryFilterValues {
  return {
    ...DEFAULT_INVENTORY_FILTERS,

    category: {
      kind: 'all',
    },
  }
}

/* =========================================
   MUTATION METADATA
   ========================================= */

function createMutationMetadata():
  HomeMutationMetadata {
  return {
    timestamp: new Date().toISOString(),

    userId: null,
  }
}

/* =========================================
   INVENTORY HOOK
   ========================================= */

export function useInventory() {

  /* =======================================
     SHARED HOME STATE
     ======================================= */

  const {
    state,
    executeAction,
    resetDemo: resetHomeDemo,
  } = useHomeData()

  const demoHomeId = state.homeId

  const demoVersion = state.demoVersion

  /* =======================================
     LOCAL INTERFACE STATE
     ======================================= */

  const [
    interfaceState,
    setInterfaceState,
  ] = useState<InventoryInterfaceState>(
    createInterfaceState,
  )

  /* =======================================
     LOCAL FILTERS
     ======================================= */

  const [
    filters,
    setFilters,
  ] = useState<InventoryFilterValues>(
    createDefaultFilters,
  )

  /* =======================================
     DEMONSTRATION VERSION SYNCHRONIZATION
     ======================================= */

  const [
    interfaceDemoVersion,
    setInterfaceDemoVersion,
  ] = useState(demoVersion)

  const hasDemoVersionChanged =
    interfaceDemoVersion !== demoVersion

  if (hasDemoVersionChanged) {
    setInterfaceDemoVersion(demoVersion)

    setInterfaceState(
      createInterfaceState(),
    )

    setFilters(
      createDefaultFilters(),
    )
  }

  const {
    error,
    dialog,
  } = interfaceState

  /* =======================================
     INVENTORY SELECTORS
     ======================================= */

  const items = useMemo(
    () => selectInventoryItems(state),

    [state],
  )

  const movements = useMemo(
    () => selectInventoryMovements(state),

    [state],
  )

  const categories = useMemo(
    () => selectInventoryCategories(state),

    [state],
  )

  const catalog = useMemo(
    () => selectInventoryCatalog(state),

    [state],
  )

  /* =======================================
     SELECTED PRODUCT
     ======================================= */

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

  /* =======================================
     ORPHANED DIALOG PROTECTION
     ======================================= */

  if (
    !hasDemoVersionChanged &&
    dialogItemId !== null &&
    !selectedItem
  ) {
    setInterfaceState({
      error:
        'El producto seleccionado ya no está disponible en la despensa.',

      dialog: null,
    })
  }

  /* =======================================
     DERIVED DATA
     ======================================= */

  const counts = useMemo(
    () => getInventoryCounts(items),

    [items],
  )

  const visibleItems = useMemo(
    () => filterInventoryItems(
      items,
      filters,
    ),

    [items, filters],
  )

  const locationItems = useMemo(
    () => filterInventoryItems(
      items,
      {
        ...createDefaultFilters(),

        location: filters.location,
      },
    ),

    [items, filters.location],
  )

  const hasActiveFilters =
    getInventoryActiveFilterCount(filters) > 0

  /* =======================================
     FILTER ACTIONS
     ======================================= */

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

  /* =======================================
     INTERFACE FEEDBACK
     ======================================= */

  function setError(
    message: string,
    closeActiveDialog = false,
  ) {
    setInterfaceState((current) => ({
      ...current,

      error: message,

      dialog: closeActiveDialog
        ? null
        : current.dialog,
    }))
  }

  function clearError() {
    setInterfaceState((current) => ({
      ...current,

      error: null,
    }))
  }

  /* =======================================
     DIALOG ACTIONS
     ======================================= */

  function openAddDialog() {
    setInterfaceState({
      error: null,

      dialog: {
        kind: 'add',
      },
    })
  }

  function openProductDialog(
    kind: 'movement' | 'edit' | 'history',
    itemId: string,
  ) {
    const item = items.find(
      (entry) =>
        entry.id === itemId &&
        entry.homeId === demoHomeId,
    )

    if (
      !item ||
      (
        kind !== 'history' &&
        item.product.archivedAt !== null
      )
    ) {
      setError(
        'El producto no está disponible para esta operación.',
      )

      return
    }

    setInterfaceState({
      error: null,

      dialog: {
        kind,
        itemId: item.id,
      },
    })
  }

  function openMovementDialog(
    item: InventoryItemData,
  ) {
    openProductDialog(
      'movement',
      item.id,
    )
  }

  function openEditDialog(
    item: InventoryItemData,
  ) {
    openProductDialog(
      'edit',
      item.id,
    )
  }

  function openHistoryDialog(
    item: InventoryItemData,
  ) {
    openProductDialog(
      'history',
      item.id,
    )
  }

  function closeDialog() {
    setInterfaceState(
      createInterfaceState(),
    )
  }

  /* =======================================
     MUTATION RESULT HANDLING
     ======================================= */

  function handleMutationResult(
    result: HomeMutationResult,
    closeDialogOnSuccess = false,
  ): boolean {

    if (result.status === 'error') {
      setError(
        result.message,

        result.code === 'INVENTORY_NOT_FOUND',
      )

      return false
    }

    if (result.status === 'duplicate') {
      setError(
        'No se ha podido completar la operación porque existe un elemento duplicado.',
      )

      return false
    }

    if (closeDialogOnSuccess) {
      closeDialog()
    } else {
      clearError()
    }

    return true
  }

  /* =======================================
     ADD INVENTORY PRODUCT
     ======================================= */

  function handleAddProduct(
    values: NewInventoryProduct,
  ) {
    if (dialog?.kind !== 'add') {
      return
    }

    const result = executeAction({
      type: 'inventory/add',

      payload: {
        values,

        homeProductId: crypto.randomUUID(),

        movementId: crypto.randomUUID(),

        metadata: createMutationMetadata(),
      },
    })

    handleMutationResult(
      result,
      true,
    )
  }

  /* =======================================
     EDIT INVENTORY PRODUCT
     ======================================= */

  function handleEditProduct(
    changes: InventoryItemChanges,
  ) {
    if (dialog?.kind !== 'edit') {
      return
    }

    const result = executeAction({
      type: 'inventory/edit',

      payload: {
        homeProductId: dialog.itemId,

        changes,

        metadata: createMutationMetadata(),
      },
    })

    handleMutationResult(
      result,
      true,
    )
  }

  /* =======================================
     STOCK ADJUSTMENTS
     ======================================= */

  function registerStockAdjustment(
    adjustment: StockAdjustment,
    closeDialogOnSuccess = false,
  ) {
    if (
      closeDialogOnSuccess &&
      (
        dialog?.kind !== 'movement' ||
        dialog.itemId !==
          adjustment.homeProductId
      )
    ) {
      return
    }

    const result = executeAction({
      type: 'inventory/adjust-stock',

      payload: {
        adjustment,

        movementId: crypto.randomUUID(),

        metadata: createMutationMetadata(),
      },
    })

    handleMutationResult(
      result,

      closeDialogOnSuccess,
    )
  }

  function handleAdjustStock(
    adjustment: StockAdjustment,
  ) {
    registerStockAdjustment(
      adjustment,
    )
  }

  function handleStockMovementSubmit(
    adjustment: StockAdjustment,
  ) {
    registerStockAdjustment(
      adjustment,

      true,
    )
  }

  /* =======================================
     RESET DEMONSTRATION
     ======================================= */

  function resetDemo() {
    const result = resetHomeDemo()

    handleMutationResult(
      result,

      true,
    )
  }

  /* =======================================
     PUBLIC HOOK CONTRACT
     ======================================= */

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

    categories,

    catalog,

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
