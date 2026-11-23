import { Table } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { inShadow, upgraded } from '../helpers';

const columns = [
  { key: 'name', header: 'Name' },
  { key: 'role', header: 'Role' },
];
const team = [
  { name: 'Ada', role: 'Engineer' },
  { name: 'Grace', role: 'Admiral' },
];

const meta = {
  title: 'Components/Table',
  component: Table,
  args: { caption: 'Team', columns, rows: team },
} satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { play: upgraded('ds-table') };

function TableFromState() {
  const [rows, setRows] = useState(team);
  return (
    <>
      <Table caption="Team" columns={columns} rows={rows} />
      <button
        type="button"
        onClick={() =>
          setRows([...rows, { name: 'Katherine', role: 'Mathematician' }])
        }
      >
        Add row
      </button>
    </>
  );
}

/** `rows` is React state: a new array reaches the element as a property. */
export const FromState: Story = {
  render: () => <TableFromState />,
  play: async ({ canvasElement }) => {
    const bodyRows = () => inShadow(canvasElement, 'ds-table', 'tbody tr');
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    await userEvent.click(
      canvasElement.querySelector('button') as HTMLButtonElement,
    );
    await waitFor(() => expect(bodyRows()).toHaveLength(3));
    await expect(bodyRows()[2]).toHaveTextContent('Katherine');
  },
};
