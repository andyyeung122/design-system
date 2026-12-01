import { styles } from '../../generated/table.styles.js';
import {
  DsRecordManager,
  type DsRecord,
  type DsViewRow,
} from '../records/records.js';
import { attach } from '../shared/shadow.js';
import { define } from '../shared/define.js';

export type DsTableRow = Record<string, unknown>;

export interface DsTableColumn {
  /** The manager field (for `rows`, the property of each row) shown in this column. */
  key: string;
  /** Column header text. */
  header: string;
  /** Cell alignment. Use `end` for numbers so their digits line up. Default `start`. */
  align?: 'start' | 'end';
  /** Width in px. Columns without one share the rest. */
  width?: number;
  /** Smallest width in px. Default 64. */
  minWidth?: number;
  /** The cell's text. Sorting and filtering still use the raw value. */
  valueFormatter?: (value: unknown, record: DsRecord<DsTableRow>) => string;
  /**
   * The cell's content: a Node is inserted as is, a string is written as text (never HTML).
   * Runs every time the cell shows a record, including when a row is reused while scrolling.
   */
  cellRenderer?: (
    value: unknown,
    record: DsRecord<DsTableRow>,
  ) => Node | string;
}

const OVERSCAN = 10;
const MIN_WIDTH = 64;
// Rows drawn before the table has a size to measure, so an unbounded table fills in on the next frame.
const FIRST_WINDOW = 60;

const template = document.createElement('template');
template.innerHTML = `<div part="scroller" class="scroller"><table part="table" class="table" role="grid"><caption part="caption" hidden></caption><colgroup></colgroup><thead part="head"><tr aria-rowindex="1"></tr></thead><tbody part="body"></tbody></table></div>`;

/**
 * A data grid. Give it `columns`, and either `rows` or a `DsRecordManager` as `manager`; the
 * manager sorts, filters and groups, and the table shows its view. Only the rows in view are
 * rendered once the table has a bounded height (`height` or `max-height`).
 * Keyboard: arrows move between cells, Home/End to the row's ends, Ctrl+Home/End to the grid's
 * ends, PageUp/PageDown by a screenful.
 * @tag ds-table
 * @csspart scroller - Scrolls the table when it is wider or taller than the element.
 * @csspart table - The native table (`role="grid"`).
 * @csspart caption - The caption (shown when `caption` is set).
 * @csspart head - The thead.
 * @csspart body - The tbody.
 */
export class DsTable extends HTMLElement {
  // Every reflected property is listed so the manifest records its attribute.
  static observedAttributes = ['caption'];

  #columns: DsTableColumn[] = [];
  // `object`, so an app's manager of any row type fits.
  #manager: DsRecordManager<object> = new DsRecordManager<DsTableRow>();
  #table: HTMLTableElement;
  #caption: HTMLTableCaptionElement;
  #colgroup: HTMLTableColElement;
  #headRow: HTMLTableRowElement;
  #body: HTMLTableSectionElement;
  #scroller: HTMLElement;
  // Rendered rows by view index, reused while they stay in the window so a focused cell keeps its element.
  #rowEls = new Map<number, HTMLTableRowElement>();
  // What each rendered row last drew; `#generation` moves on every data or column change.
  #drawn = new WeakMap<
    HTMLTableRowElement,
    { row: DsViewRow<object>; generation: number }
  >();
  #generation = 0;
  #rowHeight = 0;
  // The cell that takes Tab: row -1 is the header.
  #focus = { row: -1, col: 0 };
  #frame = 0;
  #lastHeight = -1;
  #onChange = (): void => {
    this.#generation++;
    this.#render();
  };
  // A table wider than its box scrolls; only then is the scroller a focusable region,
  // so keyboard users can scroll it (WCAG 2.1.1) without an extra tab stop otherwise.
  #resize = new ResizeObserver(() => {
    this.#updateScroller();
    if (this.#scroller.clientHeight !== this.#lastHeight) this.#render();
  });

  constructor() {
    super();
    const root = attach(this, template, styles);
    this.#table = root.querySelector('table') as HTMLTableElement;
    this.#caption = root.querySelector('caption') as HTMLTableCaptionElement;
    this.#colgroup = root.querySelector('colgroup') as HTMLTableColElement;
    this.#headRow = root.querySelector('thead tr') as HTMLTableRowElement;
    this.#body = root.querySelector('tbody') as HTMLTableSectionElement;
    this.#scroller = root.querySelector('[part="scroller"]') as HTMLElement;
    this.#scroller.addEventListener('scroll', () => {
      if (!this.#frame)
        this.#frame = requestAnimationFrame(() => {
          this.#frame = 0;
          this.#render();
        });
    });
    this.#table.addEventListener('keydown', (e) => this.#onKeydown(e));
    this.#table.addEventListener('focusin', (e) => {
      const cell = (e.target as Element).closest('td, th');
      if (cell) this.#setFocus(this.#position(cell), false);
    });
  }

  connectedCallback(): void {
    this.#resize.observe(this.#scroller);
    this.#resize.observe(this.#table);
    // A framework may set these before the element is defined; that own property
    // would shadow the setter, so re-apply it through the setter.
    for (const prop of ['manager', 'columns', 'rows'] as const) {
      if (Object.prototype.hasOwnProperty.call(this, prop)) {
        const value = this[prop];
        delete (this as unknown as Record<string, unknown>)[prop];
        this[prop] = value as never;
      }
    }
    this.#manager.addEventListener('change', this.#onChange);
    this.#renderHead();
    this.#render();
  }

  disconnectedCallback(): void {
    this.#resize.disconnect();
    this.#manager.removeEventListener('change', this.#onChange);
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  /** Column definitions, in display order. Property only. */
  get columns(): DsTableColumn[] {
    return this.#columns;
  }
  set columns(value: DsTableColumn[]) {
    this.#columns = value ?? [];
    this.#generation++;
    this.#renderHead();
    this.#render();
  }

  /** Row data; each row maps column keys to values. Reads and writes `manager`'s rows. Property only. */
  get rows(): DsTableRow[] {
    return this.#manager.rows as DsTableRow[];
  }
  set rows(value: DsTableRow[]) {
    this.#manager.rows = value ?? [];
    // Disconnected tables aren't listening to the manager yet.
    if (!this.isConnected) this.#onChange();
  }

  /**
   * The `DsRecordManager` that sorts, filters and groups the rows. Without one set, the table
   * makes a local manager, and `rows` writes to it. Property only.
   */
  get manager(): DsRecordManager<object> {
    return this.#manager;
  }
  set manager(value: DsRecordManager<object>) {
    if (this.isConnected)
      this.#manager.removeEventListener('change', this.#onChange);
    this.#manager = value ?? new DsRecordManager<DsTableRow>();
    if (this.isConnected)
      this.#manager.addEventListener('change', this.#onChange);
    this.#onChange();
  }

  /** Accessible table caption. Reflects to `caption`. */
  get caption(): string {
    return this.getAttribute('caption') ?? '';
  }
  set caption(value: string) {
    this.setAttribute('caption', value);
  }

  attributeChangedCallback(): void {
    this.#caption.textContent = this.caption;
    this.#caption.hidden = !this.caption;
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

  #renderHead(): void {
    const columns = this.#columns;
    this.#colgroup.replaceChildren(
      ...columns.map((c) => {
        const col = document.createElement('col');
        if (c.width) col.style.width = `${c.width}px`;
        return col;
      }),
    );
    this.#table.style.minWidth = `${columns.reduce((sum, c) => sum + (c.width ?? c.minWidth ?? MIN_WIDTH), 0)}px`;
    this.#table.setAttribute('aria-colcount', String(columns.length));
    this.#headRow.replaceChildren(
      ...columns.map((c, i) => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.tabIndex = -1;
        th.setAttribute('aria-colindex', String(i + 1));
        th.textContent = c.header;
        if (c.align === 'end') th.classList.add('text-end');
        return th;
      }),
    );
  }

  /** The view rows to draw: the window around the scroll position, plus the focused row. */
  #windowRows(count: number): number[] {
    const s = this.#scroller;
    const height = s.clientHeight;
    this.#lastHeight = height;
    let first = 0;
    let last = Math.min(count, FIRST_WINDOW);
    if (height > 0 && this.#rowHeight > 0) {
      const top = s.scrollTop - this.#body.offsetTop;
      first = Math.max(0, Math.floor(top / this.#rowHeight) - OVERSCAN);
      last = Math.min(
        count,
        Math.ceil((top + height) / this.#rowHeight) + OVERSCAN,
      );
    }
    const rows: number[] = [];
    const focus = this.#focus.row;
    if (focus >= 0 && focus < first) rows.push(focus);
    for (let i = first; i < last; i++) rows.push(i);
    if (focus >= last && focus < count) rows.push(focus);
    return rows;
  }

  #render(): void {
    const manager = this.#manager;
    const count = manager.rowCount;
    this.#table.setAttribute('aria-rowcount', String(count + 1));
    this.#clampFocus(count);
    const hadFocus = this.#table.contains(
      this.shadowRoot?.activeElement ?? null,
    );
    const indexes = this.#windowRows(count);
    const height = this.#rowHeight || 0;
    const rowEls = new Map<number, HTMLTableRowElement>();
    const children: HTMLTableRowElement[] = [];
    let next = 0;
    for (const i of indexes) {
      if (i > next && height) children.push(this.#spacer((i - next) * height));
      const tr = this.#rowEls.get(i) ?? document.createElement('tr');
      this.#drawRow(tr, i, manager.rowAt(i));
      rowEls.set(i, tr);
      children.push(tr);
      next = i + 1;
    }
    if (count > next && height)
      children.push(this.#spacer((count - next) * height));
    this.#rowEls = rowEls;
    this.#body.replaceChildren(...children);
    if (!this.#rowHeight && rowEls.size) {
      this.#rowHeight = (
        rowEls.values().next().value as HTMLTableRowElement
      ).offsetHeight;
      // Now the window can be sized; draw the spacers on the next frame.
      if (this.#rowHeight && count > rowEls.size)
        this.#scroller.dispatchEvent(new Event('scroll'));
    }
    this.#applyFocus(hadFocus);
  }

  #spacer(height: number): HTMLTableRowElement {
    const tr = document.createElement('tr');
    tr.className = 'spacer';
    tr.setAttribute('aria-hidden', 'true');
    const td = document.createElement('td');
    td.colSpan = Math.max(1, this.#columns.length);
    td.style.height = `${height}px`;
    tr.append(td);
    return tr;
  }

  #drawRow(
    tr: HTMLTableRowElement,
    index: number,
    row: DsViewRow<object> | undefined,
  ): void {
    tr.setAttribute('aria-rowindex', String(index + 2));
    if (!row) return;
    const drawn = this.#drawn.get(tr);
    if (drawn?.row === row && drawn.generation === this.#generation) return;
    this.#drawn.set(tr, { row, generation: this.#generation });
    if (row.kind !== 'record') return;
    const columns = this.#columns;
    while (tr.cells.length > columns.length) tr.lastElementChild?.remove();
    while (tr.cells.length < columns.length) {
      const td = document.createElement('td');
      td.setAttribute('role', 'gridcell');
      td.tabIndex = -1;
      td.setAttribute('aria-colindex', String(tr.cells.length + 1));
      tr.append(td);
    }
    columns.forEach((c, i) => {
      const td = tr.cells[i];
      td.classList.toggle('text-end', c.align === 'end');
      const record = row.record as DsRecord<DsTableRow>;
      const value = record.get(c.key);
      const content = c.cellRenderer
        ? c.cellRenderer(value, record)
        : c.valueFormatter
          ? c.valueFormatter(value, record)
          : value == null
            ? ''
            : String(value);
      // Strings always go in as text, never innerHTML: row data is untrusted.
      if (typeof content === 'string') {
        if (td.textContent !== content || td.childElementCount)
          td.textContent = content;
      } else {
        td.replaceChildren(content);
      }
    });
  }

  #clampFocus(count: number): void {
    const f = this.#focus;
    f.row = Math.min(f.row, count - 1);
    f.col = Math.max(0, Math.min(f.col, this.#columns.length - 1));
  }

  #cellAt(pos: { row: number; col: number }): HTMLElement | undefined {
    const tr = pos.row < 0 ? this.#headRow : this.#rowEls.get(pos.row);
    return (tr?.cells[pos.col] ?? tr?.cells[0]) as HTMLElement | undefined;
  }

  #position(cell: Element): { row: number; col: number } {
    const tr = cell.parentElement as HTMLTableRowElement;
    return {
      row: Number(tr.getAttribute('aria-rowindex')) - 2,
      col: Number(cell.getAttribute('aria-colindex')) - 1,
    };
  }

  /** Exactly one cell has tabindex 0; focus it when the grid already had focus. */
  #applyFocus(focus: boolean): void {
    const target = this.#cellAt(this.#focus);
    for (const cell of this.#table.querySelectorAll<HTMLElement>(
      '[tabindex="0"]',
    ))
      if (cell !== target) cell.tabIndex = -1;
    if (!target) return;
    target.tabIndex = 0;
    if (focus && this.shadowRoot?.activeElement !== target)
      target.focus({ preventScroll: true });
  }

  #setFocus(pos: { row: number; col: number }, focus: boolean): void {
    this.#focus = pos;
    if (focus) {
      this.#scrollIntoView(pos.row);
      this.#render();
    }
    this.#applyFocus(focus);
  }

  #scrollIntoView(row: number): void {
    const s = this.#scroller;
    // The header is sticky, so it's always in view; going to it means going to the top.
    if (row < 0) s.scrollTop = 0;
    if (row < 0 || !this.#rowHeight) return;
    const head = this.#headRow.offsetHeight;
    const top = this.#body.offsetTop + row * this.#rowHeight;
    if (top - head < s.scrollTop) s.scrollTop = top - head;
    else if (top + this.#rowHeight > s.scrollTop + s.clientHeight)
      s.scrollTop = top + this.#rowHeight - s.clientHeight;
  }

  #onKeydown(e: KeyboardEvent): void {
    // Keys inside a cell's own controls belong to those controls.
    if (!(e.target as Element).matches('td, th')) return;
    const count = this.#manager.rowCount;
    const lastCol = this.#columns.length - 1;
    const page = Math.max(
      1,
      Math.floor(
        (this.#scroller.clientHeight - this.#headRow.offsetHeight) /
          (this.#rowHeight || 40),
      ) - 1,
    );
    const { row, col } = this.#focus;
    const ctrl = e.ctrlKey || e.metaKey;
    const moves: Record<string, () => { row: number; col: number }> = {
      ArrowDown: () => ({ row: Math.min(count - 1, row + 1), col }),
      ArrowUp: () => ({ row: Math.max(-1, row - 1), col }),
      ArrowRight: () => ({ row, col: Math.min(lastCol, col + 1) }),
      ArrowLeft: () => ({ row, col: Math.max(0, col - 1) }),
      Home: () => (ctrl ? { row: -1, col: 0 } : { row, col: 0 }),
      End: () =>
        ctrl ? { row: count - 1, col: lastCol } : { row, col: lastCol },
      PageDown: () => ({ row: Math.min(count - 1, row + page), col }),
      PageUp: () => ({ row: Math.max(-1, row - page), col }),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    this.#setFocus(move(), true);
  }
}

define('ds-table', DsTable);

declare global {
  interface HTMLElementTagNameMap {
    'ds-table': DsTable;
  }
}
