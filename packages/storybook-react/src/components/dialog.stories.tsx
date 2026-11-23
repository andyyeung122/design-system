import { Dialog } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { outputShows, upgraded } from '../helpers';

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  args: { label: 'Confirm delete' },
} satisfies Meta<typeof Dialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <Dialog {...args}>
      <p>Delete this file?</p>
    </Dialog>
  ),
  play: upgraded('ds-dialog'),
};

function DialogWithState() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Delete file
      </button>
      <p>
        State: <output>{open ? 'open' : 'closed'}</output>
      </p>
      <Dialog
        label="Confirm delete"
        open={open}
        onDsClose={() => setOpen(false)}
      >
        <p>Delete this file?</p>
        <button type="button" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </Dialog>
    </>
  );
}

/** React state opens the dialog; Esc closes it and `onDsClose` resets the state. */
export const OpenWithState: Story = {
  render: () => <DialogWithState />,
  play: async ({ canvasElement }) => {
    const dialog = canvasElement.querySelector('ds-dialog') as HTMLElement & {
      open: boolean;
    };
    await userEvent.click(
      canvasElement.querySelector('button') as HTMLButtonElement,
    );
    await outputShows(canvasElement, 'open');
    await waitFor(() => expect(dialog.open).toBe(true));
    await userEvent.keyboard('{Escape}');
    await outputShows(canvasElement, 'closed');
    await expect(dialog.open).toBe(false);
  },
};
