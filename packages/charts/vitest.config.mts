import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

// Node unit tests, plus the theme tests in Chromium with a light and a dark OS setting.
// Story (interaction and axe) tests run in storybook-host.
export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/packages/charts',
  // Pre-bundle D3 up front: discovering it mid-run makes Vite reload and fail the open test file.
  optimizeDeps: {
    include: ['d3-array', 'd3-axis', 'd3-scale', 'd3-selection', 'd3-shape'],
  },
  test: {
    watch: false,
    reporters: ['default'],
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.spec.ts'],
          exclude: ['src/**/*.browser.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'theme',
          include: ['src/**/*.browser.spec.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [
              { browser: 'chromium', name: 'light' },
              {
                browser: 'chromium',
                name: 'dark',
                provider: playwright({
                  contextOptions: { colorScheme: 'dark' },
                }),
              },
            ],
          },
        },
      },
    ],
  },
});
