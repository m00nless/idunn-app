
import {
  AlertTriangle,
  CircleCheck,
  Package,
  Users,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { StatCard } from '../../../shared/components/StatCard'

import { ShoppingOverview } from '../components/ShoppingOverview'
import { LowStockList } from '../components/LowStockList'

import { dashboardMock } from '../mocks/dashboard.mock'

import {
  getLowStockCount,
} from '../utils/dashboard.utils'

import "./DashBoardPage.css";

export function DashboardPage() {
  const dashboard = dashboardMock

  const lowStockCount = getLowStockCount(
    dashboard.lowStockProducts,
  )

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
          dashboard.shopping.totalItems
        }
        completedItems={
          dashboard.shopping.completedItems
        }
      />

      {/* HOME STATISTICS */}

      <section
        className="dashboard-page__stats"
        aria-label="Resumen del hogar"
      >
        <StatCard
          title="En despensa"
          value={dashboard.inventoryProducts}
          description="Productos registrados"
          icon={<Package />}
        />

        <StatCard
          title="Stock bajo"
          value={lowStockCount}
          description="Necesitan reposición"
          icon={
            lowStockCount > 0
              ? <AlertTriangle />
              : <CircleCheck />
          }
          variant={
            lowStockCount > 0
              ? 'warning'
              : 'success'
          }
        />

        <StatCard
          title="Comprados"
          value={dashboard.shopping.completedItems}
          description="En la lista actual"
          icon={<CircleCheck />}
          variant="success"
        />

        <StatCard
          title="Miembros"
          value={dashboard.homeMembers}
          description="En tu hogar"
          icon={<Users />}
        />
      </section>

      {/* LOW STOCK PRODUCTS */}

      <LowStockList
        products={dashboard.lowStockProducts}
        maxItems={5}
      />

    </section>
  )
}
