import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mergeConfig } from 'vite';

import type { StorybookConfig } from '@storybook/web-components-vite';

// The one Storybook for web-components and charts. Stories stay next to their components;
// their titles ("Components/…", "Charts/…") make the sidebar groups.
const config: StorybookConfig = {
  stories: [
    '../../web-components/src/lib/**/*.@(mdx|stories.@(js|ts))',
    '../../charts/src/lib/**/*.@(mdx|stories.@(js|ts))',
    // Whole example screens: the components plus app layout from the Tailwind preset.
    '../src/**/*.stories.ts',
  ],
  // Sample icons for the Icon story (iconConfig.path = '/icons').
  staticDirs: [{ from: '../../web-components/stories/icons', to: '/icons' }],
  addons: [
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-vitest'),
  ],
  // The example screens are styled the way an app would be: Tailwind with the tokens preset.
  viteFinal: async (config) => {
    const { default: tailwindcss } = await import('tailwindcss');
    const tailwindConfig = join(
      dirname(fileURLToPath(import.meta.url)),
      '../tailwind.config.cjs',
    );
    return mergeConfig(config, {
      css: { postcss: { plugins: [tailwindcss({ config: tailwindConfig })] } },
    });
  },
  framework: {
    name: getAbsolutePath('@storybook/web-components-vite'),
    options: {},
  },
  // The React Storybook (npm run storybook:react) shows up as the "React" section. Dev only:
  // there's no deployed React Storybook yet, so a static host build has no ref.
  refs: (
    _config,
    { configType },
  ): Record<string, { title: string; url: string }> => {
    if (configType === 'DEVELOPMENT') {
      return { react: { title: 'React', url: 'http://localhost:4403' } };
    }
    return {};
  },
};

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

export default config;
