
import type {
  ShoppingCatalogProduct,
} from '../types/shopping.types'

import {
  demoCatalog,
} from '../../../shared/mocks/catalog.mock'

import {
  getProductUnitLabel,
} from '../../../shared/constants/product.constants'

import {
  homeProductsMock,
  INVENTORY_DEMO_HOME_ID,
} from '../../inventory/mocks/inventory.mock'

/* ========================================
   IDUNN - SHOPPING CATALOG

   Derived from the shared product catalog
   and the initial household inventory.
   ======================================== */

export const shoppingCatalogMock:
  ShoppingCatalogProduct[] = demoCatalog
    .filter(
      ({ product }) =>
        product.archivedAt === null &&
        (
          product.homeId === null ||
          product.homeId ===
            INVENTORY_DEMO_HOME_ID
        ),
    )
    .map((entry) => {
      const { product } = entry

      const inventory = homeProductsMock.find(
        (item) =>
          item.productId === product.id &&
          item.homeId === INVENTORY_DEMO_HOME_ID,
      )

      return {
        id: product.id,

        name: product.name,

        category:
          entry.categoryName ?? 'Sin categoría',

        unit: getProductUnitLabel(
          product.unit,
          2,
        ),

        icon: entry.icon,

        ...(inventory
          ? {
              inventory: {
                id: inventory.id,

                currentStock: inventory.stock,

                minimumStock: inventory.minStock,
              },
            }
          : {}),
      }
    })
