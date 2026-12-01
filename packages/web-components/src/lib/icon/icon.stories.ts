import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { iconConfig, type DsIcon } from './icon.js';

// Served by storybook-host's staticDirs; a host app sets this to wherever it hosts its icons.
// Relative, so it also works when Storybook is served from a subpath (GitHub Pages: /<repo>/).
iconConfig.path = './icons/';

const meta: Meta = {
  title: 'Components/Icon',
  component: 'ds-icon',
  render: () => `<ds-icon src="check"></ds-icon>`,
};
export default meta;
type Story = StoryObj;

const img = (el: HTMLElement) =>
  el.querySelector('ds-icon')?.shadowRoot?.querySelector('img') as HTMLImageElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(img(canvasElement).getAttribute('src')).toBe('./icons/check.svg');
    // No label: decorative, hidden from assistive tech.
    await expect(img(canvasElement).alt).toBe('');
  },
};

export const Labelled: Story = {
  render: () => `<ds-icon src="check" label="Approved"></ds-icon>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-icon') as DsIcon;
    await expect(img(canvasElement).alt).toBe('Approved');
    host.src = 'other';
    await expect(img(canvasElement).getAttribute('src')).toBe('./icons/other.svg');
    host.removeAttribute('src');
    await expect(img(canvasElement).hasAttribute('src')).toBe(false);
    host.src = 'check';
  },
};
