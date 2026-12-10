
import { Outlet } from 'react-router'
import { House, Sprout } from 'lucide-react'

import { Sidebar } from '../Sidebar'
import { BottomNavigation } from '../BottomNavigation'

import { ThemeToggle } from '../../../shared/components/ThemeToggle'

import './HomeLayout.css'

export function HomeLayout() {
  const homeName = 'Mi hogar'

  return (
    <div className="home-layout">

      {/* SIDEBAR */}
      <Sidebar homeName={homeName} />

      {/* HEADER */}
      <header className="home-layout__header">

        {/* MOBILE BRAND */}
        <div className="home-layout__mobile-brand">
          <Sprout
            size={28}
            strokeWidth={2}
            aria-hidden="true"
          />

          <span>idunn</span>
        </div>

        {/* CURRENT HOME */}
        <div className="home-layout__home">
          <House
            size={20}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span className="home-layout__home-name">
            {homeName}
          </span>
        </div>

        {/* HEADER ACTIONS */}
        <div className="home-layout__header-actions">
          <ThemeToggle />
        </div>

      </header>

      {/* MAIN CONTENT */}
      <main className="home-layout__main">
        <div className="home-layout__content">
          <Outlet />
        </div>
      </main>

      {/* MOBILE NAVIGATION */}
      <BottomNavigation />

    </div>
  )
}
