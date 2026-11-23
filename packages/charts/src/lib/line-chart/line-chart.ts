import { extent, max, min } from 'd3-array';
import { axisBottom, axisLeft } from 'd3-axis';
import { scaleLinear, scalePoint, scaleTime } from 'd3-scale';
import { line } from 'd3-shape';
import type { ChartFrame, Datum } from '../shared/chart.js';
import { define } from '../shared/define.js';
import { DsXYChart } from '../shared/xy-chart.js';

interface Point {
  datum: Datum;
  index: number;
  key: string;
  series: number;
  value: number;
}

/**
 * Line chart, one line per `y-keys` entry. `Date` x values get a time axis; anything else
 * is treated as evenly spaced categories.
 * @tag ds-line-chart
 * @fires ds-chart-click - A point was clicked. `detail: { datum, index, key }`.
 * @csspart svg - The chart SVG.
 * @csspart empty - The "No data" message.
 */
export class DsLineChart extends DsXYChart {
  protected draw({ g, width, height, data, keys, color }: ChartFrame): void {
    const xs = data.map((d) => d[this.xKey]);
    const isTime = xs.every((v) => v instanceof Date);

    let xPos: (d: Datum) => number;
    if (isTime) {
      const [lo, hi] = extent(xs as Date[]) as [Date, Date];
      const x = scaleTime().domain([lo, hi]).range([0, width]);
      if (+lo === +hi) x.domain([lo, new Date(+lo + 1)]);
      g.append('g')
        .attr('part', 'x-axis')
        .attr('transform', `translate(0,${height})`)
        .call(axisBottom(x).ticks(5));
      xPos = (d) => x(d[this.xKey] as Date);
    } else {
      const x = scalePoint<string>()
        .domain(xs.map(String))
        .range([0, width])
        .padding(0.5);
      g.append('g')
        .attr('part', 'x-axis')
        .attr('transform', `translate(0,${height})`)
        .call(axisBottom(x));
      xPos = (d) => x(String(d[this.xKey])) ?? 0;
    }

    const points: Point[] = keys.flatMap((key, series) =>
      data.map((datum, index) => ({
        datum,
        index,
        key,
        series,
        value: Number(datum[key]) || 0,
      })),
    );
    const lo = Math.min(0, min(points, (p) => p.value) ?? 0);
    const hi = Math.max(0, max(points, (p) => p.value) ?? 0);
    const y = scaleLinear()
      .domain([lo, hi === lo ? lo + 1 : hi])
      .nice()
      .range([height, 0]);
    g.append('g').attr('part', 'y-axis').call(axisLeft(y).ticks(5));

    const path = line<Point>()
      .x((p) => xPos(p.datum))
      .y((p) => y(p.value));
    g.append('g')
      .attr('part', 'lines')
      .selectAll('path')
      .data(keys.map((_, s) => points.filter((p) => p.series === s)))
      .join('path')
      .attr('d', (ps) => path(ps))
      .attr('fill', 'none')
      .attr('stroke-width', 2)
      .attr('stroke', (_, s) => color(s));

    const dots = g
      .append('g')
      .attr('part', 'points')
      .selectAll<SVGCircleElement, Point>('circle')
      .data(points)
      .join('circle')
      .attr('cx', (p) => xPos(p.datum))
      .attr('cy', (p) => y(p.value))
      .attr('r', 4)
      .attr('fill', (p) => color(p.series));
    this.interactive(dots, (p) => ({
      datum: p.datum,
      index: p.index,
      key: p.key,
      text: `${label(p.datum[this.xKey])} · ${p.key}: ${p.value}`,
    }));
  }
}

function label(v: unknown): string {
  return v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
}

define('ds-line-chart', DsLineChart);

declare global {
  interface HTMLElementTagNameMap {
    'ds-line-chart': DsLineChart;
  }
}
