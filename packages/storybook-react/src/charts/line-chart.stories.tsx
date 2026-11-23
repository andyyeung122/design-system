import { LineChart } from '@design-system/react-charts';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { inShadow } from '../helpers';
import { sales } from './data';

const meta = {
  title: 'Charts/Line Chart',
  component: LineChart,
  args: {
    label: 'Sales',
    xKey: 'month',
    yKeys: ['online', 'store'],
    data: sales,
  },
} satisfies Meta<typeof LineChart>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(
        inShadow(canvasElement, 'ds-line-chart', '[part="lines"] path'),
      ).toHaveLength(2),
    );
  },
};
