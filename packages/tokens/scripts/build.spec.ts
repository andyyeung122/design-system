import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { colors } from '../src/tokens.ts';
import {
  channels,
  contrastFailures,
  hostCss,
  tokensCss,
  variables,
} from './build.ts';

const dist = resolve(import.meta.dirname, '../dist');

describe('tokens.css', () => {
  const css = tokensCss();
  const blocks = {
    light: css.slice(
      css.indexOf(':root, [data-theme="light"] {'),
      css.indexOf('@media'),
    ),
    osDark: css.slice(
      css.indexOf('@media'),
      css.indexOf('[data-theme="dark"] {'),
    ),
    forcedDark: css.slice(
      css.indexOf('[data-theme="dark"] {'),
      css.indexOf('}', css.indexOf('[data-theme="dark"] {')),
    ),
  };

  it.each(Object.entries(blocks))('%s defines every token', (_, block) => {
    for (const [name] of variables()) expect(block).toContain(`--${name}:`);
  });

  it('holds RGB channels for each theme', () => {
    expect(blocks.light).toContain(
      `--ds-color-ink: ${channels(colors.ink[0])};`,
    );
    expect(blocks.osDark).toContain(
      `--ds-color-ink: ${channels(colors.ink[1])};`,
    );
    expect(blocks.osDark).toContain(':root:not([data-theme="light"])');
    expect(blocks.forcedDark).toContain(
      `--ds-color-ink: ${channels(colors.ink[1])};`,
    );
  });

  it('re-points the accent per binder with data-accent', () => {
    expect(css).toContain(
      "[data-accent='green'] {\n  --ds-color-accent: var(--ds-color-binder-green);\n  --ds-color-on-accent: var(--ds-color-on-binder-green);",
    );
  });

  it('is what the build wrote', () => {
    expect(readFileSync(join(dist, 'tokens.css'), 'utf8')).toBe(css);
  });
});

describe('host.css', () => {
  it('prefers the public token and falls back to the built-in value, per OS theme', () => {
    const css = hostCss();
    const [light, dark] = css.split('@media (prefers-color-scheme: dark)');
    expect(light).toContain(
      `--_color-ink: var(--ds-color-ink, ${channels(colors.ink[0])});`,
    );
    expect(dark).toContain(
      `--_color-ink: var(--ds-color-ink, ${channels(colors.ink[1])});`,
    );
  });
});

describe('contrast', () => {
  it('passes every required pair in both themes', () => {
    expect(contrastFailures()).toEqual([]);
  });

  it('reports a pair under its minimum', () => {
    const bad = {
      ...colors,
      'ink-muted': ['#c0c0c0', colors['ink-muted'][1]] as const,
    };
    expect(contrastFailures(bad)).toContainEqual(
      expect.objectContaining({
        fg: 'ink-muted',
        bg: 'surface',
        theme: 'light',
      }),
    );
  });

  it('fails the build on a bad pair', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tokens-'));
    const src = readFileSync(
      resolve(import.meta.dirname, '../src/tokens.ts'),
      'utf8',
    );
    const probe = src.replace(`ink: ['#16191d'`, `ink: ['#eeeeee'`);
    expect(probe).not.toBe(src);
    // Run a copy of the build against a broken palette, never touching the real source.
    const script = readFileSync(
      resolve(import.meta.dirname, 'build.ts'),
      'utf8',
    );
    writeFileSync(join(dir, 'tokens.ts'), probe);
    writeFileSync(
      join(dir, 'build.ts'),
      script.replace("'../src/tokens.ts'", "'./tokens.ts'"),
    );
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    let error = '';
    try {
      execFileSync(
        process.execPath,
        [join(dir, 'build.ts'), '--out', join(dir, 'out')],
        {
          stdio: 'pipe',
        },
      );
    } catch (e) {
      error = String((e as { stderr: Buffer }).stderr);
    }
    expect(error).toContain('ink on surface (light)');
  });
});

describe('Tailwind preset', () => {
  it('builds token utilities for apps', () => {
    const dir = mkdtempSync(join(tmpdir(), 'preset-'));
    const require = createRequire(import.meta.url);
    const cli = join(
      require.resolve('tailwindcss/package.json'),
      '../lib/cli.js',
    );
    writeFileSync(
      join(dir, 'page.html'),
      '<div class="bg-surface text-ink bg-accent/10 rounded-ear h-control"></div>',
    );
    writeFileSync(
      join(dir, 'tailwind.config.cjs'),
      `module.exports = { presets: [require(${JSON.stringify(join(dist, 'preset.cjs'))})], content: [${JSON.stringify(join(dir, 'page.html').replaceAll('\\', '/'))}], corePlugins: { preflight: false } };`,
    );
    writeFileSync(join(dir, 'in.css'), '@tailwind utilities;');
    const css = execFileSync(
      process.execPath,
      [cli, '-c', join(dir, 'tailwind.config.cjs'), '-i', join(dir, 'in.css')],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    expect(css).toContain(
      'background-color: rgb(var(--ds-color-surface) / var(--tw-bg-opacity, 1))',
    );
    expect(css).toContain(
      'color: rgb(var(--ds-color-ink) / var(--tw-text-opacity, 1))',
    );
    expect(css).toContain(
      'background-color: rgb(var(--ds-color-accent) / 0.1)',
    );
    expect(css).toContain('border-radius: var(--ds-radius-ear)');
    expect(css).toContain('height: var(--ds-size-control)');
  });
});
