import { PieChart } from '@design-system/react-charts';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { inShadow } from '../helpers';
import { share } from './data';

const meta = {
  title: 'Charts/Pie Chart',
  component: PieChart,
  args: {
    label: 'Browser share',
    labelKey: 'browser',
    valueKey: 'users',
    innerRadius: 0.5,
    data: share,
  },
} satisfies Meta<typeof PieChart>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(
        inShadow(canvasElement, 'ds-pie-chart', '[part="slices"] path'),
      ).toHaveLength(3),
    );
  },
};
