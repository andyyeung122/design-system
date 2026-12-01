import { styles } from '../../generated/table.styles.js';
import {
  DsRecordManager,
  type DsFilter,
  type DsGroupRow,
  type DsRecordChange,
  type DsRecord,
  type DsViewRow,
} from '../records/records.js';
import { attach } from '../shared/shadow.js';
import {
  filterFields,
  headerCell,
  MIN_WIDTH,
  nextSort,
  sortAnnouncement,
} from './header.js';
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
  /**
   * The cell's text, and the label of this value in group rows and the set filter (where `record`
   * is undefined). Sorting and filtering still use the raw value.
   */
  valueFormatter?: (value: unknown, record?: DsRecord<DsTableRow>) => string;
  /**
   * The cell's content: a Node is inserted as is, a string is written as text (never HTML).
   * Runs every time the cell shows a record, including when a row is reused while scrolling.
   */
  /** Sort by clicking the header (Shift+click adds a level). Default true. */
  sortable?: boolean;
  /** The header's filter: `text` (contains), `set` (checklist), `range` (min and max), or false. Default `text`. */
  filter?: 'text' | 'set' | 'range' | false;
  /** The set filter's values in server mode. Locally they come from `manager.values(key)`. */
  filterValues?: readonly unknown[];
  /** Resize by dragging the header's edge, or ←/→ on its focused handle. Default true. */
  resizable?: boolean;
  /** Move by dragging the header, or Ctrl+Shift+←/→ on it. Default true. */
  movable?: boolean;
  cellRenderer?: (
    value: unknown,
    record: DsRecord<DsTableRow>,
  ) => Node | string;
}

const OVERSCAN = 10;
// Rows drawn before the table has a size to measure, so an unbounded table fills in on the next frame.
const FIRST_WINDOW = 60;
const FILTER_DELAY = 200;
const RESIZE_STEP = 16;
// What a custom cell's content can hold that takes focus; a shadow host that delegates focus counts.
const CONTROL =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable]';
const controls = (cell: Element): HTMLElement[] =>
  [...cell.querySelectorAll<HTMLElement>('*')].filter(
    (el) => el.matches(CONTROL) || el.shadowRoot?.delegatesFocus,
  );
// How far a header must be dragged before it counts as a move, not a click.
const DRAG_START = 5;

const template = document.createElement('template');
template.innerHTML = `<div part="scroller" class="scroller"><table part="table" class="table" role="grid" aria-describedby="keys"><caption part="caption" hidden></caption><colgroup></colgroup><thead part="head"><tr aria-rowindex="1"></tr></thead><tbody part="body"></tbody></table></div><div class="sr-only" role="status"></div><div id="keys" hidden>On a column header: Enter sorts, Shift+Enter adds a sort level, Alt+Down Arrow opens the filter, Control+Shift+Left or Right Arrow moves the column. In a cell with controls: Enter or F2 enters them, Escape leaves.</div>`;

/**
 * A data grid. Give it `columns`, and either `rows` or a `DsRecordManager` as `manager`; the
 * manager sorts, filters and groups, and the table shows its view. Only the rows in view are
 * rendered once the table has a bounded height (`height` or `max-height`).
 * Keyboard: arrows move between cells, Enter or F2 reaches a custom cell's controls (Esc leaves), Home/End to the row's ends, Ctrl+Home/End to the grid's
 * ends, PageUp/PageDown by a screenful. On a header: Enter sorts, Shift+Enter adds a sort level,
 * Alt+ArrowDown opens the filter (Esc closes it), Ctrl+Shift+←/→ moves the column, and Tab
 * reaches its resize handle (←/→ resize). On a group row (when `manager.groupBy` is set): Enter
 * toggles, → expands, ← collapses.
 * @fires ds-column-resize - A column was resized. `detail: { key: string; width: number }`.
 * @fires ds-column-move - A column was moved. `detail: { key: string; from: number; to: number }`.
 * @tag ds-table
 * @csspart scroller - Scrolls the table when it is wider or taller than the element.
 * @csspart table - The native table (`role="grid"`, or `"treegrid"` when grouped).
 * @csspart caption - The caption (shown when `caption` is set).
 * @csspart head - The thead.
 * @csspart body - The tbody.
 * @csspart header-button - A sortable column's header button.
 * @csspart filter-button - A column's filter button.
 * @csspart filter-popover - The filter popover.
 * @csspart resize-handle - A column's resize handle.
 * @csspart group-row - A group row (its single cell holds the expand/collapse button).
 * @csspart placeholder-row - A server-mode row that hasn't loaded yet.
 * @csspart error-row - The row saying rows couldn't load, with its Retry button.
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
  #status: HTMLElement;
  // A text or range filter waiting out its typing delay; run early when the popover closes.
  #pendingFilter: (() => void) | null = null;
  // A server filter's row count is only known when its first answer arrives.
  #countPending = false;
  // A header drag just moved a column, so the click that ends it mustn't sort.
  #dragged = false;
  #filterTimer = 0;
  // Rendered rows by view index, reused while they stay in the window so a focused cell keeps its element.
  #rowEls = new Map<number, HTMLTableRowElement>();
  // What each rendered row last drew; `#generation` moves on every data or column change.
  #drawn = new WeakMap<
    HTMLTableRowElement,
    { row: DsViewRow<object> | undefined; generation: number }
  >();
  #generation = 0;
  #rowHeight = 0;
  // The cell that takes Tab: row -1 is the header.
  #focus = { row: -1, col: 0 };
  #frame = 0;
  #lastHeight = -1;
  #onChange = (e?: Event): void => {
    const reason = (e as CustomEvent<DsRecordChange> | undefined)?.detail
      .reason;
    this.#generation++;
    this.#updateHead();
    this.#render();
    if (reason === 'error') this.#announce("Rows couldn't load");
    if (reason === 'rows' && this.#countPending) {
      this.#countPending = false;
      this.#announceCount();
    }
  };
  // A table wider than its box scrolls; only then is the scroller a focusable region,
  // so keyboard users can scroll it (WCAG 2.1.1) without an extra tab stop otherwise.
  #resize = new ResizeObserver(() => {
    this.#updateScroller();
    this.#updateHandles();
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
    this.#status = root.querySelector('[role="status"]') as HTMLElement;
    this.#headRow.addEventListener(
      'toggle',
      (e) => this.#onFilterToggle(e as ToggleEvent),
      true,
    );
    this.#headRow.addEventListener('pointerdown', (e) =>
      this.#onHeadPointerDown(e),
    );
    this.#headRow.addEventListener('click', (e) => {
      if (this.#dragged) {
        this.#dragged = false;
        e.stopPropagation();
        return;
      }
      const th = (e.target as Element)
        .closest('[part="header-button"]')
        ?.closest('th');
      if (!th) return;
      this.#sortBy(
        this.#columns[Number(th.getAttribute('aria-colindex')) - 1],
        e.shiftKey,
      );
      th.focus();
    });
    this.#scroller.addEventListener('scroll', () => {
      if (!this.#frame)
        this.#frame = requestAnimationFrame(() => {
          this.#frame = 0;
          this.#render();
        });
    });
    this.#body.addEventListener('click', (e) => {
      const cell = (e.target as Element)
        .closest('.group-toggle')
        ?.closest('td');
      if (!cell) return;
      const { row } = this.#position(cell);
      this.#toggleGroup(row);
      cell.focus();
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
    this.#headRow.replaceChildren(...columns.map(headerCell));
    this.#updateHead();
    this.#updateHandles();
  }

  /** A focusable separator needs its value: the column's rendered width. */
  #updateHandles(): void {
    for (const handle of this.#headRow.querySelectorAll('.resize-handle'))
      handle.setAttribute(
        'aria-valuenow',
        String(Math.round((handle.parentElement as HTMLElement).offsetWidth)),
      );
  }

  /** Sort markers from `manager.sort`: `aria-sort` on the first level, direction and level on each. */
  #updateHead(): void {
    const sort = this.#manager.sort;
    this.#columns.forEach((c, i) => {
      const th = this.#headRow.cells[i];
      if (!th) return;
      const level = sort.findIndex((s) => s.key === c.key);
      const dir = sort[level]?.dir;
      if (level === 0)
        th.setAttribute(
          'aria-sort',
          dir === 'desc' ? 'descending' : 'ascending',
        );
      else th.removeAttribute('aria-sort');
      if (dir) th.dataset['sort'] = dir;
      else delete th.dataset['sort'];
      const filtered = this.#manager.filters[c.key] !== undefined;
      th.toggleAttribute('data-filtered', filtered);
      th.querySelector('[part="filter-button"]')?.setAttribute(
        'aria-label',
        `Filter ${c.header}${filtered ? ', active' : ''}`,
      );
      const mark = th.querySelector('.sort-mark');
      if (mark)
        mark.textContent =
          level >= 0 && sort.length > 1 ? String(level + 1) : '';
    });
  }

  #sortBy(column: DsTableColumn | undefined, add: boolean): void {
    if (!column || column.sortable === false) return;
    this.#manager.sort = nextSort(this.#manager.sort, column.key, add);
    this.#announce(sortAnnouncement(this.#manager.sort, this.#columns));
  }

  #onFilterToggle(e: ToggleEvent): void {
    const pop = e.target as HTMLElement;
    const th = pop.closest('th');
    const column =
      th && this.#columns[Number(th.getAttribute('aria-colindex')) - 1];
    if (!th || !column) return;
    if (e.newState === 'open') {
      this.#fillFilter(pop, column);
      const rect = (
        th.querySelector('[part="filter-button"]') as HTMLElement
      ).getBoundingClientRect();
      pop.style.top = `${rect.bottom + 4}px`;
      pop.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - pop.offsetWidth - 8))}px`;
      (
        pop.querySelector('ds-input, ds-checkbox') as HTMLElement | null
      )?.focus();
      return;
    }
    this.#pendingFilter?.();
    pop.replaceChildren();
    // Esc, or a click on the button: back to the header cell. A click elsewhere keeps its own focus.
    const active = this.shadowRoot?.activeElement;
    if (!active || pop.contains(active) || active.closest('th') === th)
      th.focus();
  }

  #fillFilter(pop: HTMLElement, column: DsTableColumn): void {
    const current = this.#manager.filters[column.key];
    const clear = document.createElement('ds-button');
    clear.textContent = 'Clear';
    clear.addEventListener('click', () => {
      this.#applyFilter(column, undefined);
      this.#fillFilter(pop, column);
      (
        pop.querySelector('ds-input, ds-checkbox') as HTMLElement | null
      )?.focus();
    });
    let values: readonly unknown[] = column.filterValues ?? [];
    if (!column.filterValues) {
      try {
        values = this.#manager.values(column.key);
      } catch {
        // A server manager has no local values; the column should give `filterValues`.
      }
    }
    const later = (run: () => void) => {
      clearTimeout(this.#filterTimer);
      this.#pendingFilter = run;
      this.#filterTimer = window.setTimeout(run, FILTER_DELAY);
    };
    pop.replaceChildren(
      ...filterFields(
        column,
        current,
        values,
        (f) => this.#applyFilter(column, f),
        later,
      ),
      clear,
    );
  }

  #applyFilter(column: DsTableColumn, filter: DsFilter | undefined): void {
    clearTimeout(this.#filterTimer);
    this.#pendingFilter = null;
    this.#manager.filters = { ...this.#manager.filters, [column.key]: filter };
    this.#countPending = this.#manager.loading;
    if (!this.#countPending) this.#announceCount();
  }

  #announceCount(): void {
    const n = this.#manager.rowCount;
    this.#announce(`${n} ${n === 1 ? 'row' : 'rows'}`);
  }

  /** Sets a column's width (never under its `minWidth`) without rebuilding the header. */
  #resizeColumn(index: number, width: number, commit: boolean): void {
    const column = this.#columns[index];
    const w = Math.round(Math.max(column.minWidth ?? MIN_WIDTH, width));
    this.#columns = this.#columns.map((c, i) =>
      i === index ? { ...c, width: w } : c,
    );
    (this.#colgroup.children[index] as HTMLElement).style.width = `${w}px`;
    this.#table.style.minWidth = `${this.#columns.reduce((sum, c) => sum + (c.width ?? c.minWidth ?? MIN_WIDTH), 0)}px`;
    this.#headRow.cells[index]
      ?.querySelector('.resize-handle')
      ?.setAttribute('aria-valuenow', String(w));
    if (commit)
      this.dispatchEvent(
        new CustomEvent('ds-column-resize', {
          detail: { key: column.key, width: w },
          bubbles: true,
          composed: true,
        }),
      );
  }

  #moveColumn(from: number, to: number): void {
    const columns = [...this.#columns];
    const column = columns[from];
    if (
      !column ||
      to < 0 ||
      to >= columns.length ||
      to === from ||
      column.movable === false
    )
      return;
    const hadFocus = this.shadowRoot?.activeElement?.closest('th') != null;
    columns.splice(from, 1);
    columns.splice(to, 0, column);
    this.#columns = columns;
    this.#generation++;
    this.#renderHead();
    this.#render();
    this.#setFocus({ row: -1, col: to }, hadFocus);
    this.#announce(
      `Moved ${column.header} to column ${to + 1} of ${columns.length}`,
    );
    this.dispatchEvent(
      new CustomEvent('ds-column-move', {
        detail: { key: column.key, from, to },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Drags on the header: from a resize handle, resize; from anywhere else on a movable header, move. */
  #onHeadPointerDown(e: PointerEvent): void {
    const target = e.target as Element;
    const th = target.closest('th');
    if (
      !th ||
      e.button !== 0 ||
      target.closest('[popover], [part="filter-button"]')
    )
      return;
    const index = Number(th.getAttribute('aria-colindex')) - 1;
    const startX = e.clientX;
    const capture = target as HTMLElement;
    try {
      capture.setPointerCapture(e.pointerId);
    } catch {
      // Scripted pointers (tests) have no active pointer to capture; the listeners below still work.
    }
    if (target.matches('.resize-handle')) {
      e.preventDefault();
      const startWidth = th.offsetWidth;
      const move = (m: PointerEvent) =>
        this.#resizeColumn(index, startWidth + m.clientX - startX, false);
      const up = () => {
        capture.removeEventListener('pointermove', move);
        // Fires the event once, on release.
        this.#resizeColumn(
          index,
          this.#columns[index].width ?? startWidth,
          true,
        );
      };
      capture.addEventListener('pointermove', move);
      capture.addEventListener('pointerup', up, { once: true });
      return;
    }
    if (!th.hasAttribute('data-movable')) return;
    let to = index;
    const cells = [...this.#headRow.cells];
    const mark = (x: number) => {
      to = cells.findIndex((c) => x < c.getBoundingClientRect().right);
      if (to < 0) to = cells.length - 1;
      for (const c of cells) delete c.dataset['drop'];
      if (to !== index)
        cells[to].dataset['drop'] = to < index ? 'before' : 'after';
    };
    const move = (m: PointerEvent) => {
      if (!this.#dragged && Math.abs(m.clientX - startX) < DRAG_START) return;
      this.#dragged = true;
      th.dataset['dragging'] = '';
      mark(m.clientX);
    };
    const up = () => {
      capture.removeEventListener('pointermove', move);
      for (const c of cells) {
        delete c.dataset['drop'];
        delete c.dataset['dragging'];
      }
      if (this.#dragged) this.#moveColumn(index, to);
      // The click that follows a drag is swallowed by the click handler, which resets this.
      if (!this.#dragged) return;
      setTimeout(() => (this.#dragged = false));
    };
    capture.addEventListener('pointermove', move);
    capture.addEventListener('pointerup', up, { once: true });
  }

  #announce(text: string): void {
    this.#status.textContent = text;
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
    this.#table.setAttribute(
      'role',
      manager.groupBy.length ? 'treegrid' : 'grid',
    );
    this.#clampFocus(count);
    // Only a focused cell is restored; focus in a filter field or a custom cell's control stays put.
    const active = this.shadowRoot?.activeElement;
    const hadFocus =
      !!active?.matches('td, th') && this.#table.contains(active);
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
    // After a failed load, the message and Retry go first in the rendered window, so they're in view.
    if (manager.error !== undefined) {
      const first = children.findIndex(
        (tr) => !tr.classList.contains('spacer'),
      );
      children.splice(first < 0 ? children.length : first, 0, this.#errorRow());
    }
    this.#body.replaceChildren(...children);
    // Reading the window's rows is what asks the server for them, so this is known only now.
    if (manager.loading) this.#table.setAttribute('aria-busy', 'true');
    else this.#table.removeAttribute('aria-busy');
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

  #errorRow(): HTMLTableRowElement {
    const tr = document.createElement('tr');
    tr.setAttribute('part', 'error-row');
    const td = document.createElement('td');
    td.colSpan = Math.max(1, this.#columns.length);
    const retry = document.createElement('ds-button');
    retry.textContent = 'Retry';
    retry.addEventListener('click', () => {
      this.#manager.refresh();
      // The button is gone now; focus goes back to the grid.
      this.#setFocus(this.#focus, true);
    });
    td.append("Rows couldn't load. ", retry);
    tr.append(td);
    return tr;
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
    const drawn = this.#drawn.get(tr);
    if (drawn && drawn.row === row && drawn.generation === this.#generation)
      return;
    this.#drawn.set(tr, { row, generation: this.#generation });
    // Rows inside groups carry their depth: `aria-level` for the tree, `--depth` for the indent.
    const grouped = this.#manager.groupBy.length > 0;
    if (grouped && row) {
      tr.setAttribute('aria-level', String(row.depth + 1));
      tr.style.setProperty('--depth', String(row.depth));
    } else {
      tr.removeAttribute('aria-level');
      tr.style.removeProperty('--depth');
    }
    const kind = row?.kind ?? 'placeholder';
    if (tr.dataset['kind'] !== kind) {
      tr.replaceChildren();
      tr.dataset['kind'] = kind;
    }
    if (!row) {
      this.#drawPlaceholder(tr);
      return;
    }
    if (row.kind === 'group') {
      this.#drawGroup(tr, row);
      return;
    }
    tr.removeAttribute('part');
    tr.removeAttribute('aria-expanded');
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
        // Out of the Tab order: one cell is the grid's tab stop; Enter or F2 reaches these.
        for (const control of controls(td)) control.tabIndex = -1;
      }
    });
  }

  /** One cell across the row: a button whose text is the label, "Dept: IT (3)". */
  #drawGroup(tr: HTMLTableRowElement, row: DsGroupRow): void {
    tr.setAttribute('part', 'group-row');
    tr.setAttribute('aria-expanded', String(row.expanded));
    let td = tr.cells[0];
    if (!td) {
      td = document.createElement('td');
      td.setAttribute('role', 'gridcell');
      td.setAttribute('aria-colindex', '1');
      td.tabIndex = -1;
      const button = document.createElement('button');
      button.type = 'button';
      button.tabIndex = -1;
      button.className = 'group-toggle';
      td.append(button);
      tr.append(td);
    }
    td.colSpan = Math.max(1, this.#columns.length);
    const column = this.#columns.find((c) => c.key === row.key);
    const value =
      row.value == null
        ? '(empty)'
        : column?.valueFormatter
          ? column.valueFormatter(row.value)
          : String(row.value);
    const mark = document.createElement('span');
    mark.className = 'group-mark';
    mark.setAttribute('aria-hidden', 'true');
    (td.firstElementChild as HTMLElement).replaceChildren(
      mark,
      `${column?.header ?? row.key}: ${value} (${row.count})`,
    );
  }

  /** A row not loaded yet: empty cells (still focusable, so the keyboard can move through) with a bar. */
  #drawPlaceholder(tr: HTMLTableRowElement): void {
    tr.setAttribute('part', 'placeholder-row');
    tr.removeAttribute('aria-expanded');
    if (tr.cells.length === this.#columns.length) return;
    tr.replaceChildren(
      ...this.#columns.map((_, i) => {
        const td = document.createElement('td');
        td.setAttribute('role', 'gridcell');
        td.tabIndex = -1;
        td.setAttribute('aria-colindex', String(i + 1));
        const bar = document.createElement('span');
        bar.className = 'placeholder';
        bar.setAttribute('aria-hidden', 'true');
        td.append(bar);
        return td;
      }),
    );
  }

  #toggleGroup(index: number): void {
    const row = this.#manager.rowAt(index);
    if (row?.kind === 'group') this.#manager.toggleGroup(row.id);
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
    for (const handle of this.#headRow.querySelectorAll<HTMLElement>(
      '.resize-handle',
    ))
      handle.tabIndex = handle.parentElement === target ? 0 : -1;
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
    // Keys inside a cell's own controls belong to those controls; the header's controls are ours.
    const target = e.target as Element;
    if (target.closest('[popover]')) return;
    const cell = target.closest('td');
    if (cell && cell !== target) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      cell.focus();
      return;
    }
    if (!cell && !target.closest('th')) return;
    const handleCol =
      Number(target.closest('th')?.getAttribute('aria-colindex')) - 1;
    if (target.matches('.resize-handle')) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const th = this.#headRow.cells[handleCol];
      const width = this.#columns[handleCol].width ?? th.offsetWidth;
      this.#resizeColumn(
        handleCol,
        width + (e.key === 'ArrowRight' ? RESIZE_STEP : -RESIZE_STEP),
        true,
      );
      return;
    }
    if (
      this.#focus.row < 0 &&
      e.ctrlKey &&
      e.shiftKey &&
      (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    ) {
      e.preventDefault();
      this.#moveColumn(
        this.#focus.col,
        this.#focus.col + (e.key === 'ArrowRight' ? 1 : -1),
      );
      return;
    }
    if (e.altKey && e.key === 'ArrowDown' && this.#focus.row < 0) {
      e.preventDefault();
      (
        this.#headRow.cells[this.#focus.col]?.querySelector(
          '[popover]',
        ) as HTMLElement | null
      )?.showPopover();
      return;
    }
    if (e.key === 'Enter' && this.#focus.row < 0) {
      e.preventDefault();
      this.#sortBy(this.#columns[this.#focus.col], e.shiftKey);
      return;
    }
    const current = this.#manager.rowAt(this.#focus.row);
    if (
      current?.kind === 'group' &&
      (e.key === 'Enter' ||
        (e.key === 'ArrowRight' && !current.expanded) ||
        (e.key === 'ArrowLeft' && current.expanded))
    ) {
      e.preventDefault();
      this.#manager.toggleGroup(current.id);
      return;
    }
    if (
      (e.key === 'Enter' || e.key === 'F2') &&
      current?.kind === 'record' &&
      cell
    ) {
      const first = controls(cell)[0];
      if (first) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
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
  interface HTMLElementEventMap {
    'ds-column-resize': CustomEvent<{ key: string; width: number }>;
    'ds-column-move': CustomEvent<{ key: string; from: number; to: number }>;
  }
}
