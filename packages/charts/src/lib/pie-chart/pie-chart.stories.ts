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
import type { DsPieChart } from './pie-chart.js';
import './pie-chart.js';

const share = [
  { browser: 'Chrome', users: 60 },
  { browser: 'Safari', users: 25 },
  { browser: 'Firefox', users: 15 },
];

function chart(attrs: Record<string, string>, data: object[] = share) {
  const c = document.createElement('ds-pie-chart');
  for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, v);
  c.data = data as DsPieChart['data'];
  return c;
}
const base = {
  label: 'Browser share',
  'label-key': 'browser',
  'value-key': 'users',
};

const meta: Meta = {
  title: 'Charts/Pie Chart',
  component: 'ds-pie-chart',
  render: () => chart(base),
};
export default meta;
type Story = StoryObj;

const host = (el: HTMLElement) =>
  el.querySelector('ds-pie-chart') as DsPieChart;
const slices = (c: DsPieChart) => all(c, '[part="slices"] path');

/**
 * What the browser hit-tests at `f` × radius straight above the centre (0 = the centre).
 * The radius comes from the plot area: the SVG minus the 16px margins on each side.
 */
function atCentre(c: DsPieChart, f = 0) {
  const box = svg(c).getBoundingClientRect();
  const r = Math.min(box.width - 32, box.height - 32) / 2;
  return c.shadowRoot?.elementFromPoint(
    box.left + box.width / 2,
    box.top + box.height / 2 - f * r,
  );
}

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(slices(c)).toHaveLength(3));
    await expect(legend(c)).toEqual(['Chrome', 'Safari', 'Firefox']);
    await expect(table(c)).toEqual([
      ['browser', 'users'],
      ['Chrome', '60'],
      ['Safari', '25'],
      ['Firefox', '15'],
    ]);
    await expect(atCentre(c)?.tagName).toBe('path'); // a pie has no hole
  },
};

export const Donut: Story = {
  render: () => chart({ ...base, 'inner-radius': '0.5' }),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(slices(c)).toHaveLength(3));
    await expect(atCentre(c)?.tagName).not.toBe('path');
    await expect(atCentre(c, 0.4)?.tagName).not.toBe('path'); // inside the half-radius hole
    await expect(atCentre(c, 0.6)?.tagName).toBe('path'); // on the ring
  },
};

export const Empty: Story = {
  render: () => chart(base, []),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    const empty = c.shadowRoot?.querySelector('[part="empty"]') as HTMLElement;
    await waitFor(() => expect(empty).toBeVisible());
    await expect(legend(c)).toEqual([]);
  },
};

export const UpdatesWithData: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="slices"] path', 3);
    c.data = share.slice(0, 2);
    await waitFor(() => expect(slices(c)).toHaveLength(2));
    await expect(legend(c)).toEqual(['Chrome', 'Safari']);
  },
};

export const Tooltip: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="slices"] path', 3);
    await userEvent.hover(slices(c)[1]);
    await expect(tooltip(c)).toBeVisible();
    await expect(tooltip(c)).toHaveTextContent('Safari: 25');
    await userEvent.unhover(slices(c)[1]);
    await expect(tooltip(c)).not.toBeVisible();
  },
};

export const ClickEvent: Story = {
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="slices"] path', 3);
    const onClick = fn((e: Event) => {
      expect((e as CustomEvent).detail).toEqual({
        datum: share[2],
        index: 2,
        key: 'users',
      });
    });
    canvasElement.addEventListener('ds-chart-click', onClick);
    await userEvent.click(slices(c)[2]);
    await expect(onClick).toHaveBeenCalledTimes(1);
  },
};

export const Resize: Story = {
  render: () => sized(chart(base), 400),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await waitFor(() => expect(svg(c)).toHaveAttribute('width', '400'));
    (c.parentElement as HTMLElement).style.width = '220px';
    await waitFor(() => expect(svg(c)).toHaveAttribute('width', '220'));
  },
};

export const TextIsSafe: Story = {
  render: () =>
    chart(base, [
      { browser: XSS, users: 1 },
      { browser: 'b', users: 2 },
    ]),
  play: async ({ canvasElement }) => {
    const c = host(canvasElement);
    await rendered(c, '[part="slices"] path', 2);
    await expect(legend(c)).toContain(XSS);
    await expect(table(c)[1][0]).toBe(XSS);
    await userEvent.hover(slices(c)[0]);
    await expect(tooltip(c)).toHaveTextContent(XSS);
    await expect(c.shadowRoot?.querySelector('img')).toBeNull();
    await notPwned();
  },
};
