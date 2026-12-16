
import type {
  CatalogProduct,
  ProductCategory,
} from '../../../shared/types/product.types'

import {
  demoCatalog,
  demoCategories,
} from '../../../shared/mocks/catalog.mock'

import type {
  HomeProduct,
  InventoryItemData,
  StockMovement,
} from '../types/inventory.types'

/* ========================================
   IDUNN - DEMO HOME INVENTORY
   ======================================== */

export const INVENTORY_DEMO_HOME_ID = 'demo'

const DEMO_DATE = '2026-12-01T10:00:00.000Z'

/* ========================================
   DEMO PRODUCT CATEGORIES

   Shared catalog compatibility.
   ======================================== */

export const inventoryCategoriesMock:
  ProductCategory[] = demoCategories.map(
    (category) => ({
      ...category,
    }),
  )

/* ========================================
   DEMO CATALOG PRODUCTS

   Shared catalog compatibility.
   ======================================== */

export const inventoryCatalogMock:
  CatalogProduct[] = demoCatalog.map(
    (entry) => ({
      ...entry.product,
    }),
  )

/* ========================================
   DEMO HOME PRODUCTS

   Independent household stock data.
   ======================================== */

export const homeProductsMock: HomeProduct[] = [
  {
    id: 'inventory-1',
    homeId: INVENTORY_DEMO_HOME_ID,
    productId: 'product-1',
    stock: 1,
    minStock: 3,
    location: 'fridge',
    createdBy: null,
    updatedAt: DEMO_DATE,
  },
  {
    id: 'inventory-2',
    homeId: INVENTORY_DEMO_HOME_ID,
    productId: 'product-2',
    stock: 4,
    minStock: 2,
    location: 'fridge',
    createdBy: null,
    updatedAt: DEMO_DATE,
  },
  {
    id: 'inventory-4',
    homeId: INVENTORY_DEMO_HOME_ID,
    productId: 'product-4',
    stock: 2,
    minStock: 6,
    location: 'fridge',
    createdBy: null,
    updatedAt: DEMO_DATE,
  },
  {
    id: 'inventory-5',
    homeId: INVENTORY_DEMO_HOME_ID,
    productId: 'product-5',
    stock: 0,
    minStock: 2,
    location: 'pantry',
    createdBy: null,
    updatedAt: DEMO_DATE,
  },
  {
    id: 'inventory-7',
    homeId: INVENTORY_DEMO_HOME_ID,
    productId: 'product-7',
    stock: 4,
    minStock: 3,
    location: 'pantry',
    createdBy: null,
    updatedAt: DEMO_DATE,
  },
  {
    id: 'inventory-9',
    homeId: INVENTORY_DEMO_HOME_ID,
    productId: 'product-9',
    stock: 3,
    minStock: 5,
    location: 'fridge',
    createdBy: null,
    updatedAt: DEMO_DATE,
  },
  {
    id: 'inventory-12',
    homeId: INVENTORY_DEMO_HOME_ID,
    productId: 'product-12',
    stock: 0,
    minStock: 4,
    location: 'fridge',
    createdBy: null,
    updatedAt: DEMO_DATE,
  },
]

/* ========================================
   DEMO INVENTORY VIEW

   Combine household stock with
   shared catalog information.
   ======================================== */

export const inventoryMock:
  InventoryItemData[] = homeProductsMock.map(
    (homeProduct) => {
      const entry = demoCatalog.find(
        (catalogEntry) =>
          catalogEntry.product.id ===
          homeProduct.productId,
      )

      if (!entry) {
        throw new Error(
          `Producto de catálogo no encontrado: ${homeProduct.productId}`,
        )
      }

      return {
        ...homeProduct,

        product: {
          ...entry.product,
        },

        categoryName: entry.categoryName,

        icon: entry.icon,
      }
    },
  )

/* ========================================
   DEMO INITIAL STOCK HISTORY

   Only non-zero initial stock generates
   an initial stock movement.
   ======================================== */

export const stockMovementsMock:
  StockMovement[] = homeProductsMock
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
