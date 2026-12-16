
import {
  defineConfig,
} from 'vitest/config'

import react from '@vitejs/plugin-react'

/* ========================================
   IDUNN - VITEST CONFIGURATION
   ======================================== */

export default defineConfig({
  /* ======================================
     PLUGINS
     ====================================== */

  plugins: [
    react(),
  ],

  /* ======================================
     TEST CONFIGURATION
     ====================================== */

  test: {
    environment: 'node',

    globals: false,

    setupFiles: [
      './src/test/setup.ts',
    ],

    include: [
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
    ],

    clearMocks: true,

    restoreMocks: true,

    /* ====================================
       CODE COVERAGE
       ==================================== */

    coverage: {
      provider: 'v8',

      reporter: [
        'text',
        'html',
        'json-summary',
      ],

      reportsDirectory: './coverage',

      include: [
        'src/app/providers/HomeDataProvider/**/*.ts',
        'src/app/providers/HomeDataProvider/**/*.tsx',
      ],

      exclude: [
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.types.ts',
        '**/*.d.ts',
        '**/tests/**',
      ],

      clean: true,

      /* ==================================
         COVERAGE QUALITY GATES
         ================================== */

      thresholds: {
        perFile: false,

        statements: 95,

        branches: 90,

        functions: 100,

        lines: 95,
      },
    },
  },
})
