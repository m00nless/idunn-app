
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',

    globals: false,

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
        'src/app/providers/HomeDataProvider/homeData.reducer.ts',
        'src/app/providers/HomeDataProvider/reducers/**/*.ts',
        'src/features/shopping/utils/shopping.selectors.ts',
      ],

      exclude: [
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.types.ts',
      ],
    },
  },
})
