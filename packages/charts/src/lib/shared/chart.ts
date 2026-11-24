import { select, type Selection } from 'd3-selection';
import { attach } from './shadow.js';

export type Datum = Record<string, unknown>;

export interface ChartFrame {
  /** Plot area, already translated inside the margins and empty. */
  g: Selection<SVGGElement, unknown, null, undefined>;
  /** Inner plot size in px. */
  width: number;
  height: number;
  data: Datum[];
  /** Series keys, in legend and color order. */
  keys: string[];
  /** CSS color for series `i`; overridable via `--ds-chart-color-<i+1>`. */
  color: (i: number) => string;
}

export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** What a mark (bar, point, arc) reports to the tooltip and `ds-chart-click`. */
export interface MarkInfo {
  datum: Datum;
  index: number;
  key: string;
  /** Tooltip text. */
  text: string;
}

/** `ds-chart-click` event detail. */
export interface ChartClickDetail {
  datum: Datum;
  index: number;
  key: string;
}

// Tableau 10 subset: each has >= 3:1 contrast against white.
const PALETTE = [
  '#4e79a7',
  '#e15759',
  '#59a14f',
  '#b07aa1',
  '#9c755f',
  '#f28e2b',
  '#76b7b2',
  '#ff9da7',
];

const template = document.createElement('template');
template.innerHTML = `<style>
  :host { display: block; position: relative; font: 12px sans-serif; }
  svg { display: block; overflow: visible; }
  [part='empty'] { display: flex; align-items: center; justify-content: center; color: inherit; }
  [part='legend'] { display: flex; flex-wrap: wrap; gap: var(--ds-space, 0.5rem); margin: 0; padding: 0; list-style: none; }
  [part='legend'] li { display: flex; align-items: center; gap: 0.25em; }
  .swatch { width: 0.8em; height: 0.8em; border-radius: 2px; }
  [part='tooltip'] {
    position: absolute; pointer-events: none; padding: 2px 6px;
    background: #222; color: #fff; white-space: nowrap; z-index: 1;
  }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  [hidden] { display: none !important; }
</style><ul part="legend" hidden></ul><svg part="svg" role="img"></svg><div part="empty" hidden>No data</div><div part="tooltip" aria-hidden="true" hidden></div><table part="table" class="sr-only"><caption></caption><thead><tr></tr></thead><tbody></tbody></table>`;

/**
 * Base for all charts: data, label, height, resize, frame-batched rendering, empty state,
 * legend, screen-reader table, tooltip and `ds-chart-click`.
 * Subclasses implement `seriesKeys()`, `tableKeys()` and `draw()`.
 */
export abstract class DsChart extends HTMLElement {
  protected margin: Margin = { top: 16, right: 16, bottom: 32, left: 48 };

  #data: Datum[] = [];
  #frame = 0;
  #svg: SVGSVGElement;
  #empty: HTMLElement;
  #legend: HTMLUListElement;
  #tooltip: HTMLElement;
  #table: HTMLTableElement;
  #renderedWidth = -1;
  // The observer also fires once on observe(); only a real width change needs a render.
  #resize = new ResizeObserver(() => {
    if (this.clientWidth !== this.#renderedWidth) this.requestRender();
  });

  constructor() {
    super();
    const root = attach(this, template);
    this.#svg = root.querySelector('svg') as SVGSVGElement;
    this.#empty = root.querySelector('[part="empty"]') as HTMLElement;
    this.#legend = root.querySelector('[part="legend"]') as HTMLUListElement;
    this.#tooltip = root.querySelector('[part="tooltip"]') as HTMLElement;
    this.#table = root.querySelector('table') as HTMLTableElement;
  }

  /** Rows to plot: plain objects. Property only. */
  get data(): Datum[] {
    return this.#data;
  }
  set data(value: Datum[]) {
    this.#data = Array.isArray(value) ? value : [];
    this.requestRender();
  }

  /** Accessible name of the chart. Reflects to `label`. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(value: string) {
    this.setAttribute('label', value);
  }

  /** Chart height in px (default 300). Width follows the container. Reflects to `height`. */
  get height(): number {
    return Number(this.getAttribute('height')) || 300;
  }
  set height(value: number) {
    this.setAttribute('height', String(value));
  }

  connectedCallback(): void {
    // A framework may set `data` before the element is defined; that own property
    // would shadow the setter, so re-apply it through the setter.
    if (Object.prototype.hasOwnProperty.call(this, 'data')) {
      const value = this.data;
      delete (this as unknown as Record<string, unknown>)['data'];
      this.data = value;
    }
    this.#resize.observe(this);
    this.requestRender();
  }

  disconnectedCallback(): void {
    this.#resize.unobserve(this);
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  attributeChangedCallback(): void {
    this.requestRender();
  }

  /** Schedule one render for the next frame; repeated calls before then are merged. */
  protected requestRender(): void {
    if (this.#frame || !this.isConnected) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#render();
    });
  }

  /** Series shown as colors (bar/line: y-keys). */
  protected abstract seriesKeys(): string[];
  /** Row properties shown as columns of the screen-reader table. */
  protected abstract tableKeys(): string[];
  protected abstract draw(frame: ChartFrame): void;

  /** Legend entries; by default the series, shown when there are 2 or more. */
  protected legendItems(): string[] {
    const keys = this.seriesKeys();
    return keys.length > 1 ? keys : [];
  }

  protected color(i: number): string {
    const n = i % PALETTE.length;
    return `var(--ds-chart-color-${n + 1}, ${PALETTE[n]})`;
  }

  /** Wire hover tooltip and `ds-chart-click` onto marks, identically for every chart. */
  protected interactive<E extends SVGElement, M>(
    marks: Selection<E, M, SVGGElement, unknown>,
    info: (mark: M) => MarkInfo,
  ): void {
    // A concrete element type lets d3's typings resolve each event name to its event type.
    (marks as unknown as Selection<SVGElement, M, SVGGElement, unknown>)
      .style('cursor', 'pointer')
      .on('pointerenter', (e: PointerEvent, m: M) =>
        this.#showTooltip(e, info(m).text),
      )
      .on('pointermove', (e: PointerEvent, m: M) =>
        this.#showTooltip(e, info(m).text),
      )
      .on('pointerleave', () => {
        this.#tooltip.hidden = true;
      })
      .on('click', (_e: MouseEvent, m: M) => {
        const { datum, index, key } = info(m);
        this.dispatchEvent(
          new CustomEvent<ChartClickDetail>('ds-chart-click', {
            bubbles: true,
            composed: true,
            detail: { datum, index, key },
          }),
        );
      });
  }

  #showTooltip(e: PointerEvent, text: string): void {
    const box = this.getBoundingClientRect();
    this.#tooltip.textContent = text;
    this.#tooltip.style.left = `${e.clientX - box.left + 8}px`;
    this.#tooltip.style.top = `${e.clientY - box.top + 8}px`;
    this.#tooltip.hidden = false;
  }

  #render(): void {
    const empty = this.#data.length === 0;
    this.#svg.toggleAttribute('hidden', empty);
    this.#empty.hidden = !empty;
    this.#empty.style.height = `${this.height}px`;
    this.#tooltip.hidden = true;
    this.#renderLegend(empty ? [] : this.legendItems());
    this.#renderTable(empty);
    if (empty) return;

    this.#renderedWidth = this.clientWidth;
    const width = this.clientWidth || 300;
    const height = this.height;
    const svg = select(this.#svg)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('aria-label', this.label || null);
    svg.selectAll('*').remove();

    const m = this.margin;
    const g = svg
      .append('g')
      .attr('transform', `translate(${m.left},${m.top})`);
    this.draw({
      g,
      width: Math.max(0, width - m.left - m.right),
      height: Math.max(0, height - m.top - m.bottom),
      data: this.#data,
      keys: this.seriesKeys(),
      color: (i) => this.color(i),
    });
  }

  #renderLegend(items: string[]): void {
    this.#legend.hidden = items.length === 0;
    this.#legend.replaceChildren(
      ...items.map((text, i) => {
        const li = document.createElement('li');
        const swatch = document.createElement('span');
        swatch.className = 'swatch';
        swatch.style.background = this.color(i);
        li.append(swatch, document.createTextNode(text));
        return li;
      }),
    );
  }

  #renderTable(empty: boolean): void {
    const keys = empty ? [] : this.tableKeys();
    (this.#table.caption as HTMLTableCaptionElement).textContent = this.label;
    this.#table.hidden = empty;
    (this.#table.tHead?.rows[0] as HTMLTableRowElement).replaceChildren(
      ...keys.map((k) => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = k;
        return th;
      }),
    );
    this.#table.tBodies[0].replaceChildren(
      ...(empty ? [] : this.#data).map((row) => {
        const tr = document.createElement('tr');
        for (const k of keys) {
          const td = document.createElement('td');
          // textContent, never innerHTML: row data is untrusted.
          td.textContent = formatCell(row[k]);
          tr.append(td);
        }
        return tr;
      }),
    );
  }
}

function formatCell(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value == null ? '' : String(value);
}

declare global {
  interface HTMLElementEventMap {
    'ds-chart-click': CustomEvent<ChartClickDetail>;
  }
}
