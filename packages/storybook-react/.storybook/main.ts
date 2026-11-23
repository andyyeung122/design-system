import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

import type { StorybookConfig } from '@storybook/react-vite';

// The React Storybook (port 4403), composed into storybook-host as its "React" section.
const config: StorybookConfig = {
  stories: ['../src/**/*.@(mdx|stories.tsx)'],
  addons: [
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-vitest'),
  ],
  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },
  typescript: {
    reactDocgen: 'react-docgen-typescript',
    reactDocgenTypescriptOptions: {
      // Keep the wrappers' own props; drop the ~250 HTML attributes from @types/react.
      propFilter: (prop) =>
        prop.parent
          ? !/node_modules\/@types\/react/.test(prop.parent.fileName)
          : true,
    },
  },
};

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

export default config;
