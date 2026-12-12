
import {
  Package,
  AlertTriangle,
  CircleCheck,
  Users,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { StatCard } from '../../../shared/components/StatCard'

import './DashboardPage.css'

export function DashboardPage() {
  return (
    <section className="dashboard-page">

      <PageHeader
        eyebrow="Bienvenido a casa"
        title="Tu hogar, tu equilibrio."
        description="Todo lo que necesitas, en un solo lugar."
      />

      <section
        className="dashboard-page__stats"
        aria-label="Resumen del hogar"
      >
        <StatCard
          title="En despensa"
          value={48}
          description="Productos registrados"
          icon={<Package />}
        />

        <StatCard
          title="Stock bajo"
          value={3}
          description="Necesitan reposición"
          icon={<AlertTriangle />}
          variant="warning"
        />

        <StatCard
          title="Comprados"
          value={4}
          description="En la lista actual"
          icon={<CircleCheck />}
          variant="success"
        />

        <StatCard
          title="Miembros"
          value={2}
          description="En tu hogar"
          icon={<Users />}
        />
      </section>

    </section>
  )
}
