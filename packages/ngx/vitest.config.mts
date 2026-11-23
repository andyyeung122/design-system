import angular from '@analogjs/vite-plugin-angular';
import { playwright } from '@vitest/browser-playwright';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/packages/ngx',
  plugins: [
    angular({ tsconfig: resolve(import.meta.dirname, 'tsconfig.spec.json') }),
  ],
  test: {
    watch: false,
    reporters: ['default'],
    projects: [
      {
        extends: true,
        // Package and dist checks read files: Node.
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/deps.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          // The form elements need ElementInternals: real Chromium, not jsdom.
          name: 'browser',
          include: ['src/**/*.spec.ts'],
          exclude: ['src/deps.spec.ts'],
          setupFiles: ['src/test-setup.ts'],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
