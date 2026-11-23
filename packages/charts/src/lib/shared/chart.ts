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
  :host { display: block; position: relative; }
  svg { display: block; overflow: visible; }
  [part='empty'] { display: flex; align-items: center; justify-content: center; color: #555; }
  [hidden] { display: none !important; }
</style><svg part="svg" role="img"></svg><div part="empty" hidden>No data</div>`;

/**
 * Base for all charts: data, label, height, resize, batched rendering and the empty state.
 * Subclasses implement `draw()` and `seriesKeys()`.
 */
export abstract class DsChart extends HTMLElement {
  protected margin: Margin = { top: 16, right: 16, bottom: 32, left: 48 };

  #data: Datum[] = [];
  #frame = 0;
  #svg: SVGSVGElement;
  #empty: HTMLElement;
  #resize = new ResizeObserver(() => this.requestRender());

  constructor() {
    super();
    const root = attach(this, template);
    this.#svg = root.querySelector('svg') as SVGSVGElement;
    this.#empty = root.querySelector('[part="empty"]') as HTMLElement;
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

  protected abstract seriesKeys(): string[];
  protected abstract draw(frame: ChartFrame): void;

  protected color(i: number): string {
    const n = i % PALETTE.length;
    return `var(--ds-chart-color-${n + 1}, ${PALETTE[n]})`;
  }

  #render(): void {
    const empty = this.#data.length === 0;
    this.#svg.toggleAttribute('hidden', empty);
    this.#empty.hidden = !empty;
    this.#empty.style.height = `${this.height}px`;
    if (empty) return;

    const width = this.clientWidth || 300;
    const height = this.height;
    const svg = select(this.#svg)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`);
    if (this.label) svg.attr('aria-label', this.label);
    else svg.attr('aria-label', null);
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
}
