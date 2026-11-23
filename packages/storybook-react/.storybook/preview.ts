import type { Preview } from '@storybook/react-vite';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    // Fail story tests on any axe violation, the same as the host.
    a11y: { test: 'error' },
  },
};

export default preview;
