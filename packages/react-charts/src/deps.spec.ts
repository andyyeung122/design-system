import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// Matches static `from '…'`, side-effect `import '…'` and dynamic `import('…')` specifiers.
const SPECIFIER = /(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g;
const bareImports = (source: string) =>
  [...source.matchAll(SPECIFIER)]
    .map((m) => m[1])
    .filter((s) => !s.startsWith('.') && !s.startsWith('/'));

const ALLOWED = (s: string) =>
  s === 'react' ||
  s === 'react/jsx-runtime' ||
  s === '@design-system/charts' ||
  s.startsWith('@design-system/charts/') ||
  // Only the runtime: the react package root would register every form component.
  s === '@design-system/react/runtime';

describe('dependencies', () => {
  it('passes on the react and D3 peers; depends on charts and the react runtime', () => {
    expect(Object.keys(pkg.peerDependencies).sort()).toEqual([
      'd3-array',
      'd3-axis',
      'd3-scale',
      'd3-selection',
      'd3-shape',
      'react',
    ]);
    expect(pkg.peerDependencies.react).toBe('>=18');
    expect(Object.keys(pkg.dependencies).sort()).toEqual([
      '@design-system/charts',
      '@design-system/react',
    ]);
  });

  it('built dist imports only react, the charts and @design-system/react/runtime', () => {
    const files = readdirSync(join(root, 'dist'), {
      withFileTypes: true,
      recursive: true,
    })
      .filter((e) => e.isFile() && e.name.endsWith('.js'))
      .map((e) => join(e.parentPath, e.name));
    expect(files.length).toBeGreaterThanOrEqual(4);
    const offenders = files.flatMap((f) =>
      bareImports(readFileSync(f, 'utf8'))
        .filter((s) => !ALLOWED(s))
        .map((s) => `${f}: ${s}`),
    );
    expect(offenders).toEqual([]);
  });
});
