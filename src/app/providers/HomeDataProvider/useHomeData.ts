
import {
  useContext,
} from 'react'

import {
  HomeDataContext,
} from './HomeDataContext'

import type {
  HomeDataContextValue,
} from './HomeDataContext'

/* ========================================
   IDUNN - USE HOME DATA
   ======================================== */

/**
 * Provides access to the shared home state
 * and its available mutation operations.
 *
 * Must be used within a HomeDataProvider.
 */
export function useHomeData(): HomeDataContextValue {
  const context = useContext(HomeDataContext)

  if (context === null) {
    throw new Error(
      'useHomeData must be used within a HomeDataProvider',
    )
  }

  return context
}
