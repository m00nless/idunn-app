
import {
  AlertTriangle,
  CircleCheck,
  Egg,
  Milk,
  Package,
  Users,
  Wheat,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { StatCard } from '../../../shared/components/StatCard'

import { ShoppingOverview } from '../components/ShoppingOverview'

import { LowStockList } from '../components/LowStockList'

import type {
  LowStockProduct,
} from '../components/LowStockList'

import './DashboardPage.css'

/* ========================================
   DEMO INVENTORY DATA
   ======================================== */

const demoLowStockProducts: LowStockProduct[] = [
  {
    id: 'demo-1',
    name: 'Leche entera',
    currentStock: 1,
    minimumStock: 3,
    unit: 'litros',
    icon: <Milk />,
  },
  {
    id: 'demo-2',
    name: 'Huevos',
    currentStock: 2,
    minimumStock: 6,
    unit: 'unidades',
    icon: <Egg />,
  },
  {
    id: 'demo-3',
    name: 'Arroz',
    currentStock: 0,
    minimumStock: 2,
    unit: 'paquetes',
    icon: <Wheat />,
  },
]

/* ========================================
   DEMO DASHBOARD DATA
   ======================================== */

const dashboardDemo = {
  inventoryProducts: 48,
  homeMembers: 2,

  shopping: {
    totalItems: 12,
    completedItems: 4,
  },

  lowStockProducts: demoLowStockProducts,
}

/* ========================================
   DASHBOARD PAGE
   ======================================== */

export function DashboardPage() {
  const lowStockCount =
    dashboardDemo.lowStockProducts.filter(
      (product) =>
        product.currentStock < product.minimumStock,
    ).length

  return (
    <section className="dashboard-page">

      {/* PAGE HEADER */}

      <PageHeader
        eyebrow="Bienvenido a casa"
        title="Tu hogar, tu equilibrio."
        description="Todo lo que necesitas, en un solo lugar."
      />

      {/* SHOPPING OVERVIEW */}

      <ShoppingOverview
        totalItems={
          dashboardDemo.shopping.totalItems
        }
        completedItems={
          dashboardDemo.shopping.completedItems
        }
      />

      {/* HOME STATISTICS */}

      <section
        className="dashboard-page__stats"
        aria-label="Resumen del hogar"
      >
        <StatCard
          title="En despensa"
          value={dashboardDemo.inventoryProducts}
          description="Productos registrados"
          icon={<Package />}
        />

        <StatCard
          title="Stock bajo"
          value={lowStockCount}
          description="Necesitan reposición"
          icon={<AlertTriangle />}
          variant={
            lowStockCount > 0
              ? 'warning'
              : 'success'
          }
        />

        <StatCard
          title="Comprados"
          value={dashboardDemo.shopping.completedItems}
          description="En la lista actual"
          icon={<CircleCheck />}
          variant="success"
        />

        <StatCard
          title="Miembros"
          value={dashboardDemo.homeMembers}
          description="En tu hogar"
          icon={<Users />}
        />
      </section>

      {/* LOW STOCK PRODUCTS */}

      <LowStockList
        products={dashboardDemo.lowStockProducts}
        maxItems={5}
      />

    </section>
  )
}
