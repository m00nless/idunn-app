
/* ========================================
   IDUNN - SHARED PRODUCT TYPES
   ======================================== */

/* PostgreSQL ENUM: product_unit */

export type ProductUnit =
  | 'unit'
  | 'kg'
  | 'g'
  | 'l'
  | 'ml'
  | 'pack'

/* Frontend presentation icons */

export type ProductIcon =
  | 'milk'
  | 'egg'
  | 'apple'
  | 'carrot'
  | 'wheat'
  | 'bread'
  | 'package'

/* ========================================
   PRODUCT CATEGORY
   ======================================== */

export interface ProductCategory {
  id: string
  name: string
  createdAt: string
}

/* ========================================
   CATALOG PRODUCT
   ======================================== */

export interface CatalogProduct {
  id: string

  homeId: string | null
  categoryId: string | null

  name: string
  barcode: string | null

  unit: ProductUnit

  archivedAt: string | null

  createdBy: string | null
  updatedAt: string
}
