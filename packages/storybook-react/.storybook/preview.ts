import type { Preview } from '@storybook/react-vite';
import { manifestArgTypes } from './manifest-arg-types';

const preview: Preview = {
  tags: ['autodocs'],
  argTypesEnhancers: [manifestArgTypes],
  parameters: {
    // Fail story tests on any axe violation, the same as the host.
    a11y: { test: 'error' },
  },
};

export default preview;
