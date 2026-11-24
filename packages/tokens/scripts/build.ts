/**
 * Generates the token outputs from src/tokens.ts and fails when a required colour pair
 * misses its contrast minimum. Run with Node 26: `node scripts/build.ts [--out dist]`.
 *
 * - tokens.css       public `--ds-*` variables for apps: light, OS dark, `data-theme`, `data-accent`
 * - host.css         `:host` private `--_*` variables for components: the public token or a default
 * - preset.cjs       Tailwind v3 preset over the public variables (apps)
 * - host-preset.cjs  the same preset over the private variables (component builds)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import {
  colors,
  contrastPairs,
  fontSizes,
  fonts,
  radii,
  shadows,
  sizes,
} from '../src/tokens.ts';

type Theme = 0 | 1; // index into a [light, dark] pair
const binders = ['blue', 'green', 'red', 'amber'] as const;

export function channels(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex)
    .split(' ')
    .map((c) => {
      const s = Number(c) / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Every required pair under its minimum, in either theme. */
export function contrastFailures(
  palette: Record<string, readonly [string, string]> = colors,
) {
  return contrastPairs.flatMap(([fg, bg, min]) =>
    (['light', 'dark'] as const).flatMap((theme, i) => {
      const ratio = contrast(palette[fg][i], palette[bg][i]);
      return ratio < min
        ? [{ fg, bg, theme, ratio: Number(ratio.toFixed(2)), min }]
        : [];
    }),
  );
}

/** Every variable as [name without `--`, light value, dark value]. */
export function variables(): Array<[string, string, string]> {
  const both = (v: string): [string, string] => [v, v];
  return [
    ...Object.entries(colors).map(([k, [l, d]]): [string, string, string] => [
      `ds-color-${k}`,
      channels(l),
      channels(d),
    ]),
    ...Object.entries(fonts).map(([k, v]): [string, string, string] => [
      `ds-font-${k}`,
      ...both(v),
    ]),
    ...Object.entries(fontSizes).map(([k, [v]]): [string, string, string] => [
      `ds-text-${k}`,
      ...both(v),
    ]),
    ...Object.entries(sizes).map(([k, v]): [string, string, string] => [
      `ds-size-${k}`,
      ...both(v),
    ]),
    ...Object.entries(radii).map(([k, v]): [string, string, string] => [
      `ds-radius-${k}`,
      ...both(v),
    ]),
    ...Object.entries(shadows).map(([k, [l, d]]): [string, string, string] => [
      `ds-shadow-${k}`,
      l,
      d,
    ]),
  ];
}

const block = (selector: string, theme: Theme, indent = '') =>
  `${indent}${selector} {\n${variables()
    .map((v) => `${indent}  --${v[0]}: ${v[1 + theme]};`)
    .join('\n')}\n${indent}}`;

export function tokensCss(): string {
  const accents = binders
    .map(
      (b) =>
        `[data-accent='${b}'] {\n  --ds-color-accent: var(--ds-color-binder-${b});\n  --ds-color-on-accent: var(--ds-color-on-binder-${b});\n}`,
    )
    .join('\n');
  return [
    '/* @design-system/tokens: generated from src/tokens.ts. Light by default, dark from the OS, `data-theme` forces either. */',
    block(':root, [data-theme="light"]', 0),
    `@media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])', 1, '  ')}\n}`,
    block('[data-theme="dark"]', 1),
    ':root, [data-theme="light"] { color-scheme: light; }',
    '[data-theme="dark"] { color-scheme: dark; }',
    '@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: dark; } }',
    '/* Give a region its binder colour: tabs, selection, focus and the first chart series follow it. */',
    accents,
    '',
  ].join('\n');
}

/** `:host` defaults: each private `--_x` is the public `--ds-x` when the app sets it, else the built-in value. */
export function hostCss(): string {
  const host = (theme: Theme) =>
    variables()
      .map(
        ([name, ...values]) =>
          `    --_${name.slice(3)}: var(--${name}, ${values[theme]});`,
      )
      .join('\n');
  return `:host {\n${host(0)}\n}\n@media (prefers-color-scheme: dark) {\n  :host {\n${host(1)}\n  }\n}\n`;
}

/** Tailwind v3 preset over `--ds-*` (prefix `ds-`) or the private `--_*` (prefix `_`). */
export function preset(prefix: 'ds-' | '_') {
  const v = (name: string) => `var(--${prefix}${name})`;
  const color = Object.fromEntries(
    Object.keys(colors).map((k) => [
      k,
      `rgb(${v(`color-${k}`)} / <alpha-value>)`,
    ]),
  );
  return {
    theme: {
      extend: {
        colors: color,
        fontFamily: { sans: v('font-sans'), mono: v('font-mono') },
        fontSize: Object.fromEntries(
          Object.entries(fontSizes).map(([k, [, lh]]) => [
            k,
            [v(`text-${k}`), lh],
          ]),
        ),
        spacing: Object.fromEntries(
          Object.keys(sizes).map((k) => [k, v(`size-${k}`)]),
        ),
        borderRadius: Object.fromEntries(
          Object.keys(radii).map((k) => [k, v(`radius-${k}`)]),
        ),
        boxShadow: Object.fromEntries(
          Object.keys(shadows).map((k) => [k, v(`shadow-${k}`)]),
        ),
      },
    },
  };
}

const cjs = (prefix: 'ds-' | '_') =>
  `// Generated from src/tokens.ts. Tailwind v3 preset.\nmodule.exports = ${JSON.stringify(preset(prefix), null, 2)};\n`;

export function build(out: string): void {
  const failures = contrastFailures();
  if (failures.length) {
    throw new Error(
      `Contrast below minimum:\n${failures
        .map((f) => `  ${f.fg} on ${f.bg} (${f.theme}): ${f.ratio} < ${f.min}`)
        .join('\n')}`,
    );
  }
  mkdirSync(out, { recursive: true });
  writeFileSync(resolve(out, 'tokens.css'), tokensCss());
  writeFileSync(resolve(out, 'host.css'), hostCss());
  writeFileSync(resolve(out, 'preset.cjs'), cjs('ds-'));
  writeFileSync(resolve(out, 'host-preset.cjs'), cjs('_'));
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: { out: { type: 'string', default: 'dist' } },
  });
  try {
    build(resolve(values.out));
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
