import { max, min } from 'd3-array';
import { axisBottom, axisLeft } from 'd3-axis';
import { scaleBand, scaleLinear } from 'd3-scale';
import { DsChart, type ChartFrame, type Datum } from '../shared/chart.js';
import { define } from '../shared/define.js';

interface Bar {
  datum: Datum;
  index: number;
  key: string;
  series: number;
  value: number;
}

/**
 * Vertical bar chart. Several `y-keys` render grouped bars.
 * @tag ds-bar-chart
 * @fires ds-chart-click - A bar was clicked. `detail: { datum, index, key }`.
 * @csspart svg - The chart SVG.
 * @csspart empty - The "No data" message.
 */
export class DsBarChart extends DsChart {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['label', 'height', 'x-key', 'y-keys'];

  /** Row property used for the categories on the x axis. Reflects to `x-key`. */
  get xKey(): string {
    return this.getAttribute('x-key') ?? 'x';
  }
  set xKey(value: string) {
    this.setAttribute('x-key', value);
  }

  /** Row properties plotted as bars, one series each. Reflects to `y-keys` (comma-separated). */
  get yKeys(): string[] {
    const keys = (this.getAttribute('y-keys') ?? 'y')
      .split(',')
      .map((k) => k.trim());
    return keys.filter(Boolean);
  }
  set yKeys(value: string[]) {
    this.setAttribute('y-keys', value.join(','));
  }

  protected seriesKeys(): string[] {
    return this.yKeys;
  }

  protected tableKeys(): string[] {
    return [this.xKey, ...this.yKeys];
  }

  protected draw({ g, width, height, data, keys, color }: ChartFrame): void {
    const category = (d: Datum) => String(d[this.xKey]);
    const bars: Bar[] = data.flatMap((datum, index) =>
      keys.map((key, series) => ({
        datum,
        index,
        key,
        series,
        value: Number(datum[key]) || 0,
      })),
    );

    const x = scaleBand<string>()
      .domain(data.map(category))
      .range([0, width])
      .padding(0.2);
    const group = scaleBand<string>()
      .domain(keys)
      .range([0, x.bandwidth()])
      .padding(0.05);
    const lo = Math.min(0, min(bars, (b) => b.value) ?? 0);
    const hi = Math.max(0, max(bars, (b) => b.value) ?? 0);
    const y = scaleLinear()
      .domain([lo, hi === lo ? lo + 1 : hi])
      .nice()
      .range([height, 0]);

    g.append('g')
      .attr('part', 'x-axis')
      .attr('transform', `translate(0,${height})`)
      .call(axisBottom(x));
    g.append('g').attr('part', 'y-axis').call(axisLeft(y).ticks(5));

    const rects = g
      .append('g')
      .attr('part', 'bars')
      .selectAll<SVGRectElement, Bar>('rect')
      .data(bars)
      .join('rect')
      .attr('x', (b) => (x(category(b.datum)) ?? 0) + (group(b.key) ?? 0))
      .attr('y', (b) => y(Math.max(0, b.value)))
      .attr('width', group.bandwidth())
      .attr('height', (b) => Math.abs(y(b.value) - y(0)))
      .attr('fill', (b) => color(b.series));
    this.interactive(rects, (b) => ({
      datum: b.datum,
      index: b.index,
      key: b.key,
      text: `${category(b.datum)} · ${b.key}: ${b.value}`,
    }));
  }
}

define('ds-bar-chart', DsBarChart);

declare global {
  interface HTMLElementTagNameMap {
    'ds-bar-chart': DsBarChart;
  }
}
