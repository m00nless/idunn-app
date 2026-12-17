
import type {
  HomeDataState,
  HomeDataAction,
  HomeMutationResult,
} from './homeData.types'

import {
  applyHomeDataAction,
  cloneHomeDataState,
} from './homeData.reducer'

/* ========================================
   IDUNN - HOME DATA STORE
   ======================================== */

/* ========================================
   STORE CONTRACT
   ======================================== */

export type HomeDataListener = () => void

export interface HomeDataStore {
  readonly getSnapshot: () => HomeDataState

  readonly getInitialSnapshot: () => HomeDataState

  readonly subscribe: (
    listener: HomeDataListener,
  ) => () => void

  readonly executeAction: (
    action: HomeDataAction,
  ) => HomeMutationResult

  readonly resetDemo: () => HomeMutationResult
}

/* ========================================
   STORE FACTORY
   ======================================== */

export function createHomeDataStore(
  initialState: HomeDataState,
): HomeDataStore {
  /* ======================================
     INTERNAL STATE
     ====================================== */

  const initialSnapshot =
    cloneHomeDataState(initialState)

  let currentState =
    cloneHomeDataState(initialSnapshot)

  const listeners =
    new Set<HomeDataListener>()

  /* ======================================
     SNAPSHOTS
     ====================================== */

  function getSnapshot(): HomeDataState {
    return currentState
  }

  function getInitialSnapshot(): HomeDataState {
    return initialSnapshot
  }

  /* ======================================
     SUBSCRIPTIONS
     ====================================== */

  function subscribe(
    listener: HomeDataListener,
  ): () => void {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  /* ======================================
     CHANGE NOTIFICATION
     ====================================== */

  function notifyListeners(): void {
    const currentListeners = Array.from(
      listeners,
    )

    for (const listener of currentListeners) {
      if (listeners.has(listener)) {
        listener()
      }
    }
  }

  /* ======================================
     ACTION EXECUTION
     ====================================== */

  function executeAction(
    action: HomeDataAction,
  ): HomeMutationResult {
    const previousState = currentState

    const result = applyHomeDataAction(
      previousState,
      action,
    )

    if (result.status !== 'success') {
      return result
    }

    if (result.state === previousState) {
      return result
    }

    currentState = result.state

    notifyListeners()

    return result
  }

  /* ======================================
     DEMO RESET
     ====================================== */

  function resetDemo(): HomeMutationResult {
    return executeAction({
      type: 'home/reset',

      payload: {
        initialState: initialSnapshot,
      },
    })
  }

  /* ======================================
     PUBLIC API
     ====================================== */

  return {
    getSnapshot,

    getInitialSnapshot,

    subscribe,

    executeAction,

    resetDemo,
  }
}
