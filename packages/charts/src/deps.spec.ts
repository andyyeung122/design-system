import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const D3 = ['d3-array', 'd3-axis', 'd3-scale', 'd3-selection', 'd3-shape'];

// Matches static `from '…'`, side-effect `import '…'` and dynamic `import('…')` specifiers.
const SPECIFIER = /(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g;

export function bareImports(source: string): string[] {
  return [...source.matchAll(SPECIFIER)]
    .map((m) => m[1])
    .filter((s) => !s.startsWith('.') && !s.startsWith('/'));
}

function jsFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.js'))
    .map((e) => join(e.parentPath, e.name));
}

describe('dependencies', () => {
  it('has the five D3 modules as peers and no runtime dependencies', () => {
    expect(Object.keys(pkg.peerDependencies ?? {}).sort()).toEqual(D3);
    expect(Object.keys(pkg.dependencies ?? {})).toEqual([]);
  });

  it('built dist imports nothing but the D3 peers', () => {
    const files = jsFiles(join(root, 'dist'));
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.flatMap((f) =>
      bareImports(readFileSync(f, 'utf8'))
        .filter((s) => !D3.includes(s))
        .map((s) => `${f}: ${s}`),
    );
    expect(offenders).toEqual([]);
  });

  it('detects bare imports (self-check)', () => {
    expect(
      bareImports(
        `import { x } from 'd3-scale'; import './a.js'; import('lit');`,
      ),
    ).toEqual(['d3-scale', 'lit']);
  });
});
