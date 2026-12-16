
import type {
  CatalogProduct,
  ProductCategory,
  ProductIcon,
  ProductUnit,
} from '../types/product.types'

/* ========================================
   IDUNN - SHARED PRODUCT CATALOG
   ======================================== */

const DEMO_DATE = '2026-12-01T10:00:00.000Z'

/* ========================================
   CATALOG ENTRY
   ======================================== */

export interface DemoCatalogEntry {
  product: CatalogProduct
  categoryName: string | null
  icon: ProductIcon
}

/* ========================================
   PRODUCT CATEGORIES
   ======================================== */

export const demoCategories: ProductCategory[] = [
  {
    id: 'demo-category-1',
    name: 'Lácteos',
    createdAt: DEMO_DATE,
  },
  {
    id: 'demo-category-2',
    name: 'Bebidas',
    createdAt: DEMO_DATE,
  },
  {
    id: 'demo-category-3',
    name: 'Huevos',
    createdAt: DEMO_DATE,
  },
  {
    id: 'demo-category-4',
    name: 'Despensa',
    createdAt: DEMO_DATE,
  },
  {
    id: 'demo-category-5',
    name: 'Panadería',
    createdAt: DEMO_DATE,
  },
  {
    id: 'demo-category-6',
    name: 'Fruta',
    createdAt: DEMO_DATE,
  },
  {
    id: 'demo-category-7',
    name: 'Verduras',
    createdAt: DEMO_DATE,
  },
]

/* ========================================
   CREATE CATALOG ENTRY
   ======================================== */

function createCatalogEntry(
  id: string,
  name: string,
  categoryId: string,
  unit: ProductUnit,
  icon: ProductIcon,
): DemoCatalogEntry {
  const category = demoCategories.find(
    (entry) => entry.id === categoryId,
  )

  if (!category) {
    throw new Error(
      `Categoría de demostración no válida: ${categoryId}`,
    )
  }

  return {
    product: {
      id,
      name,
      homeId: null,
      categoryId,
      barcode: null,
      unit,
      archivedAt: null,
      createdBy: null,
      updatedAt: DEMO_DATE,
    },
    categoryName: category.name,
    icon,
  }
}

/* ========================================
   SHARED PRODUCT CATALOG
   ======================================== */

export const demoCatalog: DemoCatalogEntry[] = [
  createCatalogEntry(
    'product-1',
    'Leche entera',
    'demo-category-1',
    'l',
    'milk',
  ),

  createCatalogEntry(
    'product-2',
    'Leche semidesnatada',
    'demo-category-1',
    'l',
    'milk',
  ),

  createCatalogEntry(
    'product-3',
    'Leche de avena',
    'demo-category-2',
    'l',
    'milk',
  ),

  createCatalogEntry(
    'product-4',
    'Huevos',
    'demo-category-3',
    'unit',
    'egg',
  ),

  createCatalogEntry(
    'product-5',
    'Arroz',
    'demo-category-4',
    'pack',
    'wheat',
  ),

  createCatalogEntry(
    'product-6',
    'Pan integral',
    'demo-category-5',
    'unit',
    'bread',
  ),

  createCatalogEntry(
    'product-7',
    'Manzanas',
    'demo-category-6',
    'unit',
    'apple',
  ),

  createCatalogEntry(
    'product-8',
    'Café molido',
    'demo-category-4',
    'pack',
    'package',
  ),

  createCatalogEntry(
    'product-9',
    'Tomates',
    'demo-category-7',
    'unit',
    'carrot',
  ),

  createCatalogEntry(
    'product-10',
    'Zanahorias',
    'demo-category-7',
    'unit',
    'carrot',
  ),

  createCatalogEntry(
    'product-11',
    'Pasta integral',
    'demo-category-4',
    'pack',
    'wheat',
  ),

  createCatalogEntry(
    'product-12',
    'Yogur natural',
    'demo-category-1',
    'unit',
    'milk',
  ),
]
