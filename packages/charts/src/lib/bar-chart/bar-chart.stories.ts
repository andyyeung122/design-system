import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import {
  XSS,
  all,
  legend,
  notPwned,
  rendered,
  sized,
  svg,
  table,
  tooltip,
} from '../../../.storybook/helpers.js';
import { DsBarChart } from './bar-chart.js';

const sales = [
  { month: 'Jan', online: 120, store: 80 },
  { month: 'Feb', online: 150, store: 95 },
  { month: 'Mar', online: 90, store: 110 },
  { month: 'Apr', online: 170, store: 70 },
];

function chart(attrs: Record<string, string>, data: object[] = sales) {
  const c = document.createElement('ds-bar-chart');
  for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, v);
  c.data = data as DsBarChart['data'];
  return c;
}
const single = {
  label: 'Online sales by month',
  'x-key': 'month',
  'y-keys': 'online',
};
const grouped = {
  label: 'Sales by channel',
  'x-key': 'month',
  'y-keys': 'online,store',
};

const meta: Meta = {
  title: 'Charts/Bar Chart',
  component: 'ds-bar-chart',
  render: () => chart(single),
};
export default meta;
type Story = StoryObj;

const host = (el: HTMLElement) =>
  el.querySelector('ds-bar-chart') as DsBarChart;
const bars = (c: DsBarChart) => all(c, '[part="bars"] rect');

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(bars(c)).toHaveLength(4));
    const ticks = all(c, '[part="x-axis"] .tick text').map(
      (t) => t.textContent,
    );
    await expect(ticks).toEqual(['Jan', 'Feb', 'Mar', 'Apr']);
    await expect(svg(c)).toHaveAttribute('role', 'img');
    await expect(svg(c)).toHaveAttribute('aria-label', 'Online sales by month');
    await expect(legend(c)).toEqual([]); // single series: no legend
  },
};

export const MultiSeries: Story = {
  render: () => chart(grouped),
  play: async ({ canvasElement, step }) => {
    const c = host(canvasElement);
    await step(
      'N rows × K keys render N×K bars, coloured per series',
      async () => {
        await waitFor(() => expect(bars(c)).toHaveLength(8));
        const fills = new Set(bars(c).map((b) => b.getAttribute('fill')));
        await expect([...fills]).toEqual([
          expect.stringContaining('--ds-chart-color-1'),
          expect.stringContaining('--ds-chart-color-2'),
        ]);
      },
    );
    await step('legend lists the series', async () => {
      await expect(legend(c)).toEqual(['online', 'store']);
    });
    await step('screen-reader table mirrors the data', async () => {
      await expect(table(c)).toEqual([
        ['month', 'online', 'store'],
        ['Jan', '120', '80'],
        ['Feb', '150', '95'],
        ['Mar', '90', '110'],
        ['Apr', '170', '70'],
      ]);
    });
  },
};

export const Empty: Story = {
  render: () => chart(single, []),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    const empty = c.shadowRoot?.querySelector('[part="empty"]') as HTMLElement;
    await waitFor(() => expect(empty).toBeVisible());
    await expect(empty).toHaveTextContent('No data');
    await expect(svg(c)).not.toBeVisible();
    await expect(table(c)).toEqual([[]]);
    c.data = sales;
    await waitFor(() => expect(empty).not.toBeVisible());
    await expect(svg(c)).toBeVisible();
  },
};

export const TextIsSafe: Story = {
  render: () =>
    chart({ ...grouped, 'y-keys': `online,${XSS}` }, [
      { month: XSS, online: 1, [XSS]: 2 },
      { month: 'Feb', online: 3, [XSS]: 4 },
    ]),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="bars"] rect', 4);
    await expect(all(c, '[part="x-axis"] .tick text')[0]).toHaveTextContent(
      XSS,
    );
    await expect(legend(c)).toContain(XSS);
    await expect(table(c)[1][0]).toBe(XSS);
    await userEvent.hover(bars(c)[0]);
    await expect(tooltip(c)).toHaveTextContent(XSS);
    await expect(c.shadowRoot?.querySelector('img')).toBeNull();
    await notPwned();
  },
};

export const Tooltip: Story = {
  render: () => chart(grouped),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="bars"] rect', 8);
    await userEvent.hover(bars(c)[1]); // Jan, store
    await expect(tooltip(c)).toBeVisible();
    await expect(tooltip(c)).toHaveTextContent('Jan · store: 80');
    await userEvent.unhover(bars(c)[1]);
    await expect(tooltip(c)).not.toBeVisible();
  },
};

export const ClickEvent: Story = {
  render: () => chart(grouped),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="bars"] rect', 8);
    const onClick = fn((e: Event) => {
      expect(e.bubbles && e.composed).toBe(true);
      expect((e as CustomEvent).detail).toEqual({
        datum: sales[2],
        index: 2,
        key: 'online',
      });
    });
    canvasElement.addEventListener('ds-chart-click', onClick);
    await userEvent.click(bars(c)[4]); // Mar, online
    await expect(onClick).toHaveBeenCalledTimes(1);
  },
};

export const Resize: Story = {
  render: () => sized(chart(single), 400),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    const wrap = c.parentElement as HTMLElement;
    await waitFor(() => expect(svg(c)).toHaveAttribute('width', '400'));
    wrap.style.width = '250px';
    await waitFor(() => expect(svg(c)).toHaveAttribute('width', '250'));
    await expect(bars(c)).toHaveLength(4);
  },
};

class CountedBarChart extends DsBarChart {
  draws = 0;
  protected override draw(frame: Parameters<DsBarChart['draw']>[0]) {
    this.draws++;
    super.draw(frame);
  }
}
customElements.define('ds-bar-chart-counted', CountedBarChart);

export const UpdatesWithData: Story = {
  render: () => {
    const c = document.createElement('ds-bar-chart-counted') as CountedBarChart;
    for (const [k, v] of Object.entries(single)) c.setAttribute(k, v);
    c.data = sales;
    return c;
  },
  play: async ({ canvasElement, step }) => {
    const c = canvasElement.querySelector(
      'ds-bar-chart-counted',
    ) as CountedBarChart;
    await waitFor(() => expect(c.draws).toBe(1));

    await step('new data re-renders', async () => {
      c.data = sales.slice(0, 2);
      await waitFor(() => expect(all(c, '[part="bars"] rect')).toHaveLength(2));
    });
    await step('a key attribute change re-renders', async () => {
      c.setAttribute('y-keys', 'online,store');
      await waitFor(() => expect(all(c, '[part="bars"] rect')).toHaveLength(4));
    });
    await step('data + 3 attributes in one task render once', async () => {
      const before = c.draws;
      c.data = sales;
      c.setAttribute('height', '200');
      c.setAttribute('label', 'Changed');
      c.setAttribute('y-keys', 'store');
      await waitFor(() => expect(svg(c)).toHaveAttribute('height', '200'));
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      await expect(c.draws).toBe(before + 1);
      await expect(all(c, '[part="bars"] rect')).toHaveLength(4);
    });
  },
};
