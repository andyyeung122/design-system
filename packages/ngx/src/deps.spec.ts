import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));

// Matches static `from '…'` and side-effect `import '…'` specifiers.
const SPECIFIER = /(?:from\s*|import\s*)['"]([^'"]+)['"]/g;
const ALLOWED = (s: string) =>
  s.startsWith('@angular/') ||
  s === 'rxjs' ||
  s.startsWith('rxjs/') ||
  s.startsWith('@design-system/web-components/');

describe('dependencies', () => {
  it('peers are @angular/core and @angular/forms 22; the only dependency is web-components', () => {
    expect(pkg.peerDependencies).toEqual({
      '@angular/core': '>=22.0.0 <23.0.0',
      '@angular/forms': '>=22.0.0 <23.0.0',
    });
    expect(Object.keys(pkg.dependencies)).toEqual([
      '@design-system/web-components',
    ]);
  });

  it('the published package.json adds only tslib, which ng-packagr always adds', () => {
    const built = JSON.parse(read('dist/package.json'));
    expect(Object.keys(built.dependencies).sort()).toEqual([
      '@design-system/web-components',
      'tslib',
    ]);
  });

  it('built dist imports only @angular/*, rxjs and web-components subpaths', () => {
    const files = readdirSync(join(root, 'dist/fesm2022')).filter((f) =>
      f.endsWith('.mjs'),
    );
    expect(files.length).toBeGreaterThanOrEqual(1);
    const offenders = files.flatMap((f) =>
      [...read(`dist/fesm2022/${f}`).matchAll(SPECIFIER)]
        .map((m) => m[1])
        .filter((s) => !s.startsWith('.') && !ALLOWED(s))
        .map((s) => `${f}: ${s}`),
    );
    expect(offenders).toEqual([]);
  });
});
