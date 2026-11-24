import type { Preview } from '@storybook/react-vite';
import { createElement } from 'react';
import { manifestArgTypes } from './manifest-arg-types';
// What an app loads: the tokens with light, dark and data-theme. Components also work without it.
import '@design-system/tokens/tokens.css';

const preview: Preview = {
  tags: ['autodocs'],
  argTypesEnhancers: [manifestArgTypes],
  globalTypes: {
    theme: {
      description: 'Colour theme: follow the OS, or force one with data-theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'os', title: 'Follow OS' },
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'os' },
  decorators: [
    (Story, { globals }) => {
      const root = document.documentElement;
      if (globals['theme'] === 'light' || globals['theme'] === 'dark') {
        root.dataset['theme'] = globals['theme'];
      } else {
        delete root.dataset['theme'];
      }
      return createElement(Story);
    },
  ],
  parameters: {
    // Fail story tests on any axe violation, the same as the host.
    a11y: { test: 'error' },
  },
};

export default preview;
