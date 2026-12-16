
import type {
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import type {
  ProductCategory,
} from '../../../shared/types/product.types'

import type {
  InventoryItemData,
  StockMovement,
} from '../types/inventory.types'

import type {
  InventoryCatalogEntry,
} from '../mocks/inventoryCatalog.mock'

/* =========================================
   IDUNN - INVENTORY SELECTORS
   ========================================= */

/* =========================================
   INTERNAL LOOKUPS
   ========================================= */

function createCategoryLookup(
  state: HomeDataState,
): Map<string, string> {
  return new Map(
    state.categories.map((category) => [
      category.id,
      category.name,
    ]),
  )
}

function createCatalogLookup(
  state: HomeDataState,
) {
  return new Map(
    state.catalog
      .filter(
        ({ product }) =>
          product.homeId === null ||
          product.homeId === state.homeId,
      )
      .map((entry) => [
        entry.product.id,
        entry,
      ] as const),
  )
}

function resolveCategoryName(
  categoryId: string | null,
  categories: ReadonlyMap<string, string>,
): string | null {
  if (categoryId === null) {
    return null
  }

  return categories.get(categoryId) ?? null
}

/* =========================================
   INVENTORY ITEMS
   ========================================= */

/**
 * Builds the inventory presentation model
 * from normalized home data.
 *
 * Archived products remain visible in the
 * inventory to preserve stock and history.
 */
export function selectInventoryItems(
  state: HomeDataState,
): InventoryItemData[] {
  const catalog = createCatalogLookup(state)

  const categories =
    createCategoryLookup(state)

  const items: InventoryItemData[] = []

  for (const homeProduct of state.homeProducts) {
    if (homeProduct.homeId !== state.homeId) {
      continue
    }

    const entry = catalog.get(
      homeProduct.productId,
    )

    if (!entry) {
      continue
    }

    items.push({
      ...homeProduct,

      product: {
        ...entry.product,
      },

      categoryName: resolveCategoryName(
        entry.product.categoryId,
        categories,
      ),

      icon: entry.icon,
    })
  }

  return items
}

/* =========================================
   AVAILABLE CATALOG
   ========================================= */

/**
 * Returns active catalog products available
 * to the current home.
 *
 * Products already in the inventory are
 * retained here. The add-product component
 * handles their availability for selection.
 */
export function selectInventoryCatalog(
  state: HomeDataState,
): InventoryCatalogEntry[] {
  const categories =
    createCategoryLookup(state)

  return state.catalog
    .filter(({ product }) => {
      const belongsToHome =
        product.homeId === null ||
        product.homeId === state.homeId

      return (
        belongsToHome &&
        product.archivedAt === null
      )
    })
    .map((entry) => ({
      product: {
        ...entry.product,
      },

      categoryName: resolveCategoryName(
        entry.product.categoryId,
        categories,
      ),

      icon: entry.icon,
    }))
    .sort((first, second) =>
      first.product.name.localeCompare(
        second.product.name,
        'es',
      ),
    )
}

/* =========================================
   PRODUCT CATEGORIES
   ========================================= */

export function selectInventoryCategories(
  state: HomeDataState,
): ProductCategory[] {
  return state.categories
    .map((category) => ({
      ...category,
    }))
    .sort((first, second) =>
      first.name.localeCompare(
        second.name,
        'es',
      ),
    )
}

/* =========================================
   STOCK MOVEMENTS
   ========================================= */

/**
 * Returns stock movements belonging to
 * inventory records of the current home.
 */
export function selectInventoryMovements(
  state: HomeDataState,
): StockMovement[] {
  const homeProductIds = new Set(
    state.homeProducts
      .filter(
        (item) =>
          item.homeId === state.homeId,
      )
      .map((item) => item.id),
  )

  return state.stockMovements
    .filter((movement) =>
      homeProductIds.has(
        movement.homeProductId,
      ),
    )
    .map((movement) => ({
      ...movement,
    }))
}

/* =========================================
   INVENTORY ITEM LOOKUP
   ========================================= */

export function selectInventoryItemById(
  state: HomeDataState,
  homeProductId: string,
): InventoryItemData | undefined {
  return selectInventoryItems(state).find(
    (item) => item.id === homeProductId,
  )
}
