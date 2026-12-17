
import { defineConfig } from 'vitest/config'

import react from '@vitejs/plugin-react'

/* =========================================
   IDUNN - VITEST CONFIGURATION
   ========================================= */

export default defineConfig({
  plugins: [
    react(),
  ],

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
        'src/features/inventory/utils/inventory.selectors.ts',
      ],

      exclude: [
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.types.ts',
        '**/*.d.ts',
        '**/tests/**',
      ],

      clean: true,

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
