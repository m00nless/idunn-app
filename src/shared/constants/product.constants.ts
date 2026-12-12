
import type {
  ProductUnit,
} from '../types/product.types'

/* ========================================
   PRODUCT UNITS
   ======================================== */

export interface ProductUnitDefinition {
  label: string
  singular: string
  plural: string
  abbreviation: string
}

export const PRODUCT_UNITS = {
  unit: {
    label: 'Unidades',
    singular: 'unidad',
    plural: 'unidades',
    abbreviation: 'ud.',
  },

  kg: {
    label: 'Kilogramos',
    singular: 'kilogramo',
    plural: 'kilogramos',
    abbreviation: 'kg',
  },

  g: {
    label: 'Gramos',
    singular: 'gramo',
    plural: 'gramos',
    abbreviation: 'g',
  },

  l: {
    label: 'Litros',
    singular: 'litro',
    plural: 'litros',
    abbreviation: 'L',
  },

  ml: {
    label: 'Mililitros',
    singular: 'mililitro',
    plural: 'mililitros',
    abbreviation: 'ml',
  },

  pack: {
    label: 'Paquetes',
    singular: 'paquete',
    plural: 'paquetes',
    abbreviation: 'paq.',
  },
} as const satisfies Record<
  ProductUnit,
  ProductUnitDefinition
>

/* ========================================
   UNIT OPTIONS
   ======================================== */

export const PRODUCT_UNIT_OPTIONS:
  readonly ProductUnit[] = [
    'unit',
    'kg',
    'g',
    'l',
    'ml',
    'pack',
  ]

/* ========================================
   QUANTITY FORMAT
   ======================================== */

export function getProductUnitLabel(
  unit: ProductUnit,
  quantity: number,
): string {
  const definition = PRODUCT_UNITS[unit]

  return quantity === 1
    ? definition.singular
    : definition.plural
}

export function formatProductQuantity(
  quantity: number,
  unit: ProductUnit,
  compact = false,
): string {
  const formattedQuantity =
    new Intl.NumberFormat('es-ES').format(
      quantity,
    )

  const label = compact
    ? PRODUCT_UNITS[unit].abbreviation
    : getProductUnitLabel(unit, quantity)

  return `${formattedQuantity} ${label}`
}
