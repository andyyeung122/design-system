import { defineConfig } from 'vitest/config';

// Node unit tests only. Story (browser) tests run in storybook-host.
export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/packages/web-components',
  test: {
    watch: false,
    reporters: ['default'],
    name: 'unit',
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
});
