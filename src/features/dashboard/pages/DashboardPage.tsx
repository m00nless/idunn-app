
import {
  AlertTriangle,
  Archive,
  CheckCircle,
  CircleX,
  Crown,
  User,
} from 'lucide-react'

import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'
import { PageHeader } from '../../../shared/components/PageHeader'
import { Badge } from '../../../shared/components/Badge'

import './DashboardPage.css'

export function DashboardPage() {
  return (
    <section className="dashboard-page">

      <PageHeader
        eyebrow="Bienvenido a casa"
        title="Tu hogar, tu equilibrio."
        description="Todo lo que necesitas, en un solo lugar."
      />

      <div className="dashboard-page__grid">

        {/* DEFAULT CARD */}

        <Card variant="default">
          <div className="dashboard-page__card-content">
            <h2>Tarjeta estándar</h2>

            <p>
              Información general de tu hogar.
            </p>

            <div className="dashboard-page__badges">
              <Badge
                variant="success"
                icon={<CheckCircle />}
              >
                Disponible
              </Badge>

              <Badge
                variant="warning"
                icon={<AlertTriangle />}
              >
                Stock bajo
              </Badge>

              <Badge
                variant="danger"
                icon={<CircleX />}
              >
                Agotado
              </Badge>
            </div>

            <Button>
              Ver productos
            </Button>
          </div>
        </Card>

        {/* RAISED CARD */}

        <Card variant="raised">
          <div className="dashboard-page__card-content">
            <h2>Tarjeta elevada</h2>

            <p>
              Contenido con mayor importancia visual.
            </p>

            <div className="dashboard-page__badges">
              <Badge
                variant="neutral"
                icon={<Archive />}
              >
                Archivado
              </Badge>

              <Badge
                variant="featured"
                icon={<Crown />}
              >
                Propietario
              </Badge>

              <Badge
                variant="outline"
                icon={<User />}
              >
                Miembro
              </Badge>
            </div>

            <Button variant="secondary">
              Ver detalles
            </Button>
          </div>
        </Card>

        {/* FEATURED CARD */}

        <Card variant="featured" padding="lg">
          <div className="dashboard-page__card-content">
            <Badge variant="warning" size="sm">
              Compra pendiente
            </Badge>

            <h2>Próxima compra</h2>

            <p>
              Tienes 8 productos pendientes.
            </p>
          </div>
        </Card>

        {/* OUTLINE CARD */}

        <Card variant="outline">
          <div className="dashboard-page__card-content">
            <h2>Tamaños de Badge</h2>

            <p>
              Indicadores adaptados a distintos espacios.
            </p>

            <div className="dashboard-page__badges">
              <Badge variant="success" size="sm">
                Disponible
              </Badge>

              <Badge variant="success" size="md">
                Disponible
              </Badge>
            </div>

            <Button variant="ghost">
              Más información
            </Button>
          </div>
        </Card>

      </div>

    </section>
  )
}
