import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import path from 'node:path';

const dirname = import.meta.dirname;

export default defineConfig({
  root: dirname,
  cacheDir: '../../node_modules/.vite/packages/charts',
  test: {
    watch: false,
    reporters: ['default'],
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.spec.ts'],
        },
      },
      {
        plugins: [
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        // Pre-bundle D3 up front: discovering it mid-run makes Vite reload and fail the open test file.
        optimizeDeps: {
          include: [
            'd3-array',
            'd3-axis',
            'd3-scale',
            'd3-selection',
            'd3-shape',
          ],
        },
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }],
          },
          setupFiles: ['./.storybook/vitest.setup.ts'],
        },
      },
    ],
  },
});
