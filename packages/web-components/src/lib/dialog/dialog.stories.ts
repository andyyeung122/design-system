import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import type { DsDialog } from './dialog.js';
import './dialog.js';

const meta: Meta = {
  title: 'Components/Dialog',
  component: 'ds-dialog',
  render: () => `
    <button id="opener" onclick="this.nextElementSibling.show()">Delete file</button>
    <ds-dialog label="Confirm delete">
      <p>Delete this file?</p>
      <button id="ok" onclick="this.closest('ds-dialog').close()">Delete</button>
    </ds-dialog>`,
};
export default meta;
type Story = StoryObj;

const dialog = (el: HTMLElement) => el.querySelector('ds-dialog') as DsDialog;
const native = (d: DsDialog) =>
  d.shadowRoot?.querySelector('dialog') as HTMLDialogElement;
const opener = (el: HTMLElement) =>
  el.querySelector('#opener') as HTMLButtonElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const d = dialog(canvasElement);
    await userEvent.click(opener(canvasElement));
    await expect(native(d).open).toBe(true);
    await expect(d.open).toBe(true);
    await userEvent.click(
      canvasElement.querySelector('#ok') as HTMLButtonElement,
    );
    await expect(native(d).open).toBe(false);
  },
};

export const EscapeReturnsFocus: Story = {
  play: async ({ canvasElement }) => {
    const d = dialog(canvasElement);
    opener(canvasElement).focus();
    await userEvent.click(opener(canvasElement));
    await expect(native(d).open).toBe(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(native(d).open).toBe(false));
    await expect(d.hasAttribute('open')).toBe(false);
    await expect(document.activeElement).toBe(opener(canvasElement));
  },
};

export const Events: Story = {
  play: async ({ canvasElement }) => {
    const d = dialog(canvasElement);
    const onOpen = fn();
    const onClose = fn();
    canvasElement.addEventListener('ds-open', onOpen);
    canvasElement.addEventListener('ds-close', onClose);
    d.show();
    d.show(); // already open: no second event
    d.close();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    await expect(onOpen).toHaveBeenCalledTimes(1);
  },
};

export const OpenAttribute: Story = {
  render: () =>
    `<ds-dialog label="Notice" open><p>Shown on load.</p></ds-dialog>`,
  play: async ({ canvasElement }) => {
    const d = dialog(canvasElement);
    await expect(native(d).open).toBe(true);
    await expect(native(d)).toHaveAttribute('aria-label', 'Notice');
    d.removeAttribute('open');
    await waitFor(() => expect(native(d).open).toBe(false));
  },
};
