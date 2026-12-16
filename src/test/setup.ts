
import { afterEach } from 'vitest'

import '@testing-library/jest-dom/vitest'

/* =========================================
   IDUNN - GLOBAL TEST SETUP
   ========================================= */

/* =========================================
   DOM ENVIRONMENT
   ========================================= */

if (typeof document !== 'undefined') {

  /* =======================================
     HTML DIALOG COMPATIBILITY
     ======================================= */

  if (typeof HTMLDialogElement !== 'undefined') {
    const dialogPrototype =
      HTMLDialogElement.prototype

    if (
      typeof dialogPrototype.showModal !== 'function'
    ) {
      Object.defineProperty(
        dialogPrototype,
        'showModal',
        {
          configurable: true,
          writable: true,

          value: function (
            this: HTMLDialogElement,
          ): void {
            this.setAttribute('open', '')
          },
        },
      )
    }

    if (
      typeof dialogPrototype.close !== 'function'
    ) {
      Object.defineProperty(
        dialogPrototype,
        'close',
        {
          configurable: true,
          writable: true,

          value: function (
            this: HTMLDialogElement,
            returnValue?: string,
          ): void {
            if (!this.open) {
              return
            }

            if (returnValue !== undefined) {
              this.returnValue = returnValue
            }

            this.removeAttribute('open')

            this.dispatchEvent(
              new Event('close'),
            )
          },
        },
      )
    }
  }

  /* =======================================
     REACT TESTING LIBRARY CLEANUP
     ======================================= */

  afterEach(async () => {
    const { cleanup } = await import(
      '@testing-library/react'
    )

    cleanup()
  })
}
