import { Textarea } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';

const meta = {
  title: 'Components/Textarea',
  component: Textarea,
  args: { label: 'Comment', name: 'comment', rows: 3 },
} satisfies Meta<typeof Textarea>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => <Textarea {...args} />,
  play: upgraded('ds-textarea'),
};
