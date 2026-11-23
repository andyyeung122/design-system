import { Option } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';
import { Select } from '@design-system/react';
const meta = {
  title: 'Components/Option',
  component: Option,
  args: { value: 'pear', label: 'Pear' },
} satisfies Meta<typeof Option>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <Select label="Fruit">
      <Option value="apple">Apple</Option>
      <Option {...args}>Pear</Option>
    </Select>
  ),
  play: upgraded('ds-option'),
};
