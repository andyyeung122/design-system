import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import path from 'node:path';

const dirname = import.meta.dirname;

export default defineConfig({
  root: dirname,
  cacheDir: '../../node_modules/.vite/packages/storybook-react',
  test: {
    watch: false,
    reporters: ['default'],
    projects: [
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
          // Nx's inferred test-storybook target expects this name.
          name: 'storybook',
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            // Every story (and its axe check) runs once per OS theme.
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
          setupFiles: ['./.storybook/vitest.setup.ts'],
        },
      },
    ],
  },
});
