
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
        'src/features/dashboard/utils/dashboard.selectors.ts',
        'src/features/dashboard/utils/dashboard.utils.ts',
        'src/features/dashboard/hooks/useDashboard.ts',
        'src/features/dashboard/pages/DashboardPage.tsx',
        'src/features/dashboard/components/LowStockList/LowStockList.tsx',
        'src/features/dashboard/components/ShoppingOverview/ShoppingOverview.tsx',
        'src/features/shopping/utils/shopping.selectors.ts',
        'src/features/shopping/hooks/useShoppingList.ts',
        'src/features/shopping/pages/ShoppingPage.tsx',
        'src/features/shopping/actions/addShoppingItem.ts',
        'src/features/inventory/utils/inventoryShopping.utils.ts',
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
