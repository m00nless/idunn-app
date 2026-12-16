
import {
  afterEach,
} from 'vitest'

import '@testing-library/jest-dom/vitest'

/* ========================================
   IDUNN - GLOBAL TEST SETUP
   ======================================== */

/* ========================================
   REACT DOM CLEANUP
   ======================================== */

if (typeof document !== 'undefined') {
  afterEach(async () => {
    const { cleanup } = await import(
      '@testing-library/react'
    )

    cleanup()
  })
}
