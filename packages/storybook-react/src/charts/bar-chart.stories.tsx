import type { ChartClickDetail } from '@design-system/charts';
import { BarChart } from '@design-system/react-charts';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { inShadow, outputShows } from '../helpers';
import { sales } from './data';

const meta = {
  title: 'Charts/Bar Chart',
  component: BarChart,
  args: {
    label: 'Sales',
    xKey: 'month',
    yKeys: ['online', 'store'],
    data: sales,
  },
} satisfies Meta<typeof BarChart>;
export default meta;
type Story = StoryObj<typeof meta>;

const bars = (canvas: HTMLElement) =>
  inShadow<SVGRectElement>(canvas, 'ds-bar-chart', '[part="bars"] rect');

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(bars(canvasElement)).toHaveLength(8)); // 2 keys × 4 months
  },
};

function ChartWithState() {
  const [all, setAll] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setAll(!all)}>
        {all ? 'Show first two months' : 'Show all months'}
      </button>
      <BarChart
        label="Online sales"
        xKey="month"
        yKeys={['online']}
        data={all ? sales : sales.slice(0, 2)}
      />
    </>
  );
}

/** `data` is React state: swapping the array re-renders the bars. */
export const UpdatesWithState: Story = {
  render: () => <ChartWithState />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(bars(canvasElement)).toHaveLength(4));
    await userEvent.click(
      canvasElement.querySelector('button') as HTMLButtonElement,
    );
    await waitFor(() => expect(bars(canvasElement)).toHaveLength(2));
  },
};

function ClickableChart() {
  const [picked, setPicked] = useState<ChartClickDetail | null>(null);
  return (
    <>
      <BarChart
        label="Online sales"
        xKey="month"
        yKeys={['online']}
        data={sales}
        onDsChartClick={(e) => setPicked(e.detail)}
      />
      <p>
        Selected:{' '}
        <output>
          {picked
            ? `${picked.datum.month}: ${picked.datum[picked.key]}`
            : 'none'}
        </output>
      </p>
    </>
  );
}

/** `onDsChartClick` puts the clicked bar's datum into React state. */
export const ClickToSelect: Story = {
  render: () => <ClickableChart />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(bars(canvasElement)).toHaveLength(4));
    await userEvent.click(bars(canvasElement)[2]);
    await outputShows(canvasElement, 'Mar: 90');
  },
};
