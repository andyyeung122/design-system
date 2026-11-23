import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { formContract } from '../../../.storybook/helpers.js';
import type { DsRadio, DsRadioGroup } from './radio-group.js';
import './radio-group.js';

const meta: Meta = {
  title: 'Components/Radio Group',
  component: 'ds-radio-group',
  subcomponents: { Radio: 'ds-radio' },
  render: () => `
    <ds-radio-group label="Size" name="size">
      <ds-radio value="s">Small</ds-radio>
      <ds-radio value="m">Medium</ds-radio>
      <ds-radio value="l" disabled>Large</ds-radio>
      <ds-radio value="xl">Extra large</ds-radio>
    </ds-radio-group>`,
};
export default meta;
type Story = StoryObj;

const group = (el: HTMLElement) =>
  el.querySelector('ds-radio-group') as DsRadioGroup;
const radio = (el: HTMLElement, value: string) =>
  el.querySelector(`ds-radio[value="${value}"]`) as DsRadio;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(radio(canvasElement, 'm'));
    await expect(group(canvasElement).value).toBe('m');
    await expect(radio(canvasElement, 'm')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(radio(canvasElement, 'l'));
    await expect(group(canvasElement).value).toBe('m'); // disabled radio can't be chosen
  },
};

export const FormParticipation: Story = {
  render: () => `
    <form>
      <ds-radio-group label="Plan" name="plan" required>
        <ds-radio value="free" checked>Free</ds-radio>
        <ds-radio value="pro">Pro</ds-radio>
      </ds-radio-group>
    </form>`,
  play: formContract<DsRadioGroup>({
    tag: 'ds-radio-group',
    name: 'plan',
    initial: 'free',
    edit: async (h) =>
      userEvent.click(h.querySelector('ds-radio[value="pro"]') as DsRadio),
    edited: 'pro',
    // A user can't unselect a radio; clear it the way a script would.
    empty: async (h) => {
      h.value = '';
    },
  }),
};

export const Keyboard: Story = {
  play: async ({ canvasElement, step }) => {
    const value = () => group(canvasElement).value;
    const focused = () => (document.activeElement as DsRadio).value;

    radio(canvasElement, 's').focus();
    await step('arrows move and select, skipping disabled', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect([value(), focused()]).toEqual(['m', 'm']);
      await userEvent.keyboard('{ArrowRight}');
      await expect(value()).toBe('xl');
    });
    await step('arrows wrap', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect(value()).toBe('s');
      await userEvent.keyboard('{ArrowUp}');
      await expect(value()).toBe('xl');
    });
    await step('Home and End jump to the ends', async () => {
      await userEvent.keyboard('{Home}');
      await expect(value()).toBe('s');
      await userEvent.keyboard('{End}');
      await expect(value()).toBe('xl');
    });
  },
};

export const TabOrder: Story = {
  render: () => `
    <button>Before</button>
    <ds-radio-group label="Size" name="size">
      <ds-radio value="s">Small</ds-radio>
      <ds-radio value="m" checked>Medium</ds-radio>
    </ds-radio-group>
    <button>After</button>`,
  play: async ({ canvasElement }) => {
    (canvasElement.querySelector('button') as HTMLButtonElement).focus();
    await userEvent.tab();
    await expect(document.activeElement).toBe(radio(canvasElement, 'm'));
    await userEvent.tab();
    await expect(document.activeElement).toHaveTextContent('After');
  },
};

export const Events: Story = {
  play: async ({ canvasElement }) => {
    const onInput = fn((e: Event) => {
      expect(e.bubbles && e.composed).toBe(true);
      expect((e.target as DsRadioGroup).value).toBe('s');
    });
    const onChange = fn();
    canvasElement.addEventListener('input', onInput);
    canvasElement.addEventListener('change', onChange);
    await userEvent.click(radio(canvasElement, 's'));
    await userEvent.click(radio(canvasElement, 's')); // already selected: no event
    await expect(onInput).toHaveBeenCalledTimes(1);
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};
