import { Checkbox } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  args: { label: 'Accept terms', name: 'terms' },
} satisfies Meta<typeof Checkbox>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => <Checkbox {...args} />,
  play: upgraded('ds-checkbox'),
};
