import { DsChart } from './chart.js';

/** Shared `x-key` / `y-keys` handling for bar and line charts. */
export abstract class DsXYChart extends DsChart {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['label', 'height', 'x-key', 'y-keys'];

  /** Row property used for the x axis. Reflects to `x-key`. */
  get xKey(): string {
    return this.getAttribute('x-key') ?? 'x';
  }
  set xKey(value: string) {
    this.setAttribute('x-key', value);
  }

  /** Row properties plotted as series, one each. Reflects to `y-keys` (comma-separated). */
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
}
