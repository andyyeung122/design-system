import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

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

describe('zero runtime dependencies', () => {
  it('declares no dependencies or peerDependencies', () => {
    expect(Object.keys(pkg.dependencies ?? {})).toEqual([]);
    expect(Object.keys(pkg.peerDependencies ?? {})).toEqual([]);
  });

  it('built dist has no bare-module imports', () => {
    const files = jsFiles(join(root, 'dist'));
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.flatMap((f) =>
      bareImports(readFileSync(f, 'utf8')).map((s) => `${f}: ${s}`),
    );
    expect(offenders).toEqual([]);
  });

  it('detects bare imports (self-check)', () => {
    expect(
      bareImports(
        `import a from 'lit'; import './x.js'; import('tslib'); import "y";`,
      ),
    ).toEqual(['lit', 'tslib', 'y']);
  });
});
