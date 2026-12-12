
import type {
  ShoppingItemData,
  ShoppingFilterValues,
  ShoppingCounts,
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
  const query = normalizeSearch(filters.query)

  const searchTerms = query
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
