import { Input } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';

const meta = {
  title: 'Components/Input',
  component: Input,
  args: { label: 'Email', name: 'email', placeholder: 'you@example.com' },
} satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

const inner = (root: HTMLElement) =>
  root
    .querySelector('ds-input')
    ?.shadowRoot?.querySelector('input') as HTMLInputElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('ds-input') as HTMLElement & {
      label: string;
    };
    await expect(el.label).toBe('Email'); // set as a property by the wrapper
    await expect(inner(canvasElement).placeholder).toBe('you@example.com');
  },
};

function ControlledInput() {
  const [email, setEmail] = useState('');
  return (
    <>
      <Input
        label="Email"
        value={email}
        onInput={(e) => setEmail((e.currentTarget as HTMLInputElement).value)}
      />
      <p>
        State: <output>{email}</output>
      </p>
    </>
  );
}

/** `value` comes from React state and `onInput` writes it back. */
export const Controlled: Story = {
  render: () => <ControlledInput />,
  play: async ({ canvasElement }) => {
    await userEvent.type(inner(canvasElement), 'ada@example.com');
    await waitFor(() =>
      expect(canvasElement.querySelector('output')).toHaveTextContent(
        'ada@example.com',
      ),
    );
  },
};
