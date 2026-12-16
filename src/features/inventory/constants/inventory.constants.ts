
import type {
  StorageLocation,
  StockMovementReason,
  InventoryFilterValues,
} from '../types/inventory.types'

/* ========================================
   POSTGRESQL INTEGER LIMITS
   ======================================== */

export const MIN_INVENTORY_STOCK = 0

export const MAX_INVENTORY_STOCK =
  2_147_483_647

/* ========================================
   DEFAULT INVENTORY VALUES
   ======================================== */

export const DEFAULT_INVENTORY_STOCK = 0

export const DEFAULT_INVENTORY_MIN_STOCK = 1

/* ========================================
   STORAGE LOCATIONS
   ======================================== */

export const STORAGE_LOCATIONS = {
  fridge: {
    label: 'Nevera',
  },

  freezer: {
    label: 'Congelador',
  },

  pantry: {
    label: 'Despensa',
  },

  other: {
    label: 'Otros',
  },
} as const satisfies Record<
  StorageLocation,
  { label: string }
>

export const STORAGE_LOCATION_OPTIONS:
  readonly StorageLocation[] = [
    'fridge',
    'freezer',
    'pantry',
    'other',
  ]

export const UNASSIGNED_LOCATION_LABEL =
  'Sin ubicación'

/* ========================================
   STOCK MOVEMENT REASONS
   ======================================== */

export const STOCK_MOVEMENT_REASONS = {
  initial: 'Stock inicial',
  manual: 'Movimiento manual',
  purchase: 'Compra',
  consumption: 'Consumo',
  adjustment: 'Ajuste de existencias',
} as const satisfies Record<
  StockMovementReason,
  string
>

/* ========================================
   DEFAULT INVENTORY FILTERS
   ======================================== */

export const DEFAULT_INVENTORY_FILTERS:
  Readonly<InventoryFilterValues> = {
    query: '',
    location: 'all',
    stock: 'all',
    category: { kind: 'all' },
  }
