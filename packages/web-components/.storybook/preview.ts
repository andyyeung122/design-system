import type { Preview } from '@storybook/web-components-vite';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    // Fail story tests on any axe violation (spec: zero a11y violations).
    a11y: { test: 'error' },
  },
};

export default preview;
