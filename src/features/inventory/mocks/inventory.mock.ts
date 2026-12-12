
import type {
  CatalogProduct,
  ProductCategory,
  ProductUnit,
} from '../../../shared/types/product.types'

import type {
  InventoryItemData,
  StorageLocation,
  StockMovement,
} from '../types/inventory.types'

import {
  shoppingCatalogMock,
} from '../../shopping/mocks/shoppingCatalog.mock'

/* ========================================
   DEMO HOME
   ======================================== */

export const INVENTORY_DEMO_HOME_ID = 'demo'

const DEMO_DATE = '2026-12-01T10:00:00.000Z'

/* ========================================
   LEGACY SHOPPING UNIT ADAPTER

   Temporary compatibility layer.
   ======================================== */

function toProductUnit(
  value: string,
): ProductUnit {
  switch (value.trim().toLowerCase()) {
    case 'unit':
    case 'unidad':
    case 'unidades':
      return 'unit'

    case 'kg':
    case 'kilogramo':
    case 'kilogramos':
      return 'kg'

    case 'g':
    case 'gramo':
    case 'gramos':
      return 'g'

    case 'l':
    case 'litro':
    case 'litros':
      return 'l'

    case 'ml':
    case 'mililitro':
    case 'mililitros':
      return 'ml'

    case 'pack':
    case 'paquete':
    case 'paquetes':
      return 'pack'

    default:
      throw new Error(
        `Unidad de demostración no válida: ${value}`,
      )
  }
}

/* ========================================
   DEMO PRODUCT CATEGORIES
   ======================================== */

const categoryNames = Array.from(
  new Set(
    shoppingCatalogMock.map(
      (product) => product.category,
    ),
  ),
)

export const inventoryCategoriesMock:
  ProductCategory[] = categoryNames.map(
    (name, index) => ({
      id: `demo-category-${index + 1}`,
      name,
      createdAt: DEMO_DATE,
    }),
  )

/* ========================================
   DEMO CATALOG PRODUCTS
   ======================================== */

export const inventoryCatalogMock:
  CatalogProduct[] = shoppingCatalogMock.map(
    (product) => ({
      id: product.id,

      homeId: null,

      categoryId:
        inventoryCategoriesMock.find(
          (category) =>
            category.name === product.category,
        )?.id ?? null,

      name: product.name,
      barcode: null,

      unit: toProductUnit(product.unit),

      archivedAt: null,
      createdBy: null,
      updatedAt: DEMO_DATE,
    }),
  )

/* ========================================
   DEMO STORAGE LOCATIONS

   Presentation data for demonstration.
   ======================================== */

const demoLocations: Record<
  string,
  StorageLocation
> = {
  'product-1': 'fridge',
  'product-2': 'fridge',
  'product-4': 'fridge',
  'product-5': 'pantry',
  'product-7': 'pantry',
  'product-9': 'fridge',
  'product-12': 'fridge',
}

/* ========================================
   DEMO HOME INVENTORY
   ======================================== */

export const inventoryMock:
  InventoryItemData[] =
    shoppingCatalogMock.flatMap(
      (entry) => {
        if (!entry.inventory) {
          return []
        }

        const product =
          inventoryCatalogMock.find(
            (item) => item.id === entry.id,
          )

        if (!product) {
          throw new Error(
            `Producto de catálogo no encontrado: ${entry.id}`,
          )
        }

        return [
          {
            id: entry.inventory.id,

            homeId: INVENTORY_DEMO_HOME_ID,

            productId: entry.id,

            stock:
              entry.inventory.currentStock,

            minStock:
              entry.inventory.minimumStock,

            location:
              demoLocations[entry.id] ?? null,

            createdBy: null,

            updatedAt: DEMO_DATE,

            product,

            categoryName: entry.category,

            icon: entry.icon,
          },
        ]
      },
    )

/* ========================================
   DEMO INITIAL STOCK HISTORY

   Only non-zero initial stock generates
   an initial stock movement.
   ======================================== */

export const stockMovementsMock:
  StockMovement[] = inventoryMock
    .filter((item) => item.stock > 0)
    .map((item) => ({
      id: `movement-${item.id}`,

      homeProductId: item.id,

      delta: item.stock,

      stockAfter: item.stock,

      reason: 'initial',

      userId: null,

      createdAt: DEMO_DATE,
    }))
