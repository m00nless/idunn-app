
import type {
  InventoryItemData,
} from '../types/inventory.types'

import {
  demoCatalog,
} from '../../../shared/mocks/catalog.mock'

/* ========================================
   INVENTORY CATALOG ENTRY
   ======================================== */

export type InventoryCatalogEntry = Pick<
  InventoryItemData,
  'product' | 'categoryName' | 'icon'
>

/* ========================================
   INVENTORY CATALOG MOCK

   Derived from the shared product catalog.
   ======================================== */

export const inventoryCatalogMock:
  InventoryCatalogEntry[] = demoCatalog
    .map((entry) => ({
      product: {
        ...entry.product,
      },

      categoryName: entry.categoryName,

      icon: entry.icon,
    }))
    .sort((a, b) =>
      a.product.name.localeCompare(
        b.product.name,
        'es',
      ),
    )
