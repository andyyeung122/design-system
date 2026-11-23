import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { clear, commit } from '../../../.storybook/helpers.js';
import type { DsInput } from './input.js';
import './input.js';

const meta: Meta = {
  title: 'Components/Input',
  component: 'ds-input',
  render: () => `<ds-input label="Name" name="name"></ds-input>`,
};
export default meta;
type Story = StoryObj;

const host = (el: HTMLElement) => el.querySelector('ds-input') as DsInput;
const native = (el: HTMLElement) =>
  host(el).shadowRoot?.querySelector('input') as HTMLInputElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.type(native(canvasElement), 'Ada');
    await expect(host(canvasElement).value).toBe('Ada');
  },
};

export const FormParticipation: Story = {
  render: () =>
    `<form><ds-input label="Email" name="email" value="a@b.co" required></ds-input></form>`,
  play: async ({ canvasElement, step }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    const input = native(canvasElement);

    await step('initial value is in FormData', async () => {
      await expect(new FormData(form).get('email')).toBe('a@b.co');
    });
    await step('edits update FormData', async () => {
      await clear(input);
      await userEvent.type(input, 'x@y.co');
      await expect(new FormData(form).get('email')).toBe('x@y.co');
    });
    await step('reset restores the initial value', async () => {
      form.reset();
      await expect(host(canvasElement).value).toBe('a@b.co');
      await expect(new FormData(form).get('email')).toBe('a@b.co');
    });
    await step('required + empty makes the form invalid', async () => {
      await clear(input);
      await expect(form.checkValidity()).toBe(false);
      await expect(host(canvasElement).validity.valueMissing).toBe(true);
    });
    await step('disabled is left out of the form', async () => {
      await userEvent.type(input, 'x@y.co');
      host(canvasElement).disabled = true;
      await expect(new FormData(form).has('email')).toBe(false);
      await expect(input).toBeDisabled();
    });
  },
};

export const Events: Story = {
  render: () => `<div><ds-input label="City" name="city"></ds-input></div>`,
  play: async ({ canvasElement }) => {
    const wrapper = canvasElement.querySelector('div') as HTMLDivElement;
    const values: string[] = [];
    const onInput = fn((e: Event) => {
      values.push((e.target as DsInput).value);
      expect(e.bubbles && e.composed).toBe(true);
      expect(e.target).toBe(host(canvasElement));
    });
    const onChange = fn((e: Event) => {
      expect(e.bubbles && e.composed).toBe(true);
      expect((e.target as DsInput).value).toBe('Rome');
    });
    wrapper.addEventListener('input', onInput);
    wrapper.addEventListener('change', onChange);

    await userEvent.type(native(canvasElement), 'Rome');
    await commit(native(canvasElement));

    await expect(values).toEqual(['R', 'Ro', 'Rom', 'Rome']);
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};

export const Types: Story = {
  render: () =>
    `<form><ds-input label="Email" name="email" type="email" value="not-an-email"></ds-input></form>`,
  play: async ({ canvasElement }) => {
    await expect(native(canvasElement).type).toBe('email');
    await expect(host(canvasElement).validity.typeMismatch).toBe(true);
    host(canvasElement).value = 'ok@example.com';
    await expect(host(canvasElement).checkValidity()).toBe(true);
  },
};
