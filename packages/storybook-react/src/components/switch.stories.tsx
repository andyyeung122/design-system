import { Switch } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';

const meta = {
  title: 'Components/Switch',
  component: Switch,
  args: { label: 'Notifications', name: 'notify' },
} satisfies Meta<typeof Switch>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => <Switch {...args} />,
  play: upgraded('ds-switch'),
};
