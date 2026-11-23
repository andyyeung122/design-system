import { Tooltip } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';

const meta = {
  title: 'Components/Tooltip',
  component: Tooltip,
  args: { text: 'Copy to clipboard' },
} satisfies Meta<typeof Tooltip>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <Tooltip {...args}>
      <button type="button">Copy</button>
    </Tooltip>
  ),
  play: upgraded('ds-tooltip'),
};
