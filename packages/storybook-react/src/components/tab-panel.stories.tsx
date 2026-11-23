import { TabPanel } from '@design-system/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { upgraded } from '../helpers';
import { Tabs } from '@design-system/react';
const meta = {
  title: 'Components/Tab Panel',
  component: TabPanel,
  args: { label: 'General' },
} satisfies Meta<typeof TabPanel>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <Tabs label="Settings">
      <TabPanel {...args}>
        <p>General settings</p>
      </TabPanel>
      <TabPanel label="Privacy">
        <p>Privacy settings</p>
      </TabPanel>
    </Tabs>
  ),
  play: upgraded('ds-tab-panel'),
};
