
import {
  AlertTriangle,
  CircleCheck,
  Package,
  Users,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { StatCard } from '../../../shared/components/StatCard'

import { ShoppingOverview } from '../components/ShoppingOverview'

import './DashboardPage.css'

const dashboardDemo = {
  inventoryProducts: 48,
  lowStockProducts: 3,
  homeMembers: 2,

  shopping: {
    totalItems: 12,
    completedItems: 4,
  },
}

export function DashboardPage() {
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
          value={dashboardDemo.lowStockProducts}
          description="Necesitan reposición"
          icon={<AlertTriangle />}
          variant="warning"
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

    </section>
  )
}
