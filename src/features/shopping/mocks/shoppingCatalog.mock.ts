
import type {
  ShoppingCatalogProduct,
} from '../types/shopping.types'

export const shoppingCatalogMock:
  ShoppingCatalogProduct[] = [
    {
      id: 'product-1',
      name: 'Leche entera',
      category: 'Lácteos',
      unit: 'litros',
      icon: 'milk',

      inventory: {
        id: 'inventory-1',
        currentStock: 1,
        minimumStock: 3,
      },
    },
    {
      id: 'product-2',
      name: 'Leche semidesnatada',
      category: 'Lácteos',
      unit: 'litros',
      icon: 'milk',

      inventory: {
        id: 'inventory-2',
        currentStock: 4,
        minimumStock: 2,
      },
    },
    {
      id: 'product-3',
      name: 'Leche de avena',
      category: 'Bebidas',
      unit: 'litros',
      icon: 'milk',
    },
    {
      id: 'product-4',
      name: 'Huevos',
      category: 'Huevos',
      unit: 'unidades',
      icon: 'egg',

      inventory: {
        id: 'inventory-4',
        currentStock: 2,
        minimumStock: 6,
      },
    },
    {
      id: 'product-5',
      name: 'Arroz',
      category: 'Despensa',
      unit: 'paquetes',
      icon: 'wheat',

      inventory: {
        id: 'inventory-5',
        currentStock: 0,
        minimumStock: 2,
      },
    },
    {
      id: 'product-6',
      name: 'Pan integral',
      category: 'Panadería',
      unit: 'unidades',
      icon: 'bread',
    },
    {
      id: 'product-7',
      name: 'Manzanas',
      category: 'Fruta',
      unit: 'unidades',
      icon: 'apple',

      inventory: {
        id: 'inventory-7',
        currentStock: 4,
        minimumStock: 3,
      },
    },
    {
      id: 'product-8',
      name: 'Café molido',
      category: 'Despensa',
      unit: 'paquetes',
      icon: 'package',
    },
    {
      id: 'product-9',
      name: 'Tomates',
      category: 'Verduras',
      unit: 'unidades',
      icon: 'carrot',

      inventory: {
        id: 'inventory-9',
        currentStock: 3,
        minimumStock: 5,
      },
    },
    {
      id: 'product-10',
      name: 'Zanahorias',
      category: 'Verduras',
      unit: 'unidades',
      icon: 'carrot',
    },
    {
      id: 'product-11',
      name: 'Pasta integral',
      category: 'Despensa',
      unit: 'paquetes',
      icon: 'wheat',
    },
    {
      id: 'product-12',
      name: 'Yogur natural',
      category: 'Lácteos',
      unit: 'unidades',
      icon: 'milk',

      inventory: {
        id: 'inventory-12',
        currentStock: 0,
        minimumStock: 4,
      },
    },
  ]
