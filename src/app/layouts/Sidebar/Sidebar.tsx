
import { NavLink } from 'react-router'
import { House, Leaf, Sprout } from 'lucide-react'

import { homeNavigation } from '../../navigation/homeNavigation'

import './Sidebar.css'

interface SidebarProps {
  homeName?: string
}

export function Sidebar({
  homeName = 'Mi hogar',
}: SidebarProps) {
  return (
    <aside className="idunn-sidebar">

      {/* Identidad de marca */}
      <div className="idunn-sidebar__brand">
        <Sprout
          size={32}
          strokeWidth={2}
          aria-hidden="true"
        />

        <span>idunn</span>
      </div>

      {/* Hogar actual */}
      <div className="idunn-sidebar__home">
        <div className="idunn-sidebar__home-icon">
          <House size={20} aria-hidden="true" />
        </div>

        <div className="idunn-sidebar__home-info">
          <span className="idunn-sidebar__home-name">
            {homeName}
          </span>

          <span className="idunn-sidebar__home-description">
            Hogar compartido
          </span>
        </div>
      </div>

      {/* Navegación principal */}
      <nav
        className="idunn-sidebar__navigation"
        aria-label="Navegación lateral"
      >
        <span className="idunn-sidebar__section-title">
          General
        </span>

        {homeNavigation.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'idunn-sidebar__link',
                  isActive && 'is-active',
                ]
                  .filter(Boolean)
                  .join(' ')
              }
            >
              <Icon
                size={20}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      {/* Pie del menú */}
      <footer className="idunn-sidebar__footer">
        <Leaf size={20} aria-hidden="true" />

        <div className="idunn-sidebar__footer-info">
          <span>Idunn App</span>
          <small>Tu hogar, en equilibrio.</small>
        </div>
      </footer>

    </aside>
  )
}
