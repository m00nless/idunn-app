import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'

import './DashboardPage.css'

export function DashboardPage() {
  return (
    <section className="dashboard-page">

      <header className="dashboard-page__header">
        <h1>Tu hogar, tu equilibrio.</h1>

        <p>
          Todo lo que necesitas, en un solo lugar.
        </p>
      </header>

      <div className="dashboard-page__grid">

        <Card variant="default">
          <div className="dashboard-page__card-content">
            <h2>Tarjeta estándar</h2>

            <p>
              Información general de tu hogar.
            </p>

            <Button>
              Ver productos
            </Button>
          </div>
        </Card>

        <Card variant="raised">
          <div className="dashboard-page__card-content">
            <h2>Tarjeta elevada</h2>

            <p>
              Contenido con mayor importancia visual.
            </p>

            <Button variant="secondary">
              Ver detalles
            </Button>
          </div>
        </Card>

        <Card variant="featured" padding="lg">
          <div className="dashboard-page__card-content">
            <h2>Próxima compra</h2>

            <p>
              Tienes 8 productos pendientes.
            </p>
          </div>
        </Card>

        <Card variant="outline">
          <div className="dashboard-page__card-content">
            <h2>Tarjeta de contorno</h2>

            <p>
              Información secundaria del hogar.
            </p>

            <Button variant="ghost">
              Más información
            </Button>
          </div>
        </Card>

      </div>

    </section>
  )
}
