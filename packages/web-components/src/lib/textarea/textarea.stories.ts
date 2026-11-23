import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { clear, commit, formContract } from '../../../.storybook/helpers.js';
import type { DsTextarea } from './textarea.js';
import './textarea.js';

const meta: Meta = {
  title: 'Components/Textarea',
  component: 'ds-textarea',
  render: () =>
    `<ds-textarea label="Notes" name="notes" rows="3"></ds-textarea>`,
};
export default meta;
type Story = StoryObj;

const native = (host: HTMLElement) =>
  host.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-textarea') as DsTextarea;
    await expect(native(host).rows).toBe(3);
    await userEvent.type(native(host), 'line 1');
    await expect(host.value).toBe('line 1');
  },
};

export const FormParticipation: Story = {
  render: () =>
    `<form><ds-textarea label="Bio" name="bio" value="Hi" required></ds-textarea></form>`,
  play: formContract<DsTextarea>({
    tag: 'ds-textarea',
    name: 'bio',
    initial: 'Hi',
    edit: async (h) => userEvent.type(native(h), ' there'),
    edited: 'Hi there',
    empty: async (h) => clear(native(h)),
  }),
};

export const Events: Story = {
  render: () => `<div><ds-textarea label="Bio" name="bio"></ds-textarea></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-textarea') as DsTextarea;
    const onInput = fn((e: Event) =>
      expect(e.bubbles && e.composed).toBe(true),
    );
    const onChange = fn((e: Event) => {
      expect(e.bubbles && e.composed).toBe(true);
      expect((e.target as DsTextarea).value).toBe('ok');
    });
    canvasElement.addEventListener('input', onInput);
    canvasElement.addEventListener('change', onChange);
    await userEvent.type(native(host), 'ok');
    await commit(native(host));
    await expect(onInput).toHaveBeenCalledTimes(2);
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};
