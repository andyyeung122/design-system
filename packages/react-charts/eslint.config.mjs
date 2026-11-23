import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  {
    files: ['**/*.json'],
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          ignoredFiles: [
            '{projectRoot}/eslint.config.{js,cjs,mjs,ts,cts,mts}',
            '{projectRoot}/vitest.config.{js,ts,mjs,mts}',
          ],
          // Passed-on peers: imported by @design-system/react and @design-system/charts, which
          // this package wraps, so consumers must install them (SPEC-react-charts decision 3).
          ignoredDependencies: [
            'react',
            'd3-array',
            'd3-axis',
            'd3-scale',
            'd3-selection',
            'd3-shape',
          ],
        },
      ],
    },
    languageOptions: {
      parser: await import('jsonc-eslint-parser'),
    },
  },
  {
    ignores: ['**/out-tsc'],
  },
];
