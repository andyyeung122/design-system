import type { ChartClickDetail } from '@design-system/charts';
import { describe, expect, it } from 'vitest';
import { BarChart } from './index.js';

// Type-level checks: `nx typecheck react-charts` fails if a valid line stops compiling, or
// if an expected-error line below compiles. Each expected error stays on one short line
// (handlers are named consts) so formatting can't move it away from its directive.
const rows = [{ month: 'Jan', online: 1 }];
const goodHandler = (e: CustomEvent<ChartClickDetail>) => e.detail.index;
const wrongHandler = (e: CustomEvent<{ index: string }>) => e;

function typeChecks() {
  return [
    <BarChart key="valid" xKey="month" yKeys={['online']} data={rows} />,
    <BarChart key="detail" onDsChartClick={goodHandler} />,
    // @ts-expect-error unknown prop
    <BarChart key="unknown" notAProp="x" />,
    // @ts-expect-error data must be an array of rows
    <BarChart key="data" data="x" />,
    // @ts-expect-error wrong handler type: detail.index is a number
    <BarChart key="handler" onDsChartClick={wrongHandler} />,
  ];
}

describe('chart wrapper types', () => {
  it('compile as written (see the expected-error lines)', () => {
    expect(typeChecks()).toHaveLength(5);
  });
});
