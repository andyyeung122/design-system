import { expect, waitFor } from 'storybook/test';

/** All matches inside a chart's shadow root. */
export const all = (chart: HTMLElement, sel: string) => [
  ...(chart.shadowRoot?.querySelectorAll<HTMLElement>(sel) ?? []),
];

export const svg = (chart: HTMLElement) =>
  chart.shadowRoot?.querySelector('svg') as SVGSVGElement;
export const tooltip = (chart: HTMLElement) =>
  chart.shadowRoot?.querySelector('[part="tooltip"]') as HTMLElement;
export const legend = (chart: HTMLElement) =>
  all(chart, '[part="legend"] li').map((li) => li.textContent);

/** Screen-reader table as [header, ...rows] of cell text. */
export const table = (chart: HTMLElement) =>
  all(chart, 'table tr').map((tr) =>
    [...tr.children].map((c) => c.textContent),
  );

/** Wait until the chart has rendered at least `n` matches of `sel`. */
export const rendered = (chart: HTMLElement, sel: string, n = 1) =>
  waitFor(() => expect(all(chart, sel).length).toBeGreaterThanOrEqual(n));

/** Render the chart inside a wrapper of a fixed width; returns the wrapper. */
export function sized(chart: HTMLElement, width: number) {
  const wrap = document.createElement('div');
  wrap.style.width = `${width}px`;
  wrap.append(chart);
  return wrap;
}

/** HTML-looking text that must render as text, never as elements. */
export const XSS = '<img src=x onerror="window.__chartPwned=1">';
export const notPwned = () =>
  expect((window as { __chartPwned?: number }).__chartPwned).toBeUndefined();
