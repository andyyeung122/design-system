import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { formContract } from '../../../.storybook/helpers.js';
import type { DsSwitch } from './switch.js';
import './switch.js';

const meta: Meta = {
  title: 'Components/Switch',
  component: 'ds-switch',
  render: () => `<ds-switch label="Wi-Fi" name="wifi"></ds-switch>`,
};
export default meta;
type Story = StoryObj;

const native = (host: HTMLElement) =>
  host.shadowRoot?.querySelector('input') as HTMLInputElement;
const first = (el: HTMLElement) => el.querySelector('ds-switch') as DsSwitch;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    await expect(native(host)).toHaveAttribute('role', 'switch');
    await userEvent.click(native(host));
    await expect(host.checked).toBe(true);
    await expect(native(host)).toBeChecked();
  },
};

export const FormParticipation: Story = {
  render: () =>
    `<form><ds-switch label="Alerts" name="alerts" required></ds-switch></form>`,
  play: formContract<DsSwitch>({
    tag: 'ds-switch',
    name: 'alerts',
    initial: null,
    edit: async (h) => userEvent.click(native(h)),
    edited: 'on',
    // After reset the switch is off again, which is its empty state.
    empty: async () => undefined,
  }),
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    host.focus();
    await userEvent.keyboard(' ');
    await expect(host.checked).toBe(true);
  },
};

export const Events: Story = {
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    const onChange = fn((e: Event) => {
      expect(e.bubbles && e.composed).toBe(true);
      expect((e.target as DsSwitch).checked).toBe(true);
    });
    const onInput = fn();
    canvasElement.addEventListener('input', onInput);
    canvasElement.addEventListener('change', onChange);
    await userEvent.click(native(host));
    await expect(onInput).toHaveBeenCalledTimes(1);
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};
