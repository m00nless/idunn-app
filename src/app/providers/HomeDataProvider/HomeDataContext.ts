
import { createContext } from 'react'

import type {
  HomeDataState,
  HomeDataAction,
  HomeMutationResult,
} from './homeData.types'

/* ========================================
   IDUNN - HOME DATA CONTEXT
   ======================================== */

/* ========================================
   CONTEXT CONTRACT
   ======================================== */

export interface HomeDataContextValue {
  readonly state: HomeDataState

  readonly executeAction: (
    action: HomeDataAction,
  ) => HomeMutationResult

  readonly resetDemo: () => HomeMutationResult
}

/* ========================================
   CONTEXT
   ======================================== */

export const HomeDataContext =
  createContext<HomeDataContextValue | null>(
    null,
  )
