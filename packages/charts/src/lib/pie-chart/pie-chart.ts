import { arc, pie, type PieArcDatum } from 'd3-shape';
import { DsChart, type ChartFrame, type Datum } from '../shared/chart.js';
import { define } from '../shared/define.js';

interface Slice {
  datum: Datum;
  index: number;
  value: number;
}

/**
 * Pie chart, one slice per row. `inner-radius` (0–1) turns it into a donut.
 * @tag ds-pie-chart
 * @fires ds-chart-click - A slice was clicked. `detail: { datum, index, key }`, `key` is the value key.
 * @csspart svg - The chart SVG.
 * @csspart empty - The "No data" message.
 */
export class DsPieChart extends DsChart {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = [
    'label',
    'height',
    'label-key',
    'value-key',
    'inner-radius',
  ];

  protected override margin = { top: 16, right: 16, bottom: 16, left: 16 };

  /** Row property naming each slice. Reflects to `label-key`. */
  get labelKey(): string {
    return this.getAttribute('label-key') ?? 'label';
  }
  set labelKey(value: string) {
    this.setAttribute('label-key', value);
  }

  /** Row property holding each slice's size. Reflects to `value-key`. */
  get valueKey(): string {
    return this.getAttribute('value-key') ?? 'value';
  }
  set valueKey(value: string) {
    this.setAttribute('value-key', value);
  }

  /** Hole size as a fraction of the radius, 0 (pie) to 1. Reflects to `inner-radius`. */
  get innerRadius(): number {
    const n = Number(this.getAttribute('inner-radius'));
    return Number.isFinite(n) ? Math.min(Math.max(n, 0), 0.95) : 0;
  }
  set innerRadius(value: number) {
    this.setAttribute('inner-radius', String(value));
  }

  protected seriesKeys(): string[] {
    return this.data.map((d) => String(d[this.labelKey]));
  }

  /** A pie's colors mean slices, so the legend always shows. */
  protected override legendItems(): string[] {
    return this.seriesKeys();
  }

  protected tableKeys(): string[] {
    return [this.labelKey, this.valueKey];
  }

  protected draw({ g, width, height, data, color }: ChartFrame): void {
    const r = Math.max(0, Math.min(width, height) / 2);
    const slices: Slice[] = data.map((datum, index) => ({
      datum,
      index,
      // Negative sizes have no meaning in a pie.
      value: Math.max(0, Number(datum[this.valueKey]) || 0),
    }));
    const layout = pie<Slice>()
      .value((s) => s.value)
      .sort(null)(slices);
    const shape = arc<PieArcDatum<Slice>>()
      .innerRadius(r * this.innerRadius)
      .outerRadius(r);

    const arcs = g
      .append('g')
      .attr('part', 'slices')
      .attr('transform', `translate(${width / 2},${height / 2})`)
      .selectAll<SVGPathElement, PieArcDatum<Slice>>('path')
      .data(layout)
      .join('path')
      .attr('d', (a) => shape(a))
      .attr('fill', (a) => color(a.data.index))
      .attr('stroke', '#fff');
    this.interactive(arcs, (a) => ({
      datum: a.data.datum,
      index: a.data.index,
      key: this.valueKey,
      text: `${String(a.data.datum[this.labelKey])}: ${a.data.value}`,
    }));
  }
}

define('ds-pie-chart', DsPieChart);

declare global {
  interface HTMLElementTagNameMap {
    'ds-pie-chart': DsPieChart;
  }
}
