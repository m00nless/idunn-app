
import type {
  ShoppingItemData,
} from '../types/shopping.types'

export const shoppingMock:
  ShoppingItemData[] = [
    {
      id: 'demo-1',
      productId: 'product-1',
      homeProductId: 'inventory-1',

      name: 'Leche entera',
      quantity: 3,
      unit: 'litros',
      category: 'Lácteos',
      icon: 'milk',
      purchased: false,
    },
    {
      id: 'demo-2',
      productId: 'product-4',
      homeProductId: 'inventory-4',

      name: 'Huevos',
      quantity: 12,
      unit: 'unidades',
      category: 'Huevos',
      icon: 'egg',
      purchased: false,
    },
    {
      id: 'demo-3',
      productId: 'product-7',
      homeProductId: 'inventory-7',

      name: 'Manzanas',
      quantity: 6,
      unit: 'unidades',
      category: 'Fruta',
      icon: 'apple',
      purchased: false,
    },
    {
      id: 'demo-4',
      productId: 'product-5',
      homeProductId: 'inventory-5',

      name: 'Arroz',
      quantity: 2,
      unit: 'paquetes',
      category: 'Despensa',
      icon: 'wheat',
      purchased: true,
    },
    {
      id: 'demo-5',
      productId: 'product-9',
      homeProductId: 'inventory-9',

      name: 'Tomates',
      quantity: 4,
      unit: 'unidades',
      category: 'Verduras',
      icon: 'carrot',
      purchased: false,
    },
    {
      id: 'demo-6',
      productId: 'product-6',

      name: 'Pan integral',
      quantity: 1,
      unit: 'unidades',
      category: 'Panadería',
      icon: 'bread',
      purchased: true,
    },
  ]
