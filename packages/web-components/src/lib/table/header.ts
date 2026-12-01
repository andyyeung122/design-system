/**
 * ds-table's header pieces that need no table state: the header cell with its controls, the sort
 * cycle, and the filter popover's fields. The table owns state, focus and events.
 */
import '../button/button.js';
import '../checkbox/checkbox.js';
import type { DsCheckbox } from '../checkbox/checkbox.js';
import '../input/input.js';
import type { DsInput } from '../input/input.js';
import type { DsFilter, DsSort } from '../records/records.js';
import type { DsTableColumn } from './table.js';

export const MIN_WIDTH = 64;

// The set filter with nothing checked: hides every row (an empty `set` list hides nothing).
// shortcut: a server can't evaluate this custom filter; give it a serialisable form if server set filters need "none".
export const NOTHING: DsFilter = { type: 'custom', test: () => false };

/**
 * A header cell: the sort button (or plain text), the filter button and its popover, and the
 * resize handle. Text lives only in the label, so the cell's text is exactly the header.
 */
export function headerCell(
  c: DsTableColumn,
  index: number,
): HTMLTableCellElement {
  const th = document.createElement('th');
  th.scope = 'col';
  th.tabIndex = -1;
  th.setAttribute('aria-colindex', String(index + 1));
  if (c.align === 'end') th.classList.add('text-end');
  // A flex row inside the cell: only the label truncates, so the sort mark and funnel stay whole.
  const content = document.createElement('div');
  content.className = 'header-content';
  const label = document.createElement('span');
  label.className = 'header-label';
  label.textContent = c.header;
  if (c.sortable === false) {
    content.append(label);
  } else {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.setAttribute('part', 'header-button');
    button.className = 'header-button';
    const mark = document.createElement('span');
    mark.className = 'sort-mark';
    mark.setAttribute('aria-hidden', 'true');
    button.append(label, mark);
    content.append(button);
  }
  th.append(content);
  if (c.filter !== false) {
    const [button, pop] = filterControls(c);
    content.append(button);
    th.append(pop);
  }
  if (c.resizable !== false) {
    const handle = document.createElement('div');
    handle.setAttribute('part', 'resize-handle');
    handle.className = 'resize-handle';
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-label', `Resize ${c.header}`);
    handle.setAttribute('aria-valuemin', String(c.minWidth ?? MIN_WIDTH));
    handle.tabIndex = -1;
    th.append(handle);
  }
  if (c.movable !== false) th.dataset['movable'] = '';
  return th;
}

/** A filter button and its popover; the table fills the popover when it opens and empties it when it closes. */
function filterControls(column: DsTableColumn): HTMLElement[] {
  const button = document.createElement('button');
  button.type = 'button';
  button.tabIndex = -1;
  button.setAttribute('part', 'filter-button');
  button.className = 'filter-button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', `Filter ${column.header}`);
  const pop = document.createElement('div');
  pop.popover = 'auto';
  pop.setAttribute('part', 'filter-popover');
  pop.className = 'filter-popover';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', `Filter ${column.header}`);
  button.popoverTargetElement = pop;
  // The browser closes popovers on Esc too, but only for trusted key events; this covers scripted ones.
  pop.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    pop.hidePopover();
  });
  return [button, pop];
}

/** Click or Enter on a header: ascending, descending, off. `add` keeps the other levels. */
export function nextSort(
  sort: readonly DsSort[],
  key: string,
  add: boolean,
): DsSort[] {
  const current = sort.find((s) => s.key === key)?.dir;
  const dir: DsSort['dir'] | undefined =
    current === undefined ? 'asc' : current === 'asc' ? 'desc' : undefined;
  const others = add ? sort.filter((s) => s.key !== key) : [];
  if (!dir) return others;
  // Changing an existing level keeps its place; a new one goes last.
  const at =
    add && current ? sort.findIndex((s) => s.key === key) : others.length;
  others.splice(at, 0, { key, dir });
  return others;
}

export function sortAnnouncement(
  sort: readonly DsSort[],
  columns: readonly DsTableColumn[],
): string {
  if (!sort.length) return 'Sort cleared';
  const header = (key: string) =>
    columns.find((c) => c.key === key)?.header ?? key;
  return `Sorted by ${sort
    .map(
      (s) =>
        `${header(s.key)}, ${s.dir === 'asc' ? 'ascending' : 'descending'}`,
    )
    .join(', then ')}`;
}

/**
 * The filter popover's fields for a column. `apply` sets the filter now; `later` runs a text or
 * range edit after the typing delay. `values` are the set filter's choices.
 */
export function filterFields(
  column: DsTableColumn,
  current: DsFilter | undefined,
  values: readonly unknown[],
  apply: (filter: DsFilter | undefined) => void,
  later: (run: () => void) => void,
): HTMLElement[] {
  const type = column.filter || 'text';
  if (type === 'text') {
    const input = document.createElement('ds-input') as DsInput;
    input.label = 'Contains';
    input.value = current?.type === 'text' ? current.contains : '';
    input.addEventListener('input', () =>
      later(() =>
        apply(
          input.value ? { type: 'text', contains: input.value } : undefined,
        ),
      ),
    );
    return [input];
  }
  if (type === 'range') {
    const [min, max] = (['min', 'max'] as const).map((bound) => {
      const input = document.createElement('ds-input') as DsInput;
      input.label = bound === 'min' ? 'Min' : 'Max';
      input.type = 'number';
      const value = current?.type === 'range' ? current[bound] : undefined;
      input.value = value === undefined ? '' : String(Number(value));
      return input;
    });
    const read = (input: DsInput) =>
      input.value === '' ? undefined : Number(input.value);
    const applyRange = () => {
      const range = { type: 'range' as const, min: read(min), max: read(max) };
      apply(
        range.min === undefined && range.max === undefined ? undefined : range,
      );
    };
    for (const input of [min, max])
      input.addEventListener('input', () => later(applyRange));
    return [min, max];
  }
  const shown =
    current === NOTHING
      ? new Set<unknown>()
      : current?.type === 'set'
        ? new Set(current.values)
        : new Set(values);
  const all = document.createElement('ds-checkbox') as DsCheckbox;
  all.label = 'Select all';
  const boxes = values.map((v) => {
    const box = document.createElement('ds-checkbox') as DsCheckbox;
    box.label = column.valueFormatter ? column.valueFormatter(v) : String(v);
    box.checked = shown.has(v);
    return box;
  });
  const sync = () => {
    const n = boxes.filter((b) => b.checked).length;
    all.checked = n === boxes.length;
    all.indeterminate = n > 0 && n < boxes.length;
  };
  sync();
  const applySet = () => {
    const picked = values.filter((_, i) => boxes[i].checked);
    sync();
    apply(
      picked.length === values.length
        ? undefined
        : picked.length
          ? { type: 'set', values: picked }
          : NOTHING,
    );
  };
  all.addEventListener('change', () => {
    for (const b of boxes) b.checked = all.checked;
    applySet();
  });
  for (const b of boxes) b.addEventListener('change', applySet);
  const list = document.createElement('div');
  list.className = 'filter-list';
  list.append(...boxes);
  return [all, list];
}
