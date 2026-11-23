import type { DsBarChart, DsPieChart } from '@design-system/charts';
import { act, createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '../test/render.js';
import { BarChart, LineChart, PieChart } from './index.js';

const sales = [
  { month: 'Jan', online: 120, store: 80 },
  { month: 'Feb', online: 150, store: 95 },
  { month: 'Mar', online: 90, store: 110 },
  { month: 'Apr', online: 170, store: 70 },
];
const share = [
  { browser: 'Chrome', users: 60 },
  { browser: 'Safari', users: 25 },
  { browser: 'Firefox', users: 15 },
];

const shadow = (el: Element, sel: string) => [
  ...(el.shadowRoot?.querySelectorAll<SVGElement>(sel) ?? []),
];
const bars = (el: Element) => shadow(el, '[part="bars"] rect');

describe('chart wrappers', () => {
  it('BarChart: data and yKeys arrive as properties; new data re-renders', async () => {
    const { container, rerender } = render(
      <BarChart
        label="Sales"
        xKey="month"
        yKeys={['online', 'store']}
        data={sales}
      />,
    );
    const chart = container.querySelector('ds-bar-chart') as DsBarChart;
    expect(chart.yKeys).toEqual(['online', 'store']);
    await vi.waitFor(() => expect(bars(chart)).toHaveLength(8));

    rerender(
      <BarChart
        label="Sales"
        xKey="month"
        yKeys={['online', 'store']}
        data={sales.slice(0, 2)}
      />,
    );
    await vi.waitFor(() => expect(bars(chart)).toHaveLength(4));
  });

  it('LineChart: one path per y key', async () => {
    const { container } = render(
      <LineChart
        label="Sales"
        xKey="month"
        yKeys={['online', 'store']}
        data={sales}
      />,
    );
    const chart = container.querySelector('ds-line-chart') as Element;
    await vi.waitFor(() =>
      expect(shadow(chart, '[part="lines"] path')).toHaveLength(2),
    );
  });

  it('PieChart: innerRadius={0.5} leaves the centre empty', async () => {
    const { container } = render(
      <PieChart
        label="Share"
        labelKey="browser"
        valueKey="users"
        innerRadius={0.5}
        data={share}
      />,
    );
    const chart = container.querySelector('ds-pie-chart') as DsPieChart;
    await vi.waitFor(() =>
      expect(shadow(chart, '[part="slices"] path')).toHaveLength(3),
    );
    const box = (
      chart.shadowRoot?.querySelector('svg') as SVGSVGElement
    ).getBoundingClientRect();
    const hit = chart.shadowRoot?.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    );
    expect(hit?.tagName).not.toBe('path');
  });

  it('onDsChartClick fires once with { datum, index, key }', async () => {
    const onDsChartClick = vi.fn();
    const { container } = render(
      <BarChart
        label="Sales"
        xKey="month"
        yKeys={['online', 'store']}
        data={sales}
        onDsChartClick={onDsChartClick}
      />,
    );
    const chart = container.querySelector('ds-bar-chart') as Element;
    await vi.waitFor(() => expect(bars(chart)).toHaveLength(8));
    act(() =>
      bars(chart)[4].dispatchEvent(new MouseEvent('click', { bubbles: true })),
    );
    expect(onDsChartClick).toHaveBeenCalledTimes(1);
    expect(onDsChartClick.mock.calls[0][0].detail).toEqual({
      datum: sales[2],
      index: 2,
      key: 'online',
    });
  });

  it('ref, className and style pass through; the SVG follows the width', async () => {
    const ref = createRef<DsBarChart>();
    const { container } = render(
      <BarChart
        ref={ref}
        className="chart"
        style={{ width: 300 }}
        label="Sales"
        xKey="month"
        yKeys={['online']}
        data={sales}
      />,
    );
    const chart = container.querySelector('ds-bar-chart') as DsBarChart;
    expect(ref.current).toBe(chart);
    expect(chart.getAttribute('class')).toBe('chart');
    await vi.waitFor(() =>
      expect(chart.shadowRoot?.querySelector('svg')).toHaveAttribute(
        'width',
        '300',
      ),
    );
  });
});
