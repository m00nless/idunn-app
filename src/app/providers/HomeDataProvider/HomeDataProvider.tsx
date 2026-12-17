
import {
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'

import type {
  ReactNode,
} from 'react'

import {
  HomeDataContext,
} from './HomeDataContext'

import type {
  HomeDataContextValue,
} from './HomeDataContext'

import type {
  HomeDataState,
} from './homeData.types'

import {
  createDemoHomeDataState,
} from './homeData.initialState'

import {
  createHomeDataStore,
} from './homeData.store'

/* ========================================
   IDUNN - HOME DATA PROVIDER
   ======================================== */

/* ========================================
   PROVIDER PROPS
   ======================================== */

export interface HomeDataProviderProps {
  children: ReactNode

  initialState?: HomeDataState
}

/* ========================================
   PROVIDER
   ======================================== */

export function HomeDataProvider({
  children,
  initialState,
}: HomeDataProviderProps) {
  /* ======================================
     STORE INITIALIZATION
     ====================================== */

  const [store] = useState(() =>
    createHomeDataStore(
      initialState ?? createDemoHomeDataState(),
    ),
  )

  /* ======================================
     STORE SUBSCRIPTION
     ====================================== */

  const state = useSyncExternalStore(
    store.subscribe,

    store.getSnapshot,

    store.getInitialSnapshot,
  )

  /* ======================================
     CONTEXT VALUE
     ====================================== */

  const contextValue =
    useMemo<HomeDataContextValue>(
      () => ({
        state,

        executeAction: store.executeAction,

        resetDemo: store.resetDemo,
      }),

      [state, store],
    )

  /* ======================================
     CONTEXT PROVIDER
     ====================================== */

  return (
    <HomeDataContext.Provider
      value={contextValue}
    >
      {children}
    </HomeDataContext.Provider>
  )
}
