import { Radio } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';
import { RadioGroup } from '@design-system/react';
const meta = {
  title: 'Components/Radio',
  component: Radio,
  args: { value: 'm' },
} satisfies Meta<typeof Radio>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <RadioGroup label="Size" name="size">
      <Radio value="s">Small</Radio>
      <Radio {...args}>Medium</Radio>
    </RadioGroup>
  ),
  play: upgraded('ds-radio'),
};
