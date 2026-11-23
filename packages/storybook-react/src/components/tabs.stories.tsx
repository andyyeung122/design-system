import { TabPanel, Tabs } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { userEvent } from 'storybook/test';
import { inShadow, outputShows, upgraded } from '../helpers';

const meta = {
  title: 'Components/Tabs',
  component: Tabs,
  args: { label: 'Settings' },
} satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

const LABELS = ['General', 'Privacy', 'Billing'];
const panels = LABELS.map((label) => (
  <TabPanel key={label} label={label}>
    <p>{label} settings</p>
  </TabPanel>
));

export const Default: Story = {
  render: (args) => <Tabs {...args}>{panels}</Tabs>,
  play: upgraded('ds-tabs'),
};

function TabsWithState() {
  const [selected, setSelected] = useState(0);
  return (
    <>
      <Tabs
        label="Settings"
        selected={selected}
        onDsTabChange={(e) => setSelected(e.detail.index)}
      >
        {panels}
      </Tabs>
      <p>
        Active tab: <output>{LABELS[selected]}</output>
      </p>
    </>
  );
}

/** `onDsTabChange` writes the index to React state, which drives `selected`. */
export const WithState: Story = {
  render: () => <TabsWithState />,
  play: async ({ canvasElement }) => {
    await outputShows(canvasElement, 'General');
    const tabs = inShadow(canvasElement, 'ds-tabs', '[role="tab"]');
    await userEvent.click(tabs[1]);
    await outputShows(canvasElement, 'Privacy');
  },
};
