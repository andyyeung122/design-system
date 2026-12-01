import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

import type { StorybookConfig } from '@storybook/react-vite';

// The React Storybook (port 4403), composed into storybook-host as its "React" section.
const config: StorybookConfig = {
  stories: ['../src/**/*.@(mdx|stories.tsx)'],
  // Sample icons for the Icon story (iconConfig.path = '/icons').
  staticDirs: [{ from: '../../web-components/stories/icons', to: '/icons' }],
  addons: [
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-vitest'),
  ],
  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },
  // Props tables come from the custom-elements manifest (preview.ts); docgen can't read dist.
  typescript: { reactDocgen: false },
};

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

export default config;
