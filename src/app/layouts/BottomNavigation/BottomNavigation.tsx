
import { NavLink } from 'react-router'

import { homeNavigation } from '../../navigation/homeNavigation'

import './BottomNavigation.css'

export function BottomNavigation() {
  return (
    <nav
      className="idunn-bottom-nav"
      aria-label="Navegación móvil"
    >
      {homeNavigation.map((item) => {
        const Icon = item.icon

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              [
                'idunn-bottom-nav__link',
                isActive && 'is-active',
              ]
                .filter(Boolean)
                .join(' ')
            }
          >
            <Icon
              size={24}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span className="idunn-bottom-nav__label">
              {item.shortLabel}
            </span>
          </NavLink>
        )
      })}
    </nav>
  )
}
