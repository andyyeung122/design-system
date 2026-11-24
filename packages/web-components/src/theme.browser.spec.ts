// Theme contract (SPEC-design-tokens SC3, SC4), run once with a light and once with a dark OS.
import hostCss from '@design-system/tokens/host.css?raw';
import tokensCss from '@design-system/tokens/tokens.css?raw';
import { afterEach, describe, expect, it } from 'vitest';
import './lib/button/button.js';
import './lib/input/input.js';
import './lib/table/table.js';

const osDark = matchMedia('(prefers-color-scheme: dark)').matches;

/** The built-in [light, dark] value of a token, read from the generated host defaults. */
function builtIn(token: string): [string, string] {
  const found = [
    ...hostCss.matchAll(
      new RegExp(`--_${token}: var\\(--ds-${token}, ([^)]+)\\)`, 'g'),
    ),
  ].map((m) => `rgb(${m[1].replaceAll(' ', ', ')})`);
  return [found[0], found[1]];
}

const face = (host: Element) =>
  getComputedStyle(
    host.shadowRoot?.querySelector('button') as HTMLButtonElement,
  ).backgroundColor;

function mount(html: string): HTMLElement {
  const div = document.createElement('div');
  div.innerHTML = html;
  document.body.append(div);
  return div;
}

let tokens: HTMLStyleElement | undefined;
function loadTokens() {
  tokens = document.createElement('style');
  tokens.textContent = tokensCss;
  document.head.append(tokens);
}

afterEach(() => {
  document.body.replaceChildren();
  tokens?.remove();
  tokens = undefined;
});

describe('with no app CSS', () => {
  it('follows the OS theme', () => {
    const [light, dark] = builtIn('color-surface');
    const view = mount('<ds-button>Save</ds-button>');
    expect(face(view.querySelector('ds-button') as Element)).toBe(
      osDark ? dark : light,
    );
  });
});

describe('with tokens.css', () => {
  it('data-theme on an ancestor forces the other theme', () => {
    loadTokens();
    const [light, dark] = builtIn('color-surface');
    const forced = osDark ? 'light' : 'dark';
    const view = mount(
      `<ds-button id="os">OS</ds-button><div data-theme="${forced}"><ds-button id="forced">Forced</ds-button></div>`,
    );
    expect(face(view.querySelector('#os') as Element)).toBe(
      osDark ? dark : light,
    );
    expect(face(view.querySelector('#forced') as Element)).toBe(
      osDark ? light : dark,
    );
  });

  it('data-accent re-points the accent inside its region only', () => {
    loadTokens();
    const theme = osDark ? 1 : 0;
    const view = mount(
      `<ds-button variant="primary" id="outside">Out</ds-button><section data-accent="green"><ds-button variant="primary" id="inside">In</ds-button></section>`,
    );
    expect(face(view.querySelector('#inside') as Element)).toBe(
      builtIn('color-binder-green')[theme],
    );
    expect(face(view.querySelector('#outside') as Element)).toBe(
      builtIn('color-binder-blue')[theme],
    );
  });

  it('the focus ring follows the region accent', async () => {
    loadTokens();
    const theme = osDark ? 1 : 0;
    const view = mount(
      '<section data-accent="red"><ds-button>Go</ds-button></section>',
    );
    const inner = view
      .querySelector('ds-button')
      ?.shadowRoot?.querySelector('button') as HTMLButtonElement;
    const { userEvent } = await import('vitest/browser');
    await userEvent.keyboard('{Tab}');
    expect(inner.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(inner).outlineColor).toBe(
      builtIn('color-binder-red')[theme],
    );
  });
});

describe('field states', () => {
  it('marks a field invalid only after the user leaves it invalid', async () => {
    const theme = osDark ? 1 : 0;
    const view = mount(
      '<ds-input label="Email" type="email" required></ds-input><ds-button>Next</ds-button>',
    );
    const input = view
      .querySelector('ds-input')
      ?.shadowRoot?.querySelector('input') as HTMLInputElement;
    const bad = builtIn('color-bad')[theme];
    // Required and empty, but untouched: not drawn as invalid yet.
    expect(getComputedStyle(input).borderTopColor).not.toBe(bad);
    const { userEvent } = await import('vitest/browser');
    await userEvent.type(input, 'x');
    await userEvent.keyboard('{Tab}');
    // The border colour transitions; wait for it to settle.
    await expect.poll(() => getComputedStyle(input).borderTopColor).toBe(bad);
    expect(getComputedStyle(input).boxShadow).toContain(bad);
  });
});

describe('table', () => {
  it('aligns a column to the end when it asks to', () => {
    const view = mount('<ds-table></ds-table>');
    const table = view.querySelector(
      'ds-table',
    ) as HTMLElementTagNameMap['ds-table'];
    table.columns = [
      { key: 'id', header: 'Order' },
      { key: 'amount', header: 'Amount', align: 'end' },
    ];
    table.rows = [{ id: 'PO-1', amount: '42,800.00' }];
    const [th0, th1] = table.shadowRoot?.querySelectorAll('th') ?? [];
    const [td0, td1] = table.shadowRoot?.querySelectorAll('td') ?? [];
    expect(getComputedStyle(th0).textAlign).toBe('start');
    expect(getComputedStyle(td0).textAlign).toBe('start');
    expect(getComputedStyle(th1).textAlign).toBe('end');
    expect(getComputedStyle(td1).textAlign).toBe('end');
  });

  it('makes the scroller a focusable region only while the table overflows', async () => {
    const view = mount(
      '<ds-table caption="Orders" style="width: 600px"></ds-table>',
    );
    const table = view.querySelector(
      'ds-table',
    ) as HTMLElementTagNameMap['ds-table'];
    table.columns = [{ key: 'a', header: 'Supplier' }];
    table.rows = [{ a: 'Halden Steel AB' }];
    const scroller = table.shadowRoot?.querySelector(
      '[part="scroller"]',
    ) as HTMLElement;
    await expect.poll(() => scroller.hasAttribute('tabindex')).toBe(false);
    table.style.width = '60px';
    await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
    expect(scroller.getAttribute('role')).toBe('region');
    expect(scroller.getAttribute('aria-label')).toBe('Orders');
    table.style.width = '600px';
    await expect.poll(() => scroller.hasAttribute('tabindex')).toBe(false);
  });
});
