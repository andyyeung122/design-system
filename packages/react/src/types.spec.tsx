import { describe, expect, it } from 'vitest';
import { DsRecordManager } from '@design-system/web-components';
import { Button, Input, Table, Tabs } from './index.js';

// Type-level checks: `nx typecheck react` fails if a valid line stops compiling, or if an
// expected-error line below compiles. Building the elements doesn't render them.
// Kept on its own line so formatting can never move it away from the directive above its use.
const wrongHandler = (e: CustomEvent<{ index: string }>) => e;
const wrongResize = (e: CustomEvent<{ width: string }>) => e;
const orders = new DsRecordManager<{ id: string; amount: number }>();
const badAlign = [
  { key: 'amount', header: 'Amount', align: 'middle' as const },
];

function typeChecks() {
  return [
    <Input
      key="valid"
      label="Email"
      value="a@b.c"
      data-test="x"
      onInput={(e) => e.type}
    />,
    <Tabs key="detail" onDsTabChange={(e) => e.detail.index.toFixed()} />,
    <Button key="variant" variant="primary" />,
    <Table
      key="align"
      columns={[{ key: 'amount', header: 'Amount', align: 'end' }]}
    />,
    <Table
      key="manager"
      manager={orders}
      onDsColumnResize={(e) => e.detail.width.toFixed()}
      onDsColumnMove={(e) => e.detail.to.toFixed()}
    />,
    // @ts-expect-error variant is primary, danger or neutral
    <Button key="bad-variant" variant="loud" />,
    // @ts-expect-error align is start or end
    <Table key="bad-align" columns={badAlign} />,
    // @ts-expect-error unknown prop
    <Input key="unknown" notAProp="x" />,
    // @ts-expect-error wrong prop type: value is a string
    <Input key="type" value={42} />,
    // @ts-expect-error wrong handler type: detail.index is a number
    <Tabs key="handler" onDsTabChange={wrongHandler} />,
    // @ts-expect-error wrong handler type: detail.width is a number
    <Table key="resize" onDsColumnResize={wrongResize} />,
  ];
}

describe('wrapper types', () => {
  it('compile as written (see the @ts-expect-error lines)', () => {
    expect(typeChecks()).toHaveLength(11);
  });
});
