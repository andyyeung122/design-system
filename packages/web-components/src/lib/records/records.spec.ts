import { describe, expect, it, vi } from 'vitest';
import {
  DsRecordManager,
  type DsRecordChange,
  type DsRecordQuery,
  type DsServerRow,
  type DsViewRow,
} from './records.js';

type Order = {
  id: string;
  dept?: string | null;
  status?: string;
  amount?: number | null;
  qty?: number;
  price?: number;
  due?: Date;
  open?: boolean;
  supplier?: string;
};

const ids = (m: DsRecordManager<Order>): unknown[] =>
  Array.from({ length: m.rowCount }, (_, i) => m.rowAt(i)).map((r) =>
    r?.kind === 'record'
      ? r.record.id
      : `[${r?.kind === 'group' ? String(r.value) : '?'}]`,
  );

const changes = (m: DsRecordManager<Order>): DsRecordChange[] => {
  const seen: DsRecordChange[] = [];
  m.addEventListener('change', (e) => seen.push(e.detail));
  return seen;
};

describe('DsRecordManager, local sort', () => {
  it('sorts by several keys in order, and is stable', () => {
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: [
        { id: 'a', dept: 'IT', amount: 5 },
        { id: 'b', dept: 'HR', amount: 5 },
        { id: 'c', dept: 'IT', amount: 9 },
        { id: 'd', dept: 'HR', amount: 1 },
      ],
    });
    m.sort = [{ key: 'amount', dir: 'desc' }];
    expect(ids(m)).toEqual(['c', 'a', 'b', 'd']); // a before b: stable
    m.sort = [
      { key: 'dept', dir: 'asc' },
      { key: 'amount', dir: 'desc' },
    ];
    expect(ids(m)).toEqual(['b', 'd', 'c', 'a']);
  });

  it('puts empty values last in both directions', () => {
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: [
        { id: 'n', amount: null },
        { id: 'a', amount: 2 },
        { id: 'u' },
        { id: 'b', amount: 10 },
      ],
    });
    m.sort = [{ key: 'amount', dir: 'asc' }];
    expect(ids(m)).toEqual(['a', 'b', 'n', 'u']);
    m.sort = [{ key: 'amount', dir: 'desc' }];
    expect(ids(m)).toEqual(['b', 'a', 'n', 'u']);
  });

  it('sorts dates by time, booleans false first, text naturally', () => {
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: [
        { id: 'PO-10', due: new Date(2026, 1, 1), open: true },
        { id: 'PO-9', due: new Date(2026, 0, 1), open: false },
        { id: 'po-11', due: new Date(2025, 0, 1), open: true },
      ],
    });
    m.sort = [{ key: 'id', dir: 'asc' }];
    expect(ids(m)).toEqual(['PO-9', 'PO-10', 'po-11']);
    m.sort = [{ key: 'due', dir: 'asc' }];
    expect(ids(m)).toEqual(['po-11', 'PO-9', 'PO-10']);
    m.sort = [{ key: 'open', dir: 'asc' }];
    expect(ids(m)).toEqual(['PO-9', 'PO-10', 'po-11']);
  });

  it('uses a field compare and a derived value', () => {
    const rank: Record<string, number> = { High: 0, Mid: 1, Low: 2 };
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: [
        { id: 'a', status: 'Low', qty: 1, price: 50 },
        { id: 'b', status: 'High', qty: 3, price: 10 },
        { id: 'c', status: 'Mid', qty: 2, price: 40 },
      ],
      fields: {
        status: { compare: (x, y) => rank[x as string] - rank[y as string] },
        total: { value: (o) => (o.qty ?? 0) * (o.price ?? 0) },
      },
    });
    m.sort = [{ key: 'status', dir: 'asc' }];
    expect(ids(m)).toEqual(['b', 'c', 'a']);
    m.sort = [{ key: 'total', dir: 'desc' }];
    expect(ids(m)).toEqual(['c', 'a', 'b']);
    expect(m.getById('c')?.get('total')).toBe(80);
  });
});

describe('DsRecordManager, local filters', () => {
  const rows: Order[] = [
    { id: 'a', status: 'Approved', amount: 500, supplier: 'Steelworks Ltd' },
    { id: 'b', status: 'Draft', amount: 1500, supplier: 'Café STEEL' },
    { id: 'c', status: 'Rejected', amount: 2500, supplier: 'Timber Co' },
    { id: 'd', status: 'Approved', amount: null, supplier: 'Stéel Bros' },
  ];

  it('text is case- and accent-insensitive', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows });
    m.filters = { supplier: { type: 'text', contains: 'STEEL' } };
    expect(ids(m)).toEqual(['a', 'b', 'd']);
  });

  it('range is inclusive and leaves out empty values', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows });
    m.filters = { amount: { type: 'range', min: 500, max: 1500 } };
    expect(ids(m)).toEqual(['a', 'b']);
    m.filters = { amount: { type: 'range' } };
    expect(ids(m)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('range works on dates', () => {
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: [
        { id: 'jan', due: new Date(2026, 0, 15) },
        { id: 'mar', due: new Date(2026, 2, 15) },
      ],
    });
    m.filters = { due: { type: 'range', min: new Date(2026, 1, 1) } };
    expect(ids(m)).toEqual(['mar']);
  });

  it('set matches listed values; an empty list hides nothing', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows });
    m.filters = { status: { type: 'set', values: ['Approved', 'Draft'] } };
    expect(ids(m)).toEqual(['a', 'b', 'd']);
    m.filters = { status: { type: 'set', values: [] } };
    expect(ids(m)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('combines filters, takes custom tests, and removes one set to undefined', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows });
    m.filters = {
      status: { type: 'set', values: ['Approved', 'Draft'] },
      amount: { type: 'custom', test: (v, r) => v != null && r.id !== 'b' },
    };
    expect(ids(m)).toEqual(['a']);
    m.filters = { ...m.filters, amount: undefined };
    expect(Object.keys(m.filters)).toEqual(['status']);
    expect(ids(m)).toEqual(['a', 'b', 'd']);
  });
});

describe('DsRecordManager, local data changes', () => {
  it('adds, updates (moving the record, keeping its instance) and removes, with change details', () => {
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: [
        { id: 'a', amount: 1 },
        { id: 'b', amount: 2 },
      ],
    });
    m.sort = [{ key: 'amount', dir: 'asc' }];
    const seen = changes(m);

    m.add({ id: 'c', amount: 3 });
    const before = m.getById('a');
    m.update('a', { amount: 9 });
    expect(ids(m)).toEqual(['b', 'c', 'a']);
    expect(m.getById('a')).toBe(before);
    expect(before?.data).toEqual({ id: 'a', amount: 9 });

    m.remove('b', 'missing');
    expect(ids(m)).toEqual(['c', 'a']);
    m.remove('missing');
    expect(seen).toEqual([
      { reason: 'data', ids: ['c'] },
      { reason: 'data', ids: ['a'] },
      { reason: 'data', ids: ['b'] },
    ]);

    m.rows = [{ id: 'z', amount: 0 }];
    expect(ids(m)).toEqual(['z']);
    expect(m.getById('a')).toBeUndefined();
    expect(seen.at(-1)).toEqual({ reason: 'data' });
  });

  it('throws on a duplicate id and adds nothing', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows: [{ id: 'a' }] });
    expect(() => m.add({ id: 'b' }, { id: 'a' })).toThrow(/duplicate id a/);
    expect(() => m.add({ id: 'c' }, { id: 'c' })).toThrow(/duplicate/);
    expect(m.getById('b')).toBeUndefined();
    expect(
      () =>
        new DsRecordManager<Order>({
          idKey: 'id',
          rows: [{ id: 'x' }, { id: 'x' }],
        }),
    ).toThrow(/duplicate/);
  });

  it('rejects rows without an id, unknown ids and id changes', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows: [{ id: 'a' }] });
    expect(() => m.add({} as Order)).toThrow(/no "id" id/);
    expect(() => m.update('nope', {})).toThrow(RangeError);
    expect(() => m.update('a', { id: 'b' })).toThrow(/cannot change an id/);
  });

  it('numbers records without an idKey', () => {
    const m = new DsRecordManager<Order>({ rows: [{ id: 'x' }, { id: 'x' }] });
    expect(ids(m)).toEqual([1, 2]);
  });

  it('lists distinct non-empty values in order', () => {
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: [
        { id: 'a', status: 'Draft' },
        { id: 'b', status: 'Approved' },
        { id: 'c', status: 'Draft' },
        { id: 'd' },
      ],
    });
    expect(m.values('status')).toEqual(['Approved', 'Draft']);
  });
});

describe('DsRecordManager, grouping', () => {
  const rows: Order[] = [
    { id: 'a', dept: 'IT', status: 'Open', amount: 3 },
    { id: 'b', dept: 'HR', status: 'Open', amount: 1 },
    { id: 'c', dept: 'IT', status: 'Closed', amount: 2 },
    { id: 'd', dept: 'IT', status: 'Open', amount: 4 },
    { id: 'e', dept: null, status: 'Open', amount: 5 },
  ];

  it('groups two levels with counts after filtering, ordered by the sort', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows });
    m.groupBy = ['dept', 'status'];
    m.sort = [{ key: 'amount', dir: 'desc' }];
    expect(ids(m)).toEqual([
      '[HR]',
      '[Open]',
      'b',
      '[IT]',
      '[Closed]',
      'c',
      '[Open]',
      'd',
      'a',
      '[null]',
      '[Open]',
      'e',
    ]);
    expect(m.rowAt(3)).toMatchObject({
      kind: 'group',
      key: 'dept',
      value: 'IT',
      depth: 0,
      count: 3,
    });
    expect(m.rowAt(5)).toMatchObject({ kind: 'record', depth: 2 });

    m.sort = [{ key: 'dept', dir: 'desc' }];
    m.filters = { amount: { type: 'range', min: 2, max: 4 } };
    expect(ids(m)).toEqual(['[IT]', '[Closed]', 'c', '[Open]', 'a', 'd']);
    expect(m.rowAt(0)).toMatchObject({ count: 3 });
  });

  it('collapses and expands by id, all, or by default; state survives a re-sort and an update', () => {
    const m = new DsRecordManager<Order>({ idKey: 'id', rows });
    m.groupBy = ['dept'];
    const seen = changes(m);
    const it = m.rowAt(2) as Extract<DsViewRow<Order>, { kind: 'group' }>;
    expect(it.value).toBe('IT');

    m.toggleGroup(it.id);
    expect(ids(m)).toEqual(['[HR]', 'b', '[IT]', '[null]', 'e']);
    expect(m.rowAt(2)).toMatchObject({ expanded: false, count: 3 });
    expect(seen).toEqual([{ reason: 'groups' }]);

    m.sort = [{ key: 'dept', dir: 'desc' }];
    m.update('a', { amount: 99 });
    expect(ids(m)).toEqual(['[IT]', '[HR]', 'b', '[null]', 'e']);

    m.toggleGroup(it.id);
    expect(ids(m)).toEqual(['[IT]', 'a', 'c', 'd', '[HR]', 'b', '[null]', 'e']);
    m.collapseAll();
    expect(ids(m)).toEqual(['[IT]', '[HR]', '[null]']);
    m.expandAll();
    expect(m.rowCount).toBe(8);

    const closed = new DsRecordManager<Order>({
      idKey: 'id',
      rows,
      groupsExpanded: false,
    });
    closed.groupBy = ['dept'];
    expect(ids(closed)).toEqual(['[HR]', '[IT]', '[null]']);
  });
});

describe('DsRecordManager, server mode', () => {
  // A fake server over 250 orders; it answers each query from `data`, honouring the sort.
  const data: Order[] = Array.from({ length: 250 }, (_, i) => ({
    id: `o${i}`,
    amount: i,
  }));
  function serve(m: DsRecordManager<Order>, opts: { auto?: boolean } = {}) {
    const queries: DsRecordQuery<Order>[] = [];
    m.addEventListener('query', (e) => {
      queries.push(e.detail);
      if (opts.auto !== false) answer(e.detail);
    });
    return queries;
  }
  function answer(q: DsRecordQuery<Order>, total = data.length) {
    const sorted = q.sort[0]?.dir === 'desc' ? [...data].reverse() : data;
    const rows: DsServerRow<Order>[] = sorted
      .slice(q.offset, q.offset + q.limit)
      .map((d) => ({ kind: 'record', data: d }));
    q.respond({ total, rows });
  }

  it('loads blocks on demand, one query per block', () => {
    const m = new DsRecordManager<Order>({
      mode: 'server',
      idKey: 'id',
      blockSize: 100,
    });
    const queries = serve(m, { auto: false });
    expect(m.loading).toBe(true);
    expect(m.rowCount).toBe(0);
    expect(m.rowCount).toBe(0); // reading again does not ask again
    expect(queries.map((q) => [q.offset, q.limit])).toEqual([[0, 100]]);

    answer(queries[0]);
    expect(m.rowCount).toBe(250);
    expect(m.loading).toBe(false);
    expect(m.rowAt(99)).toMatchObject({ kind: 'record', depth: 0 });
    expect((m.rowAt(99) as { record: { id: string } }).record.id).toBe('o99');

    expect(m.rowAt(150)).toBeUndefined();
    expect(m.rowAt(160)).toBeUndefined();
    expect(m.rowAt(250)).toBeUndefined();
    expect(queries.map((q) => q.offset)).toEqual([0, 100]);
    expect(m.loading).toBe(true);
    answer(queries[1]);
    expect(m.getById('o150')?.data.amount).toBe(150);
  });

  it('on a query change: aborts the old signal, ignores its late answer, keeps rowCount until the new answer', () => {
    const m = new DsRecordManager<Order>({ mode: 'server', idKey: 'id' });
    const queries = serve(m, { auto: false });
    const seen = changes(m);
    expect(m.rowCount).toBe(0);
    answer(queries[0]);
    m.rowAt(120);
    const old = queries[1];

    m.sort = [{ key: 'amount', dir: 'desc' }];
    expect(old.signal.aborted).toBe(true);
    expect(m.rowCount).toBe(250);
    expect(m.loading).toBe(true);
    expect(m.rowAt(0)).toBeUndefined();
    const fresh = queries[2];
    expect(fresh.sort).toEqual([{ key: 'amount', dir: 'desc' }]);

    answer(old);
    expect(m.rowAt(120)).toBeUndefined();
    answer(fresh, 240);
    answer(fresh, 1); // a second answer is ignored too
    expect(m.rowCount).toBe(240);
    expect((m.rowAt(0) as { record: { id: string } }).record.id).toBe('o249');
    expect(seen.map((c) => c.reason)).toEqual(['rows', 'query', 'rows']);
  });

  it('asks again from an empty result after a change', () => {
    const m = new DsRecordManager<Order>({ mode: 'server', idKey: 'id' });
    const queries = serve(m, { auto: false });
    expect(m.rowCount).toBe(0);
    answer(queries[0], 0);
    expect(m.rowCount).toBe(0);
    m.filters = { amount: { type: 'range', min: 1 } };
    expect(m.rowCount).toBe(0);
    expect(queries).toHaveLength(2);
    expect(queries[1].filters).toEqual({ amount: { type: 'range', min: 1 } });
  });

  it('fail sets error without asking again until refresh', () => {
    const m = new DsRecordManager<Order>({ mode: 'server', idKey: 'id' });
    const queries = serve(m, { auto: false });
    const seen = changes(m);
    expect(m.rowCount).toBe(0);
    const boom = new Error('500');
    queries[0].fail(boom);
    expect(m.error).toBe(boom);
    expect(m.loading).toBe(false);
    expect(m.rowCount).toBe(0);
    expect(queries).toHaveLength(1);

    m.refresh();
    expect(m.error).toBeUndefined();
    expect(m.rowCount).toBe(0);
    expect(queries).toHaveLength(2);
    expect(seen.map((c) => c.reason)).toEqual(['error', 'query']);
  });

  it('passes group state to the server and fills in expanded', () => {
    const m = new DsRecordManager<Order>({ mode: 'server', idKey: 'id' });
    const queries = serve(m, { auto: false });
    m.groupBy = ['dept'];
    m.toggleGroup('g1');
    expect(m.rowCount).toBe(0);
    expect(queries[0]).toMatchObject({
      groupBy: ['dept'],
      collapsed: ['g1'],
      groupsExpanded: true,
    });
    queries[0].respond({
      total: 3,
      rows: [
        {
          kind: 'group',
          id: 'g1',
          key: 'dept',
          value: 'IT',
          count: 9,
          depth: 0,
        },
        {
          kind: 'group',
          id: 'g2',
          key: 'dept',
          value: 'HR',
          count: 1,
          depth: 0,
        },
        { kind: 'record', data: { id: 'x' }, depth: 1 },
      ],
    });
    expect(m.rowAt(0)).toMatchObject({ id: 'g1', expanded: false });
    expect(m.rowAt(1)).toMatchObject({ id: 'g2', expanded: true });
    expect(m.rowAt(2)).toMatchObject({ kind: 'record', depth: 1 });
  });

  it('updates a loaded record in place; add, remove, rows and values throw', () => {
    const m = new DsRecordManager<Order>({ mode: 'server', idKey: 'id' });
    serve(m);
    expect(m.rowCount).toBe(250); // answered synchronously by the fake server
    const listener = vi.fn();
    m.addEventListener('change', listener);
    m.update('o5', { amount: -1 });
    expect((m.rowAt(5) as { record: { data: Order } }).record.data.amount).toBe(
      -1,
    );
    expect(listener.mock.calls[0][0].detail).toEqual({
      reason: 'data',
      ids: ['o5'],
    });
    expect(() => m.add({ id: 'new' })).toThrow(/local mode only/);
    expect(() => m.remove('o1')).toThrow(/local mode only/);
    expect(() => (m.rows = [])).toThrow(/local mode only/);
    expect(() => m.values('amount')).toThrow(/local mode only/);
    expect(
      () => new DsRecordManager<Order>({ mode: 'server', rows: [] }),
    ).toThrow(/local mode only/);
  });
});

describe('DsRecordManager, speed', () => {
  it('re-sorts, re-filters and re-groups 10,000 records in under 200 ms each', () => {
    const depts = ['IT', 'HR', 'Finance', 'Ops', 'Sales'];
    const m = new DsRecordManager<Order>({
      idKey: 'id',
      rows: Array.from({ length: 10_000 }, (_, i) => ({
        id: `PO-${i}`,
        dept: depts[i % 5],
        status: i % 3 ? 'Approved' : 'Draft',
        amount: (i * 7919) % 10_007,
        supplier: `Supplier ${(i * 31) % 997}`,
      })),
    });
    const time = (fn: () => void) => {
      const start = performance.now();
      fn();
      return performance.now() - start;
    };
    const timings = {
      sortText: time(
        () =>
          (m.sort = [
            { key: 'supplier', dir: 'asc' },
            { key: 'id', dir: 'desc' },
          ]),
      ),
      sortNumber: time(() => (m.sort = [{ key: 'amount', dir: 'desc' }])),
      filter: time(
        () =>
          (m.filters = {
            supplier: { type: 'text', contains: 'plier 9' },
            status: { type: 'set', values: ['Approved'] },
          }),
      ),
      group: time(() => (m.groupBy = ['dept', 'status'])),
    };
    console.log('records speed (ms):', timings);
    for (const ms of Object.values(timings)) expect(ms).toBeLessThan(200);
  });
});

describe('DsRecordManager, typing', () => {
  interface Row {
    id: string;
    qty: number;
  }
  it('a manager of interface-typed rows fits a broader manager type (as ds-table.manager takes)', () => {
    // A compile error here means a member made the row type contravariant again (see DsField, DsFilter).
    const m: DsRecordManager<object> = new DsRecordManager<Row>({
      idKey: 'id',
      rows: [{ id: 'a', qty: 1 }],
      fields: { double: { value: (r) => r.qty * 2 } },
    });
    expect(m.getById('a')?.get('double')).toBe(2);
  });
});
