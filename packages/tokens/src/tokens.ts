/**
 * The one source of every design token. `scripts/build.ts` generates tokens.css,
 * the Tailwind presets and the components' `:host` defaults from this file.
 */

/** Colours as [light, dark] hex. Each becomes `--ds-color-<name>` holding RGB channels. */
export const colors = {
  // Pressboard ground, white label-window surfaces, near-black ink.
  ground: ['#e9ecef', '#0f1114'],
  surface: ['#ffffff', '#181b20'],
  'surface-sunken': ['#eef0f2', '#121519'],
  ink: ['#16191d', '#e7eaee'],
  'ink-muted': ['#525a64', '#a3abb5'],
  // Hairlines for structure; `line-strong` for control borders (3:1, WCAG 1.4.11).
  line: ['#c9ced4', '#353b43'],
  'line-soft': ['#e3e6ea', '#252a30'],
  'line-strong': ['#7d8590', '#6c747e'],
  // Binder colours identify areas and series; never the only carrier of meaning.
  'binder-blue': ['#1d5ba6', '#6fa8f0'],
  'binder-green': ['#2a7d47', '#5cc283'],
  'binder-red': ['#c13a30', '#f0776c'],
  'binder-amber': ['#a87a00', '#e8be4a'],
  'on-binder-blue': ['#ffffff', '#0f1114'],
  'on-binder-green': ['#ffffff', '#0f1114'],
  'on-binder-red': ['#ffffff', '#0f1114'],
  'on-binder-amber': ['#16191d', '#0f1114'], // amber takes dark ink: white on amber is under 4.5:1
  // The accent defaults to blue; apps re-point it per area (see `data-accent` in tokens.css).
  accent: ['#1d5ba6', '#6fa8f0'],
  'on-accent': ['#ffffff', '#0f1114'],
  ok: ['#23713f', '#6fcf8f'],
  'ok-soft': ['#e3f1e7', '#16301f'],
  warn: ['#8a5a00', '#f0c25a'],
  'warn-soft': ['#fbf0d9', '#33280f'],
  bad: ['#b3261e', '#ff8a80'],
  'bad-soft': ['#fbe3e1', '#3a1a18'],
  // App shell: the navigation rail stays dark in both themes.
  rail: ['#16191d', '#0b0d10'],
  'on-rail': ['#c9ced4', '#a3abb5'],
  // Dims the page behind a modal; used with alpha.
  scrim: ['#16191d', '#000000'],
} as const satisfies Record<string, readonly [string, string]>;

export type ColorName = keyof typeof colors;

export const fonts = {
  sans: '"Archivo", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  mono: 'ui-monospace, "JetBrains Mono", "SF Mono", Consolas, monospace',
} as const;

/** Fixed type scale: [font size, line height]. */
export const fontSizes = {
  xs: ['0.71875rem', '1rem'], // 11.5px
  sm: ['0.8125rem', '1.25rem'], // 13px, body and controls
  md: ['0.875rem', '1.25rem'], // 14px
  lg: ['1rem', '1.5rem'], // 16px
  xl: ['1.375rem', '1.75rem'], // 22px, page titles
  '2xl': ['1.75rem', '2.25rem'], // 28px, headline figures
} as const;

/** Heights: one control height and one table-row height keep forms and tables dense and aligned. */
export const sizes = { control: '2.125rem', row: '2.5rem' } as const;

export const radii = { sm: '3px', md: '4px', ear: '6px' } as const;

/** The one elevation: overlays (dialog, popover). */
export const shadows = {
  overlay: ['0 12px 32px rgb(22 25 29 / 0.18)', '0 12px 32px rgb(0 0 0 / 0.5)'],
} as const;

/**
 * Pairs the build checks in both themes: [foreground, background, minimum ratio].
 * 4.5 for text, 3 for control borders and graphics (WCAG 1.4.3 and 1.4.11).
 */
export const contrastPairs: ReadonlyArray<
  readonly [ColorName, ColorName, number]
> = [
  ['ink', 'surface', 4.5],
  ['ink', 'ground', 4.5],
  ['ink', 'surface-sunken', 4.5],
  ['ink-muted', 'surface', 4.5],
  ['ink-muted', 'ground', 4.5],
  ['ink-muted', 'surface-sunken', 4.5],
  ['surface', 'ink', 4.5], // tooltip: inverted
  ['on-rail', 'rail', 4.5],
  ['on-accent', 'accent', 4.5],
  ['accent', 'surface', 3], // edges, rings and fills only: never text, so any binder can be the accent
  ['line-strong', 'surface', 3],
  ['ok', 'ok-soft', 4.5],
  ['warn', 'warn-soft', 4.5],
  ['bad', 'bad-soft', 4.5],
  ['ok', 'surface', 4.5],
  ['warn', 'surface', 4.5],
  ['bad', 'surface', 4.5],
  ['on-binder-blue', 'binder-blue', 4.5],
  ['on-binder-green', 'binder-green', 4.5],
  ['on-binder-red', 'binder-red', 4.5],
  ['on-binder-amber', 'binder-amber', 4.5],
  ['binder-blue', 'surface', 3],
  ['binder-green', 'surface', 3],
  ['binder-red', 'surface', 3],
  ['binder-amber', 'surface', 3],
];
