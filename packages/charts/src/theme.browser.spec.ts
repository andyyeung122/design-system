// Chart theme contract (SPEC-design-tokens SC3, SC4), run once with a light and once with a dark OS.
import hostCss from '@design-system/tokens/host.css?raw';
import tokensCss from '@design-system/tokens/tokens.css?raw';
import { afterEach, describe, expect, it } from 'vitest';
import './lib/bar-chart/bar-chart.js';
import './lib/pie-chart/pie-chart.js';

const theme = matchMedia('(prefers-color-scheme: dark)').matches ? 1 : 0;

/** The built-in value of a token in the current OS theme, read from the generated host defaults. */
function builtIn(token: string): string {
  const found = [
    ...hostCss.matchAll(
      new RegExp(`--_${token}: var\\(--ds-${token}, ([^)]+)\\)`, 'g'),
    ),
  ].map((m) => `rgb(${m[1].replaceAll(' ', ', ')})`);
  if (!found[theme]) throw new Error(`No built-in value for ${token}`);
  return found[theme];
}

const data = [
  { month: 'Jan', online: 120, store: 80 },
  { month: 'Feb', online: 150, store: 95 },
];

function mount(html: string): HTMLElement {
  const div = document.createElement('div');
  div.innerHTML = html;
  document.body.append(div);
  for (const c of div.querySelectorAll<HTMLElement & { data: object[] }>(
    'ds-bar-chart, ds-pie-chart',
  )) {
    c.style.width = '400px';
    c.data = data;
  }
  return div;
}

/** Rendered fill of the first mark of each series. */
const fills = (chart: Element, selector: string) =>
  [...(chart.shadowRoot?.querySelectorAll(selector) ?? [])].map(
    (m) => getComputedStyle(m).fill,
  );

let tokens: HTMLStyleElement | undefined;
afterEach(() => {
  document.body.replaceChildren();
  tokens?.remove();
  tokens = undefined;
});

describe('series colours', () => {
  it('start from the accent, then a neutral, with no app CSS', async () => {
    const view = mount(
      '<ds-bar-chart label="Sales" x-key="month" y-keys="online,store"></ds-bar-chart>',
    );
    const chart = view.querySelector('ds-bar-chart') as Element;
    await expect
      .poll(() => [...new Set(fills(chart, '[part="bars"] rect'))].sort())
      .toEqual([builtIn('color-accent'), builtIn('color-ink-muted')].sort());
  });

  it('follow data-accent inside its region only', async () => {
    tokens = document.createElement('style');
    tokens.textContent = tokensCss;
    document.head.append(tokens);
    const view = mount(
      '<ds-bar-chart id="out" label="Out" x-key="month" y-keys="online"></ds-bar-chart><section data-accent="amber"><ds-bar-chart id="in" label="In" x-key="month" y-keys="online"></ds-bar-chart></section>',
    );
    await expect
      .poll(
        () =>
          fills(view.querySelector('#in') as Element, '[part="bars"] rect')[0],
      )
      .toBe(builtIn('color-binder-amber'));
    expect(
      fills(view.querySelector('#out') as Element, '[part="bars"] rect')[0],
    ).toBe(builtIn('color-binder-blue'));
  });

  it('parts pie slices with the surface colour', async () => {
    const view = mount(
      '<ds-pie-chart label="Share" label-key="month" value-key="online"></ds-pie-chart>',
    );
    const chart = view.querySelector('ds-pie-chart') as Element;
    await expect
      .poll(() => {
        const slice = chart.shadowRoot?.querySelector('[part="slices"] path');
        return slice ? getComputedStyle(slice).stroke : '';
      })
      .toBe(builtIn('color-surface'));
  });
});
