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
  s === '@design-system/web-components' ||
  s.startsWith('@design-system/web-components/');

describe('dependencies', () => {
  it('peers on react >=18 and depends only on the web components', () => {
    expect(pkg.peerDependencies).toEqual({ react: '>=18' });
    expect(Object.keys(pkg.dependencies)).toEqual([
      '@design-system/web-components',
    ]);
  });

  it('built dist imports only react and the web components', () => {
    const files = readdirSync(join(root, 'dist'), {
      withFileTypes: true,
      recursive: true,
    })
      .filter((e) => e.isFile() && e.name.endsWith('.js'))
      .map((e) => join(e.parentPath, e.name));
    expect(files.length).toBeGreaterThan(14);
    const offenders = files.flatMap((f) =>
      bareImports(readFileSync(f, 'utf8'))
        .filter((s) => !ALLOWED(s))
        .map((s) => `${f}: ${s}`),
    );
    expect(offenders).toEqual([]);
  });
});
