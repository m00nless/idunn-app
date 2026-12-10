
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
} from 'lucide-react'

import type { LucideIcon } from 'lucide-react'

export interface HomeNavigationItem {
  label: string
  shortLabel: string
  to: string
  icon: LucideIcon
  end: boolean
}

export const homeNavigation: HomeNavigationItem[] = [
  {
    label: 'Inicio',
    shortLabel: 'Inicio',
    to: '.',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Despensa',
    shortLabel: 'Despensa',
    to: 'inventory',
    icon: Package,
    end: false,
  },
  {
    label: 'Lista de la compra',
    shortLabel: 'Compra',
    to: 'shopping',
    icon: ShoppingCart,
    end: false,
  },
]
