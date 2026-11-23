import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent } from 'storybook/test';
import type { DsTooltip } from './tooltip.js';
import './tooltip.js';

const meta: Meta = {
  title: 'Components/Tooltip',
  component: 'ds-tooltip',
  render: () =>
    `<ds-tooltip text="Copy to clipboard"><button>Copy</button></ds-tooltip>`,
};
export default meta;
type Story = StoryObj;

const tip = (el: HTMLElement) => el.querySelector('ds-tooltip') as DsTooltip;
const anchor = (el: HTMLElement) =>
  el.querySelector('button') as HTMLButtonElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(tip(canvasElement).visible).toBe(false);
    await userEvent.hover(anchor(canvasElement));
    await expect(tip(canvasElement).visible).toBe(true);
    await userEvent.unhover(anchor(canvasElement));
    await expect(tip(canvasElement).visible).toBe(false);
  },
};

export const FocusAndEscape: Story = {
  play: async ({ canvasElement }) => {
    anchor(canvasElement).focus();
    await expect(tip(canvasElement).visible).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect(tip(canvasElement).visible).toBe(false);
    anchor(canvasElement).blur();
  },
};

export const Described: Story = {
  render: () =>
    `<ds-tooltip text="Saves a draft"><button aria-describedby="hint">Save</button></ds-tooltip><p id="hint">Ctrl+S</p>`,
  play: async ({ canvasElement }) => {
    const role = canvasElement.querySelector('[role="tooltip"]') as HTMLElement;
    await expect(role).toHaveTextContent('Saves a draft');
    // Existing descriptions are kept, the tooltip is added.
    await expect(
      anchor(canvasElement).getAttribute('aria-describedby')?.split(' '),
    ).toEqual(['hint', role.id]);
    tip(canvasElement).text = 'Saved';
    await expect(role).toHaveTextContent('Saved');
  },
};
