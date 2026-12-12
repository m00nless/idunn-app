
import type {
  ShoppingItemData,
  ShoppingFilterValues,
  ShoppingCounts,
  ShoppingCatalogProduct,
  NewShoppingItem,
  ShoppingProductSource,
} from '../types/shopping.types'

/* ========================================
   DEFAULT FILTERS
   ======================================== */

export const DEFAULT_SHOPPING_FILTERS:
  Readonly<ShoppingFilterValues> = {
    query: '',
    status: 'all',
    category: '',
  }

/* ========================================
   NORMALIZE SEARCH TEXT
   ======================================== */

export function normalizeSearch(
  value: string,
): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/* ========================================
   NORMALIZE ITEM IDENTITY
   ======================================== */

export function normalizeIdentity(
  value: string,
): string {
  return value
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es')
}

/* ========================================
   SHOPPING COUNTS
   ======================================== */

export function getShoppingCounts(
  items: readonly ShoppingItemData[],
): ShoppingCounts {
  const completed = items.filter(
    (item) => item.purchased,
  ).length

  return {
    total: items.length,
    pending: items.length - completed,
    completed,
  }
}

/* ========================================
   AVAILABLE CATEGORIES
   ======================================== */

export function getShoppingCategories(
  items: readonly ShoppingItemData[],
): string[] {
  return Array.from(
    new Set(
      items
        .map((item) => item.category.trim())
        .filter(Boolean),
    ),
  ).sort((first, second) =>
    first.localeCompare(second, 'es'),
  )
}

/* ========================================
   ACTIVE FILTER COUNT
   ======================================== */

export function getActiveFilterCount(
  filters: ShoppingFilterValues,
): number {
  return (
    Number(Boolean(filters.query.trim())) +
    Number(filters.status !== 'all') +
    Number(Boolean(filters.category))
  )
}

/* ========================================
   FILTER SHOPPING ITEMS
   ======================================== */

export function filterShoppingItems(
  items: readonly ShoppingItemData[],
  filters: ShoppingFilterValues,
): ShoppingItemData[] {
  const searchTerms = normalizeSearch(
    filters.query,
  )
    .split(/\s+/)
    .filter(Boolean)

  return items.filter((item) => {
    const searchableText = normalizeSearch(
      `${item.name} ${item.category}`,
    )

    const matchesQuery =
      searchTerms.every((term) =>
        searchableText.includes(term),
      )

    const matchesStatus =
      filters.status === 'all' ||
      (
        filters.status === 'pending' &&
        !item.purchased
      ) ||
      (
        filters.status === 'completed' &&
        item.purchased
      )

    const matchesCategory =
      !filters.category ||
      item.category.trim() === filters.category

    return (
      matchesQuery &&
      matchesStatus &&
      matchesCategory
    )
  })
}

/* ========================================
   VALID QUANTITY
   ======================================== */

export function isValidShoppingQuantity(
  quantity: number,
): boolean {
  return (
    Number.isSafeInteger(quantity) &&
    quantity > 0
  )
}

/* ========================================
   GET PRODUCT SOURCE
   ======================================== */

export function getShoppingProductSource(
  item: Pick<
    ShoppingItemData,
    'productId' | 'homeProductId'
  >,
): ShoppingProductSource {
  if (item.homeProductId) {
    return 'inventory'
  }

  if (item.productId) {
    return 'catalog'
  }

  return 'custom'
}

/* ========================================
   SEARCH PRIORITY
   ======================================== */

type ShoppingProductPriority = (
  product: ShoppingCatalogProduct,
) => number

/* ========================================
   SEARCH CATALOG
   ======================================== */

export function searchShoppingCatalog(
  products: readonly ShoppingCatalogProduct[],
  query: string,
  limit = 8,
  getPriority?: ShoppingProductPriority,
): ShoppingCatalogProduct[] {
  const normalizedQuery = normalizeSearch(query)

  if (!normalizedQuery) {
    return []
  }

  const terms = normalizedQuery
    .split(/\s+/)
    .filter(Boolean)

  const safeLimit = Number.isFinite(limit)
    ? Math.max(1, Math.trunc(limit))
    : 8

  return products
    .filter((product) => {
      const text = normalizeSearch(
        `${product.name} ${product.category}`,
      )

      return terms.every((term) =>
        text.includes(term),
      )
    })
    .map((product) => ({
      product,
      priority: getPriority?.(product) ?? 0,
    }))
    .sort((first, second) => {
      /* Inventory products first */

      const inventoryPriority =
        Number(Boolean(second.product.inventory)) -
        Number(Boolean(first.product.inventory))

      if (inventoryPriority !== 0) {
        return inventoryPriority
      }

      /* Exact name matches first */

      const exactPriority =
        Number(
          normalizeSearch(second.product.name) ===
            normalizedQuery,
        ) -
        Number(
          normalizeSearch(first.product.name) ===
            normalizedQuery,
        )

      if (exactPriority !== 0) {
        return exactPriority
      }

      /* Custom restock priority */

      const priorityDifference =
        second.priority - first.priority

      if (priorityDifference !== 0) {
        return priorityDifference
      }

      return first.product.name.localeCompare(
        second.product.name,
        'es',
      )
    })
    .slice(0, safeLimit)
    .map((entry) => entry.product)
}

/* ========================================
   FIND DUPLICATE SHOPPING ITEM
   ======================================== */

export function findShoppingDuplicate(
  items: readonly ShoppingItemData[],
  candidate: NewShoppingItem,
  excludeId?: string,
): ShoppingItemData | undefined {
  return items.find((item) => {
    if (
      item.purchased ||
      item.id === excludeId
    ) {
      return false
    }

    const sameUnit =
      normalizeIdentity(item.unit) ===
      normalizeIdentity(candidate.unit)

    if (!sameUnit) {
      return false
    }

    /* Linked catalog products */

    if (candidate.productId) {
      return (
        item.productId === candidate.productId
      )
    }

    /* Free text items */

    if (
      item.productId ||
      item.homeProductId
    ) {
      return false
    }

    return (
      normalizeIdentity(item.name) ===
      normalizeIdentity(candidate.name)
    )
  })
}
