
import { useState } from 'react'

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
  findShoppingDuplicate,
  getShoppingCategories,
  getShoppingCounts,
  getActiveFilterCount,
  isValidShoppingQuantity,
} from '../utils/shopping.utils'

/* ========================================
   HOOK OPTIONS
   ======================================== */

export interface UseShoppingListOptions {
  initialItems: readonly ShoppingItemData[]
  products: readonly ShoppingCatalogProduct[]
}

/* ========================================
   HOOK RESULT
   ======================================== */

export interface UseShoppingListResult {
  items: readonly ShoppingItemData[]

  products: readonly ShoppingCatalogProduct[]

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
   CLONE INITIAL ITEMS
   ======================================== */

function cloneShoppingItems(
  items: readonly ShoppingItemData[],
): ShoppingItemData[] {
  return items.map((item) => ({
    ...item,
  }))
}

/* ========================================
   USE SHOPPING LIST
   ======================================== */

export function useShoppingList({
  initialItems,
  products,
}: UseShoppingListOptions): UseShoppingListResult {

  /* ========================================
     STATE
     ======================================== */

  const [items, setItems] =
    useState<ShoppingItemData[]>(() =>
      cloneShoppingItems(initialItems),
    )

  const [filters, setFilters] =
    useState<ShoppingFilterValues>(() => ({
      ...DEFAULT_SHOPPING_FILTERS,
    }))

  const [actionMessage, setActionMessage] =
    useState('')

  const [demoVersion, setDemoVersion] =
    useState(0)

  /* ========================================
     DERIVED DATA
     ======================================== */

  const counts = getShoppingCounts(items)

  const categories =
    getShoppingCategories(items)

  const visibleItems =
    filterShoppingItems(items, filters)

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
    setFilters({
      ...DEFAULT_SHOPPING_FILTERS,
    })
  }

  /* ========================================
     CLEAR ACTION MESSAGE
     ======================================== */

  function clearActionMessage() {
    setActionMessage('')
  }

  /* ========================================
     ADD SHOPPING ITEM
     ======================================== */

  function addItem(
    draft: NewShoppingItem,
    mergeId?: string,
  ): AddShoppingItemResult {
    const name = draft.name.trim()
    const unit = draft.unit.trim()

    /* Validate basic item information */

    if (
      !name ||
      !unit ||
      !isValidShoppingQuantity(draft.quantity)
    ) {
      return {
        status: 'error',
        message: 'Revisa los datos del artículo.',
      }
    }

    let candidate: NewShoppingItem = {
      ...draft,
      name,
      unit,
    }

    /* ========================================
       VALIDATE LINKED PRODUCT
       ======================================== */

    if (draft.productId) {
      const product = products.find(
        (entry) =>
          entry.id === draft.productId,
      )

      if (!product) {
        return {
          status: 'error',
          message:
            'El producto ya no está disponible.',
        }
      }

      candidate = {
        productId: product.id,
        name: product.name,
        quantity: draft.quantity,
        unit: product.unit,
        category: product.category,
        icon: product.icon,

        ...(product.inventory
          ? {
              homeProductId:
                product.inventory.id,
            }
          : {}),
      }
    } else if (draft.homeProductId) {
      return {
        status: 'error',
        message:
          'La vinculación del producto no es válida.',
      }
    }

    /* ========================================
       CHECK DUPLICATES
       ======================================== */

    const duplicate =
      findShoppingDuplicate(
        items,
        candidate,
      )

    /* ========================================
       MERGE EXISTING ITEM
       ======================================== */

    if (duplicate) {
      if (mergeId !== duplicate.id) {
        return {
          status: 'duplicate',
          item: duplicate,
        }
      }

      const nextQuantity =
        duplicate.quantity +
        candidate.quantity

      if (
        !isValidShoppingQuantity(nextQuantity)
      ) {
        return {
          status: 'error',
          message:
            'La cantidad total supera el máximo permitido.',
        }
      }

      setItems((currentItems) =>
        currentItems.map((item) =>
          item.id === duplicate.id &&
          !item.purchased
            ? {
                ...item,
                quantity: nextQuantity,
              }
            : item,
        ),
      )

      clearFilters()
      clearActionMessage()

      return {
        status: 'merged',
      }
    }

    /* ========================================
       REJECT STALE MERGE CONFIRMATION
       ======================================== */

    if (mergeId) {
      return {
        status: 'error',
        message:
          'El artículo ha cambiado. Revisa la selección.',
      }
    }

    /* ========================================
       CREATE NEW ITEM
       ======================================== */

    const newItem: ShoppingItemData = {
      ...candidate,
      id: crypto.randomUUID(),
      purchased: false,
    }

    setItems((currentItems) => [
      newItem,
      ...currentItems,
    ])

    clearFilters()
    clearActionMessage()

    return {
      status: 'added',
    }
  }

  /* ========================================
     TOGGLE PURCHASED
     ======================================== */

  function toggleItem(
    id: string,
    purchased: boolean,
  ) {
    const target = items.find(
      (item) => item.id === id,
    )

    if (
      !target ||
      target.purchased === purchased
    ) {
      return
    }

    /* Prevent duplicate pending items */

    if (!purchased) {
      const duplicate =
        findShoppingDuplicate(
          items,
          target,
          id,
        )

      if (duplicate) {
        setActionMessage(
          `Ya tienes ${target.name} pendiente. ` +
          'No se ha cambiado el artículo comprado.',
        )

        return
      }
    }

    clearActionMessage()

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id
          ? {
              ...item,
              purchased,
            }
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
      !isValidShoppingQuantity(quantity)
    ) {
      return
    }

    clearActionMessage()

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id &&
        !item.purchased
          ? {
              ...item,
              quantity,
            }
          : item,
      ),
    )
  }

  /* ========================================
     EDIT SHOPPING ITEM
     ======================================== */

  function editItem(
    id: string,
    changes: ShoppingItemChanges,
  ): string | void {
    const target = items.find(
      (item) => item.id === id,
    )

    if (!target || target.purchased) {
      return 'El artículo no se puede editar.'
    }

    /* Preserve linked product identity */

    const isLinked =
      Boolean(target.productId) ||
      Boolean(target.homeProductId)

    const name = isLinked
      ? target.name
      : changes.name.trim()

    const unit = isLinked
      ? target.unit
      : changes.unit.trim()

    /* Validate edited information */

    if (
      !name ||
      !unit ||
      !isValidShoppingQuantity(changes.quantity)
    ) {
      return 'Revisa los datos del artículo.'
    }

    const candidate: NewShoppingItem = {
      ...target,
      name,
      unit,
      quantity: changes.quantity,
    }

    /* Prevent duplicate edited items */

    const duplicate =
      findShoppingDuplicate(
        items,
        candidate,
        id,
      )

    if (duplicate) {
      return (
        'Ya existe un artículo pendiente ' +
        'con ese nombre o producto y unidad.'
      )
    }

    /* Apply changes */

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id &&
        !item.purchased
          ? {
              ...item,
              name,
              unit,
              quantity: changes.quantity,
            }
          : item,
      ),
    )

    clearActionMessage()
  }

  /* ========================================
     REMOVE SHOPPING ITEM
     ======================================== */

  function removeItem(id: string) {
    setItems((currentItems) =>
      currentItems.filter(
        (item) => item.id !== id,
      ),
    )

    clearActionMessage()
  }

  /* ========================================
     RESET DEMO
     ======================================== */

  function resetDemo() {
    setItems(
      cloneShoppingItems(initialItems),
    )

    setDemoVersion(
      (current) => current + 1,
    )

    clearActionMessage()
    clearFilters()
  }

  /* ========================================
     PUBLIC HOOK API
     ======================================== */

  return {
    items,
    products,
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
