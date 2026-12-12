
import type {
  DashboardData,
} from '../types/dashboard.types'

export const dashboardMock: DashboardData = {
  inventoryProducts: 48,

  homeMembers: 2,

  shopping: {
    totalItems: 12,
    completedItems: 4,
  },

  lowStockProducts: [
    {
      id: 'demo-1',
      name: 'Leche entera',
      currentStock: 1,
      minimumStock: 3,
      unit: 'litros',
      icon: 'milk',
    },
    {
      id: 'demo-2',
      name: 'Huevos',
      currentStock: 2,
      minimumStock: 6,
      unit: 'unidades',
      icon: 'egg',
    },
    {
      id: 'demo-3',
      name: 'Arroz',
      currentStock: 0,
      minimumStock: 2,
      unit: 'paquetes',
      icon: 'wheat',
    },
  ],
}
