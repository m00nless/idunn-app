
import { Outlet } from 'react-router'

import { Sidebar } from '../Sidebar'
import { BottomNavigation } from '../BottomNavigation'

import './HomeLayout.css'

export function HomeLayout() {
  const homeName = 'Mi hogar'

  return (
    <div className="home-layout">

      <Sidebar homeName={homeName} />

      {/* Cabecera */}
      <header className="home-layout__header">
        <span className="home-layout__mobile-brand">
          idunn
        </span>

        <span className="home-layout__home-name">
          {homeName}
        </span>
      </header>

      {/* Contenido de la página */}
      <main className="home-layout__main">
        <div className="home-layout__content">
          <Outlet />
        </div>
      </main>

      <BottomNavigation />

    </div>
  )
}