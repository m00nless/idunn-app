
import type {
  InventoryItemData,
} from '../types/inventory.types'

import {
  inventoryMock,
  inventoryCategoriesMock,
} from './inventory.mock'

import {
  shoppingCatalogMock,
} from '../../shopping/mocks/shoppingCatalog.mock'

/* ========================================
   INVENTORY CATALOG ENTRY
   ======================================== */

export type InventoryCatalogEntry = Pick<
  InventoryItemData,
  'product' | 'categoryName' | 'icon'
>

/* ========================================
   NORMALIZE NAME
   ======================================== */

function normalizeName(
  value: string,
): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFC')
    .toLocaleLowerCase('es')
}

/* ========================================
   SHOPPING UNIT ADAPTER

   Temporary until shared catalog.
   ======================================== */

const unitMap: Record<
  string,
  InventoryItemData['product']['unit']
> = {
  unidades: 'unit',
  kilogramos: 'kg',
  gramos: 'g',
  litros: 'l',
  mililitros: 'ml',
  paquetes: 'pack',
}

/* ========================================
   CREATE DEMO CATALOG
   ======================================== */

function createInventoryCatalog():
  InventoryCatalogEntry[] {
  const entries: InventoryCatalogEntry[] =
    inventoryMock.map((item) => ({
      product: {
        ...item.product,
      },

      categoryName: item.categoryName,

      icon: item.icon,
    }))

  const existingIds = new Set(
    entries.map(
      (entry) => entry.product.id,
    ),
  )

  const existingNames = new Set(
    entries.map(
      (entry) =>
        normalizeName(
          entry.product.name,
        ),
    ),
  )

  for (const candidate of shoppingCatalogMock) {
    const normalizedName =
      normalizeName(candidate.name)

    if (
      existingIds.has(candidate.id) ||
      existingNames.has(normalizedName)
    ) {
      continue
    }

    const unit =
      unitMap[candidate.unit]

    if (!unit) {
      continue
    }

    const category =
      inventoryCategoriesMock.find(
        (entry) =>
          normalizeName(entry.name) ===
          normalizeName(
            candidate.category,
          ),
      )

    entries.push({
      product: {
        id: candidate.id,

        name: candidate.name,

        barcode: null,

        homeId: null,

        categoryId:
          category?.id ?? null,

        unit,

        archivedAt: null,

        createdBy: null,

        updatedAt:
          '2026-12-12T00:00:00.000Z',
      },

      categoryName:
        category?.name ?? null,

      icon: candidate.icon,
    })

    existingIds.add(candidate.id)

    existingNames.add(
      normalizedName,
    )
  }

  return entries
    .sort((a, b) =>
      a.product.name.localeCompare(
        b.product.name,
        'es',
      ),
    )
}

/* ========================================
   INVENTORY CATALOG MOCK
   ======================================== */

export const inventoryCatalogMock =
  createInventoryCatalog()
