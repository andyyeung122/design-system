import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, waitFor } from 'storybook/test';
import type { DsBarChart } from './bar-chart.js';
import './bar-chart.js';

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

const meta: Meta = {
  title: 'Charts/Bar Chart',
  component: 'ds-bar-chart',
  render: () =>
    chart({
      label: 'Online sales by month',
      'x-key': 'month',
      'y-keys': 'online',
    }),
};
export default meta;
type Story = StoryObj;

const host = (el: HTMLElement) =>
  el.querySelector('ds-bar-chart') as DsBarChart;
const all = (c: DsBarChart, sel: string) => [
  ...(c.shadowRoot?.querySelectorAll(sel) ?? []),
];

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(all(c, '[part="bars"] rect')).toHaveLength(4));
    const ticks = all(c, '[part="x-axis"] .tick text').map(
      (t) => t.textContent,
    );
    await expect(ticks).toEqual(['Jan', 'Feb', 'Mar', 'Apr']);
    const svg = c.shadowRoot?.querySelector('svg') as SVGSVGElement;
    await expect(svg).toHaveAttribute('role', 'img');
    await expect(svg).toHaveAttribute('aria-label', 'Online sales by month');
  },
};

export const Empty: Story = {
  render: () =>
    chart({ label: 'Nothing yet', 'x-key': 'month', 'y-keys': 'online' }, []),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    const empty = c.shadowRoot?.querySelector('[part="empty"]') as HTMLElement;
    await waitFor(() => expect(empty).toBeVisible());
    await expect(empty).toHaveTextContent('No data');
    await expect(c.shadowRoot?.querySelector('svg')).not.toBeVisible();
    c.data = sales;
    await waitFor(() => expect(empty).not.toBeVisible());
    await expect(c.shadowRoot?.querySelector('svg')).toBeVisible();
  },
};
