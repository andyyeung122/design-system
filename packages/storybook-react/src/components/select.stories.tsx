import { Option, Select } from '@design-system/react';
import type { DsSelect } from '@design-system/web-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { userEvent } from 'storybook/test';
import { inShadow, outputShows, upgraded } from '../helpers';

const meta = {
  title: 'Components/Select',
  component: Select,
  args: { label: 'Fruit', name: 'fruit', value: 'pear' },
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

const options = (
  <>
    <Option value="apple">Apple</Option>
    <Option value="pear">Pear</Option>
    <Option value="plum">Plum</Option>
  </>
);

export const Default: Story = {
  render: (args) => <Select {...args}>{options}</Select>,
  play: upgraded('ds-select'),
};

function ControlledSelect() {
  const [fruit, setFruit] = useState('pear');
  return (
    <>
      <Select
        label="Fruit"
        value={fruit}
        onChange={(e) => setFruit((e.currentTarget as DsSelect).value)}
      >
        {options}
      </Select>
      <p>
        State: <output>{fruit}</output>
      </p>
    </>
  );
}

/** `value` comes from React state and `onChange` writes the pick back. */
export const Controlled: Story = {
  render: () => <ControlledSelect />,
  play: async ({ canvasElement }) => {
    const [native] = inShadow<HTMLSelectElement>(
      canvasElement,
      'ds-select',
      'select',
    );
    await userEvent.selectOptions(native, 'plum');
    await outputShows(canvasElement, 'plum');
  },
};
