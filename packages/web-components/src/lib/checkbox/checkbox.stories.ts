import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { formContract } from '../../../.storybook/helpers.js';
import type { DsCheckbox } from './checkbox.js';
import './checkbox.js';

const meta: Meta = {
  title: 'Components/Checkbox',
  component: 'ds-checkbox',
  render: () => `<ds-checkbox label="Subscribe" name="sub"></ds-checkbox>`,
};
export default meta;
type Story = StoryObj;

const native = (host: HTMLElement) =>
  host.shadowRoot?.querySelector('input') as HTMLInputElement;
const first = (el: HTMLElement) =>
  el.querySelector('ds-checkbox') as DsCheckbox;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    await userEvent.click(native(host));
    await expect(host.checked).toBe(true);
  },
};

export const FormParticipation: Story = {
  render: () =>
    `<form><ds-checkbox label="I accept" name="tos" value="yes" checked required></ds-checkbox></form>`,
  play: formContract<DsCheckbox>({
    tag: 'ds-checkbox',
    name: 'tos',
    initial: 'yes',
    edit: async (h) => userEvent.click(native(h)),
    edited: null,
    empty: async (h) => userEvent.click(native(h)),
  }),
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    host.focus();
    await expect(host.shadowRoot?.activeElement).toBe(native(host));
    await userEvent.keyboard(' ');
    await expect(host.checked).toBe(true);
    await userEvent.keyboard(' ');
    await expect(host.checked).toBe(false);
  },
};

export const Events: Story = {
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    const onInput = fn((e: Event) => {
      expect(e.bubbles && e.composed).toBe(true);
      expect((e.target as DsCheckbox).checked).toBe(true);
    });
    const onChange = fn((e: Event) =>
      expect(e.bubbles && e.composed).toBe(true),
    );
    canvasElement.addEventListener('input', onInput);
    canvasElement.addEventListener('change', onChange);
    await userEvent.click(native(host));
    await expect(onInput).toHaveBeenCalledTimes(1);
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};

export const Indeterminate: Story = {
  render: () =>
    `<ds-checkbox label="Select all" name="all" indeterminate></ds-checkbox>`,
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    await expect(native(host).indeterminate).toBe(true);
    await userEvent.click(native(host));
    await expect(host.indeterminate).toBe(false);
    await expect(native(host).indeterminate).toBe(false);
  },
};
