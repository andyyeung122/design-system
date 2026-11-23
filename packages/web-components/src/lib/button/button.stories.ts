import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent } from 'storybook/test';
import './button.js';

const meta: Meta = {
  title: 'Components/Button',
  component: 'ds-button',
  render: () => `<ds-button>Save</ds-button>`,
};
export default meta;
type Story = StoryObj;

const innerButton = (canvasElement: HTMLElement) =>
  canvasElement
    .querySelector('ds-button')
    ?.shadowRoot?.querySelector('button') as HTMLButtonElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(innerButton(canvasElement)).toHaveTextContent('');
    await expect(canvasElement.querySelector('ds-button')).toHaveTextContent(
      'Save',
    );
  },
};

export const Disabled: Story = {
  render: () => `<ds-button disabled>Save</ds-button>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ds-button') as HTMLElement & {
      disabled: boolean;
    };
    await expect(innerButton(canvasElement)).toBeDisabled();
    host.disabled = false;
    await expect(innerButton(canvasElement)).toBeEnabled();
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const onClick = fn();
    const host = canvasElement.querySelector('ds-button') as HTMLElement;
    host.addEventListener('click', onClick);
    // Simulated tab() can't enter shadow DOM; delegatesFocus forwards host focus to the inner button.
    host.focus();
    await expect(host.shadowRoot?.activeElement).toBe(
      innerButton(canvasElement),
    );
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(onClick).toHaveBeenCalledTimes(2);
  },
};

export const SubmitsForm: Story = {
  render: () => `<form><ds-button type="submit">Send</ds-button></form>`,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    const onSubmit = fn((e: Event) => e.preventDefault());
    form.addEventListener('submit', onSubmit);
    await userEvent.click(innerButton(canvasElement));
    await expect(onSubmit).toHaveBeenCalledTimes(1);
  },
};

export const ResetsForm: Story = {
  render: () =>
    `<form><label>Name <input name="n" value="a"></label><ds-button type="reset">Reset</ds-button></form>`,
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('input') as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, 'changed');
    await userEvent.click(innerButton(canvasElement));
    await expect(input).toHaveValue('a');
  },
};
