import { Button } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { type: 'button' },
} satisfies Meta<typeof Button>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => <Button {...args}>Save</Button>,
  play: upgraded('ds-button'),
};
