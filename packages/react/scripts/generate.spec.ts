import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { collect, generate, render, type Manifest } from './generate.js';

const fixture: Manifest = {
  modules: [
    {
      path: 'src/lib/fancy-field/fancy-field.ts',
      declarations: [
        {
          kind: 'class',
          name: 'DsFancyField',
          tagName: 'ds-fancy-field',
          customElement: true,
          members: [
            { kind: 'field', name: 'value' }, // own writable field
            { kind: 'field', name: 'label' }, // inherited (flattened by the analyzer)
            { kind: 'field', name: 'validity', readonly: true },
            { kind: 'field', name: 'formAssociated', static: true },
            { kind: 'field', name: '#secret', privacy: 'private' },
            { kind: 'field', name: 'internals', privacy: 'protected' },
            { kind: 'method', name: 'focus' },
          ],
          events: [{ name: 'input' }, { name: 'ds-tab-change' }, {}],
        },
        { kind: 'function', name: 'helper' },
      ],
    },
    {
      path: 'src/lib/button/button.ts',
      declarations: [
        {
          kind: 'class',
          name: 'DsButton',
          tagName: 'ds-button',
          customElement: true,
        },
      ],
    },
  ],
};
const opts = { packageName: '@x/els' };

describe('collect', () => {
  it('keeps only public, writable, non-static fields and names events on<Pascal>', () => {
    const [button, field] = collect(fixture);
    expect(button).toMatchObject({
      component: 'Button',
      properties: [],
      events: [],
    });
    expect(field).toEqual({
      tagName: 'ds-fancy-field',
      className: 'DsFancyField',
      component: 'FancyField',
      file: 'fancy-field.ts',
      subpath: 'fancy-field',
      properties: ['value', 'label'],
      events: [
        ['onInput', 'input'],
        ['onDsTabChange', 'ds-tab-change'],
      ],
    });
  });

  it('rejects a manifest with no custom elements', () => {
    expect(() =>
      collect({ modules: [{ path: 'a.ts', declarations: [] }] }),
    ).toThrow(/no custom elements/);
  });
});

describe('render', () => {
  it('emits one wrapper per tag plus an index', () => {
    const files = render(fixture, opts);
    expect([...files.keys()]).toEqual([
      'button.ts',
      'fancy-field.ts',
      'index.ts',
    ]);
    const field = files.get('fancy-field.ts') as string;
    expect(field).toContain(`import '@x/els/fancy-field';`);
    expect(field).toContain(`import type { DsFancyField } from '@x/els';`);
    expect(field).toContain(`properties: ['value', 'label']`);
    expect(field).toContain(
      `events: { onInput: 'input', onDsTabChange: 'ds-tab-change' }`,
    );
    expect(files.get('button.ts')).toContain('Record<never, never>');
    expect(files.get('index.ts')).toContain(
      `export * from './fancy-field.js';`,
    );
  });

  it('uses a custom runtime specifier when given', () => {
    const files = render(fixture, { ...opts, runtime: '@design-system/react' });
    expect(files.get('button.ts')).toContain(
      `import { createComponent } from '@design-system/react';`,
    );
  });
});

describe('generate', () => {
  const dir = () => mkdtempSync(join(tmpdir(), 'gen-'));
  const snapshot = (out: string) =>
    Object.fromEntries(
      readdirSync(out).map((f) => [f, readFileSync(join(out, f), 'utf8')]),
    );

  it('is byte-identical across runs and deletes stale files', async () => {
    const work = dir();
    const manifest = join(work, 'm.json');
    const out = join(work, 'out');
    writeFileSync(manifest, JSON.stringify(fixture));

    await generate(manifest, out, opts);
    const first = snapshot(out);
    await generate(manifest, out, opts);
    expect(snapshot(out)).toEqual(first);
    expect(first['button.ts']).not.toContain('\r');

    const fewer = { modules: fixture.modules?.slice(1) };
    writeFileSync(manifest, JSON.stringify(fewer));
    await generate(manifest, out, opts);
    expect(readdirSync(out).sort()).toEqual(['button.ts', 'index.ts']);
  });

  it('fails clearly when the manifest is missing', async () => {
    await expect(
      generate(join(dir(), 'nope.json'), dir(), opts),
    ).rejects.toThrow(/Manifest not found/);
  });

  it('CLI exits non-zero with the message on bad input', () => {
    const script = join(import.meta.dirname, 'generate.ts');
    let status = 0;
    let stderr = '';
    try {
      execFileSync(
        process.execPath,
        [
          script,
          '--manifest',
          join(dir(), 'nope.json'),
          '--package',
          'x',
          '--out',
          dir(),
        ],
        { stdio: 'pipe' },
      );
    } catch (e) {
      const err = e as { status: number; stderr: Buffer };
      status = err.status;
      stderr = err.stderr.toString();
    }
    expect(status).toBe(1);
    expect(stderr).toContain('Manifest not found');
    // Spawns Node and loads Prettier: slow when the browser tests run in parallel.
  }, 30_000);
});
