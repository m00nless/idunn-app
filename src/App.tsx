import { useNavigate } from 'react-router'

import { AppRouter } from './app/router/AppRouter'
import { Button } from './shared/components/Button'

function App() {
  const navigate = useNavigate()

  return (
    <div
      style={{
        maxWidth: 'var(--content-max-width)',
        margin: '0 auto',
        padding: 'var(--space-6)',
      }}
    >
      <header>
        <h1>idunn</h1>

        <nav
          aria-label="Navegación principal"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
            margin: 'var(--space-6) 0',
          }}
        >
          <Button
            onClick={() => navigate('/homes/demo')}
          >
            Inicio
          </Button>

          <Button
            onClick={() => navigate('/homes/demo/inventory')}
          >
            Despensa
          </Button>

          <Button
            onClick={() => navigate('/homes/demo/shopping')}
          >
            Compra
          </Button>
        </nav>
      </header>

      <main>
        <AppRouter />
      </main>
    </div>
  )
}

export default App