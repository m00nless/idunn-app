import type {
  HomeDataState,
} from '../../../app/providers/HomeDataProvider'

import type {
  ShoppingItemData,
  ShoppingCatalogProduct,
} from '../types/shopping.types'

import {
  getProductUnitLabel,
} from '../../../shared/constants/product.constants'

/* ========================================
   SHOPPING SELECTORS

   Shared home data projections.
   ======================================== */

/* ========================================
   SELECT SHOPPING ITEMS
   ======================================== */

export function selectShoppingItems(
  state: HomeDataState,
): ShoppingItemData[] {
  return state.shoppingItems.map(
    (item) => ({
      ...item,
    }),
  )
}

/* ========================================
   SELECT SHOPPING CATALOG
   ======================================== */

export function selectShoppingCatalog(
  state: HomeDataState,
): ShoppingCatalogProduct[] {
  const inventoryByProductId = new Map(
    state.homeProducts
      .filter(
        (item) =>
          item.homeId === state.homeId,
      )
      .map((item) => [
        item.productId,
        item,
      ] as const),
  )

  const categoriesById = new Map(
    state.categories.map(
      (category) => [
        category.id,
        category.name,
      ] as const,
    ),
  )

  return state.catalog
    .filter(({ product }) =>
      product.archivedAt === null &&
      (
        product.homeId === null ||
        product.homeId === state.homeId
      ),
    )
    .map(({ product, icon }) => {
      const inventory =
        inventoryByProductId.get(
          product.id,
        )

      const category =
        product.categoryId === null
          ? 'Sin categoría'
          : categoriesById.get(
              product.categoryId,
            ) ?? 'Sin categoría'

      return {
        id: product.id,

        name: product.name,

        category,

        unit: getProductUnitLabel(
          product.unit,
          2,
        ),

        icon,

        ...(inventory
          ? {
              inventory: {
                id: inventory.id,

                currentStock:
                  inventory.stock,

                minimumStock:
                  inventory.minStock,
              },
            }
          : {}),
      }
    })
}

/* ========================================
   SELECT APPLIED SHOPPING ITEM IDS
   ======================================== */

export function selectAppliedShoppingItemIds(
  state: HomeDataState,
): ReadonlySet<string> {
  return new Set(
    state.purchaseApplications
      .filter(
        (application) =>
          application.homeId ===
          state.homeId,
      )
      .map(
        (application) =>
          application.shoppingItemId,
      ),
  )
}

/* ========================================
   SELECT SHOPPING RESTOCK ITEMS

   Applied purchases must not be counted
   again when calculating restock needs.
   ======================================== */

export function selectShoppingRestockItems(
  state: HomeDataState,
): ShoppingItemData[] {
  const appliedItemIds =
    selectAppliedShoppingItemIds(
      state,
    )

  return state.shoppingItems
    .filter(
      (item) =>
        !appliedItemIds.has(item.id),
    )
    .map((item) => ({
      ...item,
    }))
}