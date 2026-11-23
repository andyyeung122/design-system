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
import type { DsLineChart } from './line-chart.js';
import './line-chart.js';

const visits = [
  { day: new Date('2026-01-01'), web: 10, app: 4 },
  { day: new Date('2026-01-02'), web: 14, app: 6 },
  { day: new Date('2026-01-10'), web: 9, app: 12 },
];
const sales = [
  { month: 'Jan', online: 120 },
  { month: 'Feb', online: 150 },
  { month: 'Mar', online: 90 },
];

function chart(attrs: Record<string, string>, data: object[]) {
  const c = document.createElement('ds-line-chart');
  for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, v);
  c.data = data as DsLineChart['data'];
  return c;
}
const single = { label: 'Online sales', 'x-key': 'month', 'y-keys': 'online' };
const multi = { label: 'Daily visits', 'x-key': 'day', 'y-keys': 'web,app' };

const meta: Meta = {
  title: 'Charts/Line Chart',
  component: 'ds-line-chart',
  render: () => chart(single, sales),
};
export default meta;
type Story = StoryObj;

const host = (el: HTMLElement) =>
  el.querySelector('ds-line-chart') as DsLineChart;
const points = (c: DsLineChart) => all(c, '[part="points"] circle');
const xs = (c: DsLineChart, n: number) =>
  points(c)
    .slice(0, n)
    .map((p) => Number(p.getAttribute('cx')));

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(all(c, '[part="lines"] path')).toHaveLength(1));
    await expect(points(c)).toHaveLength(3);
    const ticks = all(c, '[part="x-axis"] .tick text').map(
      (t) => t.textContent,
    );
    await expect(ticks).toEqual(['Jan', 'Feb', 'Mar']);
    const [a, b, d] = xs(c, 3);
    await expect(b - a).toBeCloseTo(d - b); // categories are evenly spaced
    await expect(svg(c)).toHaveAttribute('aria-label', 'Online sales');
  },
};

export const MultiSeries: Story = {
  render: () => chart(multi, visits),
  play: async ({ canvasElement, step }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(all(c, '[part="lines"] path')).toHaveLength(2));
    await step(
      'Date x values use a time axis (spacing follows elapsed time)',
      async () => {
        const [a, b, d] = xs(c, 3);
        await expect((d - b) / (b - a)).toBeCloseTo(8, 0); // Jan 2→10 is 8× Jan 1→2
        await expect(all(c, '[part="x-axis"] .tick').length).toBeGreaterThan(1);
      },
    );
    await expect(legend(c)).toEqual(['web', 'app']);
    await expect(table(c)).toEqual([
      ['day', 'web', 'app'],
      ['2026-01-01', '10', '4'],
      ['2026-01-02', '14', '6'],
      ['2026-01-10', '9', '12'],
    ]);
  },
};

export const Empty: Story = {
  render: () => chart(single, []),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    const empty = c.shadowRoot?.querySelector('[part="empty"]') as HTMLElement;
    await waitFor(() => expect(empty).toBeVisible());
    await expect(svg(c)).not.toBeVisible();
  },
};

export const UpdatesWithData: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="points"] circle', 3);
    c.data = sales.slice(0, 2);
    await waitFor(() => expect(points(c)).toHaveLength(2));
    c.setAttribute('y-keys', 'online,missing');
    await waitFor(() => expect(all(c, '[part="lines"] path')).toHaveLength(2));
  },
};

export const Tooltip: Story = {
  render: () => chart(multi, visits),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="points"] circle', 6);
    await userEvent.hover(points(c)[4]); // app, Jan 2
    await expect(tooltip(c)).toBeVisible();
    await expect(tooltip(c)).toHaveTextContent('2026-01-02 · app: 6');
    await userEvent.unhover(points(c)[4]);
    await expect(tooltip(c)).not.toBeVisible();
  },
};

export const ClickEvent: Story = {
  render: () => chart(multi, visits),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="points"] circle', 6);
    const onClick = fn((e: Event) => {
      expect((e as CustomEvent).detail).toEqual({
        datum: visits[2],
        index: 2,
        key: 'web',
      });
    });
    canvasElement.addEventListener('ds-chart-click', onClick);
    await userEvent.click(points(c)[2]);
    await expect(onClick).toHaveBeenCalledTimes(1);
  },
};

export const Resize: Story = {
  render: () => sized(chart(single, sales), 400),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(svg(c)).toHaveAttribute('width', '400'));
    (c.parentElement as HTMLElement).style.width = '260px';
    await waitFor(() => expect(svg(c)).toHaveAttribute('width', '260'));
  },
};

export const TextIsSafe: Story = {
  render: () =>
    chart({ label: XSS, 'x-key': 'k', 'y-keys': `v,${XSS}` }, [
      { k: XSS, v: 1, [XSS]: 2 },
      { k: 'b', v: 3, [XSS]: 4 },
    ]),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="points"] circle', 4);
    await expect(all(c, '[part="x-axis"] .tick text')[0]).toHaveTextContent(
      XSS,
    );
    await expect(legend(c)).toContain(XSS);
    await userEvent.hover(points(c)[0]);
    await expect(tooltip(c)).toHaveTextContent(XSS);
    await expect(c.shadowRoot?.querySelector('img')).toBeNull();
    await notPwned();
  },
};
