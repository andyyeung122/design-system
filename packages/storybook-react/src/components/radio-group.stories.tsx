import { RadioGroup } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';
import { Radio } from '@design-system/react';
const meta = {
  title: 'Components/Radio Group',
  component: RadioGroup,
  args: { label: 'Size', name: 'size', value: 'm' },
} satisfies Meta<typeof RadioGroup>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <RadioGroup {...args}>
      <Radio value="s">Small</Radio>
      <Radio value="m">Medium</Radio>
      <Radio value="l">Large</Radio>
    </RadioGroup>
  ),
  play: upgraded('ds-radio-group'),
};
