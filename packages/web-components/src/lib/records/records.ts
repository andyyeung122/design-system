/**
 * Records for the data table: rows with stable ids, and a manager that sorts, filters and groups
 * them into one flat list of view rows, either locally or by asking the app's server in blocks.
 * No DOM, so it runs in browsers and Node.
 */

/** A record's id: the `idKey` field's value, or a generated sequence number. */
export type DsRecordId = string | number;

/** One sort level. The first entry in a sort list sorts first. */
export type DsSort = { key: string; dir: 'asc' | 'desc' };

/** A filter on one field. Every filter in `filters` must pass. */
export type DsFilter<T extends object = Record<string, unknown>> =
  /** Case- and accent-insensitive "contains". */
  | { type: 'text'; contains: string }
  /** Inclusive bounds on numbers or dates; empty values pass only when neither bound is set. */
  | { type: 'range'; min?: number | Date; max?: number | Date }
  /** The value is one of `values`; an empty list hides nothing. */
  | { type: 'set'; values: readonly unknown[] }
  // A method, so a manager of specific rows still fits where a broader one is expected (e.g. `ds-table`).
  | { type: 'custom'; test(value: unknown, record: DsRecord<T>): boolean };

/** Per-field options: a derived value (what the column shows) and a compare that replaces the default. */
// Methods, not function properties, so a manager of specific rows still fits a broader type.
export type DsField<T> = {
  value?(data: Readonly<T>): unknown;
  compare?(a: unknown, b: unknown): number;
};

/** A group row in the view. `count` is the number of records below it after filtering. */
export type DsGroupRow = {
  kind: 'group';
  id: string;
  key: string;
  value: unknown;
  depth: number;
  count: number;
  expanded: boolean;
};

/** A record row in the view. */
export type DsRecordRow<T extends object> = {
  kind: 'record';
  record: DsRecord<T>;
  depth: number;
};

/** One row of the view the table reads by index. */
export type DsViewRow<T extends object> = DsGroupRow | DsRecordRow<T>;

/** A row in a server answer. Groups may leave out `expanded`; the manager's collapsed state fills it in. */
export type DsServerRow<T> =
  | { kind: 'record'; data: T; depth?: number }
  | (Omit<DsGroupRow, 'expanded'> & { expanded?: boolean });

/** Fired when the view changes. `ids` lists the records a data change touched. */
export type DsRecordChange = {
  reason: 'data' | 'query' | 'groups' | 'rows' | 'error';
  ids?: DsRecordId[];
};

/** Server mode: the rows the table needs next, and how to answer. */
export type DsRecordQuery<T extends object> = {
  sort: readonly DsSort[];
  filters: Readonly<Record<string, DsFilter<T>>>;
  groupBy: readonly string[];
  /** Group ids toggled away from `groupsExpanded`: the collapsed ones when groups start expanded, else the expanded ones. */
  collapsed: string[];
  groupsExpanded: boolean;
  offset: number;
  limit: number;
  /** Aborts when the answer is no longer wanted; pass it to `fetch`. */
  signal: AbortSignal;
  /** `total` is the view's full row count; `rows` are the view rows from `offset` on. */
  respond(answer: { total: number; rows: readonly DsServerRow<T>[] }): void;
  fail(error: unknown): void;
};

export type DsRecordManagerEventMap<T extends object> = {
  change: CustomEvent<DsRecordChange>;
  query: CustomEvent<DsRecordQuery<T>>;
};

export type DsRecordManagerOptions<T> = {
  /** `local` (default) holds every record; `server` loads view rows in blocks through `query` events. */
  mode?: 'local' | 'server';
  /** The field holding each row's unique id. Without it, records get sequence numbers. */
  idKey?: string;
  /** Local mode: the initial rows. */
  rows?: readonly T[];
  fields?: Readonly<Record<string, DsField<T>>>;
  /** Whether groups start expanded. Default true. */
  groupsExpanded?: boolean;
  /** Server mode: rows per `query`. Default 100. */
  blockSize?: number;
};

const collator = new Intl.Collator(undefined, { numeric: true });

const isEmpty = (v: unknown): boolean => v == null || v === '';

/** The identity used to group, de-duplicate and set-filter values: empties are one value, dates compare by time. */
const valueKey = (v: unknown): unknown =>
  isEmpty(v) ? null : v instanceof Date ? v.getTime() : v;

const fold = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'boolean' && typeof b === 'boolean')
    return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}

/** The default compare puts empty values last in both directions; a field's own compare replaces all of it. */
function comparer(
  dir: DsSort['dir'],
  custom?: (a: unknown, b: unknown) => number,
): (a: unknown, b: unknown) => number {
  const sign = dir === 'desc' ? -1 : 1;
  if (custom) return (a, b) => sign * custom(a, b);
  return (a, b) => {
    const ea = isEmpty(a);
    const eb = isEmpty(b);
    if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1;
    return sign * compareValues(a, b);
  };
}

function matcher<T extends object>(
  key: string,
  filter: DsFilter<T>,
): (record: DsRecord<T>) => boolean {
  switch (filter.type) {
    case 'text': {
      const needle = fold(filter.contains);
      return (r) => fold(String(r.get(key) ?? '')).includes(needle);
    }
    case 'range': {
      const min = filter.min === undefined ? -Infinity : Number(filter.min);
      const max = filter.max === undefined ? Infinity : Number(filter.max);
      return (r) => {
        const v = r.get(key);
        if (isEmpty(v)) return min === -Infinity && max === Infinity;
        const n = Number(v);
        return n >= min && n <= max;
      };
    }
    case 'set': {
      if (!filter.values.length) return () => true;
      const allowed = new Set(filter.values.map(valueKey));
      return (r) => allowed.has(valueKey(r.get(key)));
    }
    case 'custom':
      return (r) => filter.test(r.get(key), r);
  }
}

let setData: <T extends object>(record: DsRecord<T>, data: Readonly<T>) => void;

/**
 * One row with a stable id. Created by `DsRecordManager`; an update gives it a new `data`
 * object and keeps the instance.
 */
export class DsRecord<T extends object = Record<string, unknown>> {
  /** Unique within its manager. */
  readonly id: DsRecordId;
  #data: Readonly<T>;
  readonly #fields: Readonly<Record<string, DsField<T>>>;

  static {
    setData = (record, data) => {
      record.#data = data;
    };
  }

  constructor(
    id: DsRecordId,
    data: Readonly<T>,
    fields: Readonly<Record<string, DsField<T>>> = {},
  ) {
    this.id = id;
    this.#data = data;
    this.#fields = fields;
  }

  /** The row object. */
  get data(): Readonly<T> {
    return this.#data;
  }

  /** A field's value, through the manager's `fields[key].value` getter when one is set. */
  get(key: string): unknown {
    const derive = this.#fields[key]?.value;
    return derive
      ? derive(this.#data)
      : (this.#data as Record<string, unknown>)[key];
  }
}

/**
 * Holds records and decides which rows the table shows, in what order: sorted, filtered and
 * grouped. The table reads the view by index through `rowCount` and `rowAt(i)`.
 * @fires change - When the view changes. `detail` is a `DsRecordChange`.
 * @fires query - Server mode: the table needs rows. `detail` is a `DsRecordQuery`; answer with `respond` or `fail`.
 */
export class DsRecordManager<
  T extends object = Record<string, unknown>,
> extends EventTarget {
  readonly #server: boolean;
  readonly #idKey: string | undefined;
  readonly #fields: Readonly<Record<string, DsField<T>>>;
  readonly #blockSize: number;
  #seq = 0;
  #records: DsRecord<T>[] = [];
  #byId = new Map<DsRecordId, DsRecord<T>>();
  #sort: readonly DsSort[] = Object.freeze([]);
  #filters: Readonly<Record<string, DsFilter<T>>> = Object.freeze({});
  #groupBy: readonly string[] = Object.freeze([]);
  #groupsExpanded: boolean;
  #toggled = new Set<string>();
  #view: DsViewRow<T>[] = [];
  // Server mode: loaded blocks, blocks being asked for (cleared on every query change) and blocks that failed.
  #blocks = new Map<number, DsViewRow<T>[]>();
  #pending = new Map<number, AbortController>();
  #failed = new Set<number>();
  #total: number | null = null;
  #lastTotal = 0;
  #error: unknown = undefined;

  constructor(options: DsRecordManagerOptions<T> = {}) {
    super();
    this.#server = options.mode === 'server';
    this.#idKey = options.idKey;
    this.#fields = options.fields ?? {};
    this.#groupsExpanded = options.groupsExpanded ?? true;
    this.#blockSize = options.blockSize ?? 100;
    if (options.rows) {
      this.#localOnly('rows');
      this.#records = this.#make(options.rows, this.#byId);
      this.#rebuild();
    }
  }

  /** Typed for `change` and `query`; other event types work as on any `EventTarget`. */
  override addEventListener<K extends keyof DsRecordManagerEventMap<T>>(
    type: K,
    listener: (event: DsRecordManagerEventMap<T>[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void {
    super.addEventListener(type, listener, options);
  }

  override removeEventListener<K extends keyof DsRecordManagerEventMap<T>>(
    type: K,
    listener: (event: DsRecordManagerEventMap<T>[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void {
    super.removeEventListener(type, listener, options);
  }

  /** Sort levels, first entry first. Setting it recomputes the view (local) or asks again (server). */
  get sort(): readonly DsSort[] {
    return this.#sort;
  }
  set sort(value: readonly DsSort[]) {
    this.#sort = Object.freeze([...value]);
    this.#requery('query');
  }

  /** One filter per field; all must pass. Set a field's filter to `undefined` to remove it. */
  get filters(): Readonly<Record<string, DsFilter<T>>> {
    return this.#filters;
  }
  set filters(value: Readonly<Record<string, DsFilter<T> | undefined>>) {
    this.#filters = Object.freeze(
      Object.fromEntries(
        Object.entries(value).filter(([, f]) => f !== undefined),
      ),
    ) as Readonly<Record<string, DsFilter<T>>>;
    this.#requery('query');
  }

  /** Fields to group by, outermost first. */
  get groupBy(): readonly string[] {
    return this.#groupBy;
  }
  set groupBy(value: readonly string[]) {
    this.#groupBy = Object.freeze([...value]);
    this.#requery('query');
  }

  /** Rows in the view, group rows included. Server mode: the last known total while reloading. */
  get rowCount(): number {
    if (!this.#server) return this.#view.length;
    // With nothing known to index, the table never calls rowAt, so ask for the first block here.
    if (this.#total === null && this.#lastTotal === 0) this.#load(0);
    return this.#total ?? this.#lastTotal;
  }

  /** The view row at `index`. Server mode: `undefined` until its block arrives (reading it asks for the block). */
  rowAt(index: number): DsViewRow<T> | undefined {
    if (!this.#server) return this.#view[index];
    if (index < 0 || index >= this.rowCount) return undefined;
    const block = Math.floor(index / this.#blockSize);
    const rows = this.#blocks.get(block);
    if (!rows) {
      this.#load(block);
      return undefined;
    }
    return rows[index - block * this.#blockSize];
  }

  /** Server mode: true from a query change until its first answer, and while any block is being loaded. */
  get loading(): boolean {
    return (
      this.#server &&
      (this.#pending.size > 0 ||
        (this.#total === null && this.#error === undefined))
    );
  }

  /** Server mode: the error from the last `fail`, cleared when the query changes or on `refresh()`. */
  get error(): unknown {
    return this.#error;
  }

  /** Local mode: every row, in the order added. Setting it replaces all records. */
  get rows(): readonly Readonly<T>[] {
    return this.#records.map((r) => r.data);
  }
  set rows(rows: readonly T[]) {
    this.#localOnly('rows');
    const byId = new Map<DsRecordId, DsRecord<T>>();
    this.#records = this.#make(rows, byId);
    this.#byId = byId;
    this.#rebuild();
    this.#emit('data');
  }

  /** Local mode: adds rows and returns their records. A duplicate id throws and adds nothing. */
  add(...rows: T[]): DsRecord<T>[] {
    this.#localOnly('add');
    const made = this.#make(rows, this.#byId);
    this.#records = this.#records.concat(made);
    this.#rebuild();
    this.#emit(
      'data',
      made.map((r) => r.id),
    );
    return made;
  }

  /** Merges `patch` into a record's data. Local mode re-sorts; server mode changes a loaded record in place. */
  update(id: DsRecordId, patch: Partial<T>): DsRecord<T> {
    const record = this.#byId.get(id);
    if (!record) throw new RangeError(`DsRecordManager: no record ${id}`);
    if (
      this.#idKey !== undefined &&
      this.#idKey in patch &&
      (patch as Record<string, unknown>)[this.#idKey] !== id
    )
      throw new TypeError('DsRecordManager: update cannot change an id');
    setData(record, { ...record.data, ...patch });
    if (!this.#server) this.#rebuild();
    this.#emit('data', [id]);
    return record;
  }

  /** Local mode: removes records. Unknown ids are skipped. */
  remove(...ids: DsRecordId[]): void {
    this.#localOnly('remove');
    const gone = new Set(ids.filter((id) => this.#byId.delete(id)));
    if (!gone.size) return;
    this.#records = this.#records.filter((r) => !gone.has(r.id));
    this.#rebuild();
    this.#emit('data', [...gone]);
  }

  /** The record with this id (server mode: if it is loaded). */
  getById(id: DsRecordId): DsRecord<T> | undefined {
    return this.#byId.get(id);
  }

  /** Local mode: the field's distinct non-empty values across all records, ascending. */
  values(key: string): unknown[] {
    this.#localOnly('values');
    const seen = new Map<unknown, unknown>();
    for (const r of this.#records) {
      const v = r.get(key);
      if (!isEmpty(v) && !seen.has(valueKey(v))) seen.set(valueKey(v), v);
    }
    return [...seen.values()].sort(comparer('asc', this.#fields[key]?.compare));
  }

  /** Expands or collapses one group by id. */
  toggleGroup(id: string): void {
    if (!this.#toggled.delete(id)) this.#toggled.add(id);
    this.#requery('groups');
  }

  expandAll(): void {
    this.#groupsExpanded = true;
    this.#toggled.clear();
    this.#requery('groups');
  }

  collapseAll(): void {
    this.#groupsExpanded = false;
    this.#toggled.clear();
    this.#requery('groups');
  }

  /** Server mode: drops every loaded block and asks again. Local mode: recomputes the view. */
  refresh(): void {
    this.#requery(this.#server ? 'query' : 'data');
  }

  #localOnly(member: string): void {
    if (this.#server)
      throw new TypeError(
        `DsRecordManager: ${member} is local mode only; change the server data, then call refresh()`,
      );
  }

  #idOf(data: T): DsRecordId {
    if (this.#idKey === undefined) return ++this.#seq;
    const id = (data as Record<string, unknown>)[this.#idKey];
    if (typeof id !== 'string' && typeof id !== 'number')
      throw new TypeError(`DsRecordManager: a row has no "${this.#idKey}" id`);
    return id;
  }

  /** Creates records, checking every id before any is added to `byId`. */
  #make(rows: readonly T[], byId: Map<DsRecordId, DsRecord<T>>): DsRecord<T>[] {
    const made = rows.map(
      (data) => new DsRecord(this.#idOf(data), data, this.#fields),
    );
    const seen = new Set<DsRecordId>();
    for (const { id } of made) {
      if (byId.has(id) || seen.has(id))
        throw new Error(`DsRecordManager: duplicate id ${id}`);
      seen.add(id);
    }
    for (const r of made) byId.set(r.id, r);
    return made;
  }

  #emit(reason: DsRecordChange['reason'], ids?: DsRecordId[]): void {
    this.dispatchEvent(
      new CustomEvent<DsRecordChange>('change', {
        detail: ids ? { reason, ids } : { reason },
      }),
    );
  }

  #requery(reason: DsRecordChange['reason']): void {
    if (this.#server) {
      for (const controller of this.#pending.values()) controller.abort();
      this.#pending.clear();
      this.#blocks.clear();
      this.#failed.clear();
      this.#byId.clear();
      this.#total = null;
      this.#error = undefined;
    } else {
      this.#rebuild();
    }
    this.#emit(reason);
  }

  #expanded(id: string): boolean {
    return this.#groupsExpanded !== this.#toggled.has(id);
  }

  /** Local mode: filter, then sort (reading each value once), then group and flatten. */
  #rebuild(): void {
    const tests = Object.entries(this.#filters).map(([key, f]) =>
      matcher(key, f),
    );
    let records = tests.length
      ? this.#records.filter((r) => tests.every((test) => test(r)))
      : this.#records;
    if (this.#sort.length) {
      const sort = this.#sort;
      const cmps = sort.map((s) =>
        comparer(s.dir, this.#fields[s.key]?.compare),
      );
      const keyed = records.map((record) => ({
        record,
        keys: sort.map((s) => record.get(s.key)),
      }));
      keyed.sort((a, b) => {
        for (let i = 0; i < cmps.length; i++) {
          const c = cmps[i](a.keys[i], b.keys[i]);
          if (c) return c;
        }
        return 0;
      });
      records = keyed.map((k) => k.record);
    }
    const view: DsViewRow<T>[] = [];
    if (this.#groupBy.length) this.#group(view, records, 0, []);
    else
      for (const record of records)
        view.push({ kind: 'record', record, depth: 0 });
    this.#view = view;
  }

  #group(
    view: DsViewRow<T>[],
    records: DsRecord<T>[],
    depth: number,
    path: [string, unknown][],
  ): void {
    const key = this.#groupBy[depth];
    const buckets = new Map<
      unknown,
      { value: unknown; records: DsRecord<T>[] }
    >();
    for (const record of records) {
      const value = record.get(key);
      const k = valueKey(value);
      let bucket = buckets.get(k);
      if (!bucket)
        buckets.set(
          k,
          (bucket = { value: isEmpty(value) ? null : value, records: [] }),
        );
      bucket.records.push(record);
    }
    const dir = this.#sort.find((s) => s.key === key)?.dir ?? 'asc';
    const cmp = comparer(dir, this.#fields[key]?.compare);
    const groups = [...buckets.values()].sort((a, b) => cmp(a.value, b.value));
    for (const group of groups) {
      const groupPath: [string, unknown][] = [
        ...path,
        [key, valueKey(group.value)],
      ];
      // The value path, not the position, so collapsed state survives re-sorts and data changes.
      const id = JSON.stringify(groupPath);
      const expanded = this.#expanded(id);
      view.push({
        kind: 'group',
        id,
        key,
        value: group.value,
        depth,
        count: group.records.length,
        expanded,
      });
      if (!expanded) continue;
      if (depth + 1 < this.#groupBy.length)
        this.#group(view, group.records, depth + 1, groupPath);
      else
        for (const record of group.records)
          view.push({ kind: 'record', record, depth: depth + 1 });
    }
  }

  /** Server mode: fires one `query` for a block unless it is loaded, being loaded, or failed. */
  #load(block: number): void {
    if (
      this.#blocks.has(block) ||
      this.#pending.has(block) ||
      this.#failed.has(block)
    )
      return;
    const controller = new AbortController();
    this.#pending.set(block, controller);
    // Answers to an older query, or a second answer, do nothing.
    const live = () => this.#pending.get(block) === controller;
    this.dispatchEvent(
      new CustomEvent<DsRecordQuery<T>>('query', {
        detail: {
          sort: this.#sort,
          filters: this.#filters,
          groupBy: this.#groupBy,
          collapsed: [...this.#toggled],
          groupsExpanded: this.#groupsExpanded,
          offset: block * this.#blockSize,
          limit: this.#blockSize,
          signal: controller.signal,
          respond: ({ total, rows }) => {
            if (!live()) return;
            this.#pending.delete(block);
            this.#total = this.#lastTotal = total;
            this.#blocks.set(
              block,
              rows
                .slice(0, this.#blockSize)
                .map((row) => this.#fromServer(row)),
            );
            this.#emit('rows');
          },
          fail: (error) => {
            if (!live()) return;
            this.#pending.delete(block);
            this.#failed.add(block);
            this.#error = error;
            this.#emit('error');
          },
        },
      }),
    );
  }

  #fromServer(row: DsServerRow<T>): DsViewRow<T> {
    if (row.kind === 'group')
      return { ...row, expanded: row.expanded ?? this.#expanded(row.id) };
    const record = new DsRecord(this.#idOf(row.data), row.data, this.#fields);
    this.#byId.set(record.id, record);
    return { kind: 'record', record, depth: row.depth ?? 0 };
  }
}
