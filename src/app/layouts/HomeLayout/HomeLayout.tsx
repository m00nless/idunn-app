
import { NavLink, Outlet } from 'react-router'

import { Sidebar } from '../Sidebar'
import { homeNavigation } from '../../navigation/homeNavigation'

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

      {/* Contenido */}
      <main className="home-layout__main">
        <div className="home-layout__content">
          <Outlet />
        </div>
      </main>

      {/* Navegación móvil */}
      <nav
        className="home-layout__bottom-nav"
        aria-label="Navegación móvil"
      >
        {homeNavigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `home-layout__bottom-link${
                isActive ? ' is-active' : ''
              }`
            }
          >
            {item.shortLabel}
          </NavLink>
        ))}
      </nav>

    </div>
  )
}
