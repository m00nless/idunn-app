
import { Moon, Sun } from 'lucide-react'

import { useTheme } from '../../../app/providers/ThemeProvider'

import './ThemeToggle.css'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  const isDark = theme === 'dark'

  const label = isDark
    ? 'Activar tema claro'
    : 'Activar tema oscuro'

  return (
    <button
      type="button"
      className="idunn-theme-toggle"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {isDark ? (
        <Sun
          size={22}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      ) : (
        <Moon
          size={22}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      )}
    </button>
  )
}
