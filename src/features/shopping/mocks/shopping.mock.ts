
import type {
  ShoppingItemData,
} from '../types/shopping.types'

export const shoppingMock: ShoppingItemData[] = [
  {
    id: 'demo-1',
    name: 'Leche entera',
    quantity: 3,
    unit: 'litros',
    category: 'Lácteos',
    icon: 'milk',
    purchased: false,
  },
  {
    id: 'demo-2',
    name: 'Huevos',
    quantity: 12,
    unit: 'unidades',
    category: 'Huevos',
    icon: 'egg',
    purchased: false,
  },
  {
    id: 'demo-3',
    name: 'Manzanas',
    quantity: 6,
    unit: 'unidades',
    category: 'Fruta',
    icon: 'apple',
    purchased: false,
  },
  {
    id: 'demo-4',
    name: 'Arroz',
    quantity: 2,
    unit: 'paquetes',
    category: 'Despensa',
    icon: 'wheat',
    purchased: true,
  },
  {
    id: 'demo-5',
    name: 'Tomates',
    quantity: 4,
    unit: 'unidades',
    category: 'Verduras',
    icon: 'carrot',
    purchased: false,
  },
  {
    id: 'demo-6',
    name: 'Pan integral',
    quantity: 1,
    unit: 'unidad',
    category: 'Panadería',
    icon: 'bread',
    purchased: true,
  },
]
