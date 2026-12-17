import {
  useMemo,
  useState,
} from 'react'

import {
  useHomeData,
} from '../../../app/providers/HomeDataProvider'

import type {
  HomeMutationResult,
} from '../../../app/providers/HomeDataProvider'

import type {
  ShoppingItemData,
  ShoppingItemChanges,
  ShoppingFilterValues,
  ShoppingCatalogProduct,
  ShoppingCounts,
  NewShoppingItem,
  AddShoppingItemResult,
} from '../types/shopping.types'

import {
  DEFAULT_SHOPPING_FILTERS,
  filterShoppingItems,
  getShoppingCategories,
  getShoppingCounts,
  getActiveFilterCount,
} from '../utils/shopping.utils'

import {
  selectShoppingItems,
  selectShoppingCatalog,
  selectShoppingRestockItems,
  selectAppliedShoppingItemIds,
} from '../utils/shopping.selectors'

/* ========================================
   HOOK RESULT
   ======================================== */

export interface UseShoppingListResult {
  items: readonly ShoppingItemData[]

  products: readonly ShoppingCatalogProduct[]

  restockItems: readonly ShoppingItemData[]

  appliedItemIds: ReadonlySet<string>

  visibleItems: readonly ShoppingItemData[]

  counts: ShoppingCounts

  categories: string[]

  filters: ShoppingFilterValues

  activeFilterCount: number

  hasActiveFilters: boolean

  isEmpty: boolean

  isCompleted: boolean

  actionMessage: string

  demoVersion: number

  setFilters: (
    filters: ShoppingFilterValues,
  ) => void

  clearFilters: () => void

  addItem: (
    item: NewShoppingItem,
    mergeId?: string,
  ) => AddShoppingItemResult

  toggleItem: (
    id: string,
    purchased: boolean,
  ) => void

  updateQuantity: (
    id: string,
    quantity: number,
  ) => void

  editItem: (
    id: string,
    changes: ShoppingItemChanges,
  ) => string | void

  removeItem: (
    id: string,
  ) => void

  clearActionMessage: () => void

  resetDemo: () => void
}

/* ========================================
   DEFAULT FILTERS
   ======================================== */

function createDefaultFilters():
  ShoppingFilterValues {
  return {
    ...DEFAULT_SHOPPING_FILTERS,
  }
}

/* ========================================
   USE SHOPPING LIST

   Shared home data integration.
   ======================================== */

export function useShoppingList():
  UseShoppingListResult {

  /* ========================================
     SHARED HOME DATA
     ======================================== */

  const {
    state,
    executeAction,
    resetDemo: resetHomeDemo,
  } = useHomeData()

  const demoVersion =
    state.demoVersion

  /* ========================================
     LOCAL INTERFACE STATE
     ======================================== */

  const [filters, setFilters] =
    useState<ShoppingFilterValues>(
      createDefaultFilters,
    )

  const [actionMessage, setActionMessage] =
    useState('')

  const [
    interfaceDemoVersion,
    setInterfaceDemoVersion,
  ] = useState(demoVersion)

  /* ========================================
     SYNCHRONIZE SHARED DEMO RESET
     ======================================== */

  if (
    interfaceDemoVersion !== demoVersion
  ) {
    setInterfaceDemoVersion(
      demoVersion,
    )

    setFilters(
      createDefaultFilters(),
    )

    setActionMessage('')
  }

  /* ========================================
     SHARED DATA SELECTORS
     ======================================== */

  const items = useMemo(
    () => selectShoppingItems(state),
    [state],
  )

  const products = useMemo(
    () => selectShoppingCatalog(state),
    [state],
  )

  const restockItems = useMemo(
    () => selectShoppingRestockItems(state),
    [state],
  )

  const appliedItemIds = useMemo(
    () => selectAppliedShoppingItemIds(state),
    [state],
  )

  /* ========================================
     DERIVED SHOPPING DATA
     ======================================== */

  const counts = useMemo(
    () => getShoppingCounts(items),
    [items],
  )

  const categories = useMemo(
    () => getShoppingCategories(items),
    [items],
  )

  const visibleItems = useMemo(
    () => filterShoppingItems(
      items,
      filters,
    ),
    [items, filters],
  )

  const activeFilterCount =
    getActiveFilterCount(filters)

  const hasActiveFilters =
    activeFilterCount > 0

  const isEmpty =
    counts.total === 0

  const isCompleted =
    counts.total > 0 &&
    counts.pending === 0

  /* ========================================
     FILTER ACTIONS
     ======================================== */

  function clearFilters() {
    setFilters(
      createDefaultFilters(),
    )
  }

  /* ========================================
     ACTION FEEDBACK
     ======================================== */

  function clearActionMessage() {
    setActionMessage('')
  }

  /* ========================================
     MUTATION RESULT HANDLER
     ======================================== */

  function handleMutationResult(
    result: HomeMutationResult,
  ): boolean {
    if (result.status === 'error') {
      setActionMessage(
        result.message,
      )

      return false
    }

    if (result.status === 'duplicate') {
      setActionMessage(
        'Ya existe un artículo pendiente ' +
        'con ese producto y unidad.',
      )

      return false
    }

    clearActionMessage()

    return true
  }

  /* ========================================
     ADD SHOPPING ITEM
     ======================================== */

  function addItem(
    item: NewShoppingItem,
    mergeId?: string,
  ): AddShoppingItemResult {
    const itemId =
      crypto.randomUUID()

    const result =
      executeAction({
        type: 'shopping/add',

        payload: {
          item,
          itemId,

          ...(mergeId !== undefined
            ? { mergeId }
            : {}),
        },
      })

    if (result.status === 'error') {
      return {
        status: 'error',
        message: result.message,
      }
    }

    if (result.status === 'duplicate') {
      return {
        status: 'duplicate',
        item: result.item,
      }
    }

    clearFilters()
    clearActionMessage()

    const wasAdded =
      result.state.shoppingItems.some(
        (entry) =>
          entry.id === itemId,
      )

    return {
      status: wasAdded
        ? 'added'
        : 'merged',
    }
  }

  /* ========================================
     TOGGLE PURCHASED
     ======================================== */

  function toggleItem(
    id: string,
    purchased: boolean,
  ) {
    const result =
      executeAction({
        type: 'shopping/toggle',

        payload: {
          itemId: id,
          purchased,
        },
      })

    handleMutationResult(result)
  }

  /* ========================================
     UPDATE QUANTITY
     ======================================== */

  function updateQuantity(
    id: string,
    quantity: number,
  ) {
    const result =
      executeAction({
        type: 'shopping/update-quantity',

        payload: {
          itemId: id,
          quantity,
        },
      })

    handleMutationResult(result)
  }

  /* ========================================
     EDIT SHOPPING ITEM
     ======================================== */

  function editItem(
    id: string,
    changes: ShoppingItemChanges,
  ): string | void {
    const result =
      executeAction({
        type: 'shopping/edit',

        payload: {
          itemId: id,
          changes,
        },
      })

    if (result.status === 'error') {
      return result.message
    }

    if (result.status === 'duplicate') {
      return (
        'Ya existe un artículo pendiente ' +
        'con ese nombre o producto y unidad.'
      )
    }

    clearActionMessage()
  }

  /* ========================================
     REMOVE SHOPPING ITEM
     ======================================== */

  function removeItem(
    id: string,
  ) {
    const result =
      executeAction({
        type: 'shopping/remove',

        payload: {
          itemId: id,
        },
      })

    handleMutationResult(result)
  }

  /* ========================================
     RESET SHARED DEMO
     ======================================== */

  function resetDemo() {
    const result =
      resetHomeDemo()

    if (
      !handleMutationResult(result)
    ) {
      return
    }

    clearFilters()
    clearActionMessage()
  }

  /* ========================================
     PUBLIC HOOK API
     ======================================== */

  return {
    items,
    products,
    restockItems,
    appliedItemIds,
    visibleItems,
    counts,
    categories,
    filters,
    activeFilterCount,
    hasActiveFilters,
    isEmpty,
    isCompleted,
    actionMessage,
    demoVersion,

    setFilters,
    clearFilters,
    addItem,
    toggleItem,
    updateQuantity,
    editItem,
    removeItem,
    clearActionMessage,
    resetDemo,
  }
}