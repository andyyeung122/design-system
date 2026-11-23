import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import type { DsTabs } from './tabs.js';
import './tabs.js';

const meta: Meta = {
  title: 'Components/Tabs',
  component: 'ds-tabs',
  subcomponents: { TabPanel: 'ds-tab-panel' },
  render: () => `
    <ds-tabs label="Settings">
      <ds-tab-panel label="General"><p>General settings</p></ds-tab-panel>
      <ds-tab-panel label="Privacy"><p>Privacy settings</p></ds-tab-panel>
      <ds-tab-panel label="Billing"><p>Billing settings</p></ds-tab-panel>
    </ds-tabs>`,
};
export default meta;
type Story = StoryObj;

const tabsEl = (el: HTMLElement) => el.querySelector('ds-tabs') as DsTabs;
const tabs = (t: DsTabs) =>
  [
    ...(t.shadowRoot?.querySelectorAll('[role="tab"]') ?? []),
  ] as HTMLButtonElement[];
const visiblePanelText = (t: DsTabs) =>
  (t.shadowRoot?.querySelector('slot') as HTMLSlotElement)
    .assignedElements()
    .map((p) => p.textContent?.trim());

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const t = tabsEl(canvasElement);
    await expect(tabs(t).map((b) => b.textContent)).toEqual([
      'General',
      'Privacy',
      'Billing',
    ]);
    await expect(visiblePanelText(t)).toEqual(['General settings']);
    await userEvent.click(tabs(t)[1]);
    await expect(t.selected).toBe(1);
    await expect(visiblePanelText(t)).toEqual(['Privacy settings']);
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement, step }) => {
    const t = tabsEl(canvasElement);
    const focusedTab = () => t.shadowRoot?.activeElement?.textContent;
    tabs(t)[0].focus();

    await step('arrows move, activate and wrap', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect([t.selected, focusedTab()]).toEqual([1, 'Privacy']);
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
      await expect([t.selected, focusedTab()]).toEqual([2, 'Billing']);
    });
    await step('Home and End jump to the ends', async () => {
      await userEvent.keyboard('{Home}');
      await expect(t.selected).toBe(0);
      await userEvent.keyboard('{End}');
      await expect(t.selected).toBe(2);
    });
    await step('only the active panel is shown', async () => {
      await expect(visiblePanelText(t)).toEqual(['Billing settings']);
    });
  },
};

export const Aria: Story = {
  play: async ({ canvasElement }) => {
    const t = tabsEl(canvasElement);
    t.selected = 2;
    const [a, , c] = tabs(t);
    const panel = t.shadowRoot?.querySelector(
      '[role="tabpanel"]',
    ) as HTMLElement;
    await expect(c).toHaveAttribute('aria-selected', 'true');
    await expect(a).toHaveAttribute('aria-selected', 'false');
    await expect(c).toHaveAttribute('aria-controls', 'panel');
    await expect(panel).toHaveAttribute('aria-labelledby', c.id);
    await expect(tabs(t).map((b) => b.tabIndex)).toEqual([-1, -1, 0]);
  },
};

export const Events: Story = {
  play: async ({ canvasElement }) => {
    const t = tabsEl(canvasElement);
    const onChange = fn((e: CustomEvent<{ index: number }>) => {
      expect(e.detail.index).toBe(2);
    });
    canvasElement.addEventListener('ds-tab-change', onChange);
    await userEvent.click(tabs(t)[2]);
    await userEvent.click(tabs(t)[2]); // already active: no event
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};

export const DynamicPanels: Story = {
  play: async ({ canvasElement }) => {
    const t = tabsEl(canvasElement);
    const panel = document.createElement('ds-tab-panel');
    panel.label = 'Advanced';
    t.append(panel);
    await waitFor(() =>
      expect(tabs(t).map((b) => b.textContent)).toContain('Advanced'),
    );
    t.querySelector('ds-tab-panel')?.setAttribute('label', 'Main');
    await waitFor(() => expect(tabs(t)[0].textContent).toBe('Main'));
  },
};
