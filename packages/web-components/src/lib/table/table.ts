import { styles } from '../../generated/table.styles.js';
import { attach } from '../shared/shadow.js';
import { define } from '../shared/define.js';

export interface DsTableColumn {
  /** Property of each row to show in this column. */
  key: string;
  /** Column header text. */
  header: string;
  /** Cell alignment. Use `end` for numbers so their digits line up. Default `start`. */
  align?: 'start' | 'end';
}

export type DsTableRow = Record<string, unknown>;

const template = document.createElement('template');
template.innerHTML = `<div part="scroller" class="scroller"><table part="table" class="table"><caption part="caption" hidden></caption><thead part="head"><tr></tr></thead><tbody part="body"></tbody></table></div>`;

/**
 * A display-only data table. Set `columns` and `rows` as properties; every cell renders as text.
 * @tag ds-table
 * @csspart scroller - Scrolls the table sideways when it is wider than the element.
 * @csspart table - The native table.
 * @csspart caption - The caption (shown when `caption` is set).
 * @csspart head - The thead.
 * @csspart body - The tbody.
 */
export class DsTable extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['caption'];

  #columns: DsTableColumn[] = [];
  #rows: DsTableRow[] = [];
  #caption: HTMLTableCaptionElement;
  #headRow: HTMLTableRowElement;
  #body: HTMLTableSectionElement;
  #scroller: HTMLElement;
  // A table wider than its box scrolls; only then is the scroller a focusable region,
  // so keyboard users can scroll it (WCAG 2.1.1) without an extra tab stop otherwise.
  #resize = new ResizeObserver(() => this.#updateScroller());

  constructor() {
    super();
    const root = attach(this, template, styles);
    this.#caption = root.querySelector('caption') as HTMLTableCaptionElement;
    this.#headRow = root.querySelector('thead tr') as HTMLTableRowElement;
    this.#body = root.querySelector('tbody') as HTMLTableSectionElement;
    this.#scroller = root.querySelector('[part="scroller"]') as HTMLElement;
  }

  connectedCallback(): void {
    this.#resize.observe(this.#scroller);
    this.#resize.observe(this.#scroller.firstElementChild as Element);
    // A framework may set these before the element is defined; that own property
    // would shadow the setter, so re-apply it through the setter.
    for (const prop of ['columns', 'rows'] as const) {
      if (Object.prototype.hasOwnProperty.call(this, prop)) {
        const value = this[prop];
        delete (this as unknown as Record<string, unknown>)[prop];
        this[prop] = value as never;
      }
    }
    this.#render();
  }

  /** Column definitions, in display order. Property only. */
  get columns(): DsTableColumn[] {
    return this.#columns;
  }
  set columns(value: DsTableColumn[]) {
    this.#columns = value ?? [];
    this.#render();
  }

  /** Row data; each row maps column keys to values. Property only. */
  get rows(): DsTableRow[] {
    return this.#rows;
  }
  set rows(value: DsTableRow[]) {
    this.#rows = value ?? [];
    this.#render();
  }

  /** Accessible table caption. Reflects to `caption`. */
  get caption(): string {
    return this.getAttribute('caption') ?? '';
  }
  set caption(value: string) {
    this.setAttribute('caption', value);
  }

  disconnectedCallback(): void {
    this.#resize.disconnect();
  }

  #updateScroller(): void {
    const s = this.#scroller;
    if (s.scrollWidth > s.clientWidth) {
      s.tabIndex = 0;
      s.setAttribute('role', 'region');
      s.setAttribute('aria-label', this.caption || 'Table');
    } else {
      s.removeAttribute('tabindex');
      s.removeAttribute('role');
      s.removeAttribute('aria-label');
    }
  }

  attributeChangedCallback(): void {
    this.#caption.textContent = this.caption;
    this.#caption.hidden = !this.caption;
  }

  #render(): void {
    this.#headRow.replaceChildren(
      ...this.#columns.map((c) => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = c.header;
        if (c.align === 'end') th.classList.add('text-end');
        return th;
      }),
    );
    this.#body.replaceChildren(
      ...this.#rows.map((row) => {
        const tr = document.createElement('tr');
        for (const c of this.#columns) {
          const td = document.createElement('td');
          // textContent, never innerHTML: row data is untrusted.
          td.textContent = row[c.key] == null ? '' : String(row[c.key]);
          if (c.align === 'end') td.classList.add('text-end');
          tr.append(td);
        }
        return tr;
      }),
    );
  }
}

define('ds-table', DsTable);

declare global {
  interface HTMLElementTagNameMap {
    'ds-table': DsTable;
  }
}
