# Design: Index & Binder

The visual system of the `@design-system` components, described from what shipped
(2026-11-24). Product context is in [PRODUCT.md](PRODUCT.md); the token values live in
[`packages/tokens/src/tokens.ts`](packages/tokens/src/tokens.ts).

## Idea

Everything is filed. Screens sit on a pressboard-grey ground; content sits in white "label
window" surfaces with hairline rules; each work area of an app owns a binder colour, and that
colour follows it into tabs, checked controls, focus rings and chart series. The look is built
for people who work in dense screens for hours: legible, aligned, quiet, and specific.

## Colour

All colours are tokens, `--ds-color-<name>`, holding RGB channels, with a light and a dark value.

| Role            | Tokens                                                              | Use                                                                 |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Ground          | `ground`                                                            | The page behind everything                                          |
| Surfaces        | `surface`, `surface-sunken`                                         | Panels, fields, tables; sunken for header bands and inactive tabs   |
| Ink             | `ink`, `ink-muted`                                                  | Text; muted for labels, axes and secondary figures                  |
| Lines           | `line`, `line-soft`, `line-strong`                                  | Panel edges; row rules; control borders (3:1)                       |
| Accent          | `accent`, `on-accent`                                               | Primary buttons, checked controls, focus, active tab edge, series 1 |
| Binder colours  | `binder-blue`, `binder-green`, `binder-red`, `binder-amber` + `on-` | Identify areas and series; never the only carrier of meaning        |
| Status          | `ok`, `warn`, `bad` + `-soft` backgrounds                           | Validation and alerts, always with text                             |
| Shell and scrim | `rail`, `on-rail`, `scrim`                                          | A navigation rail that stays dark; the dim behind a modal           |

- **Rule: the accent is never text.** It is used for edges, rings and fills, so any binder colour
  can be an area's accent (amber fails as text on white).
- **Rule: one binder colour per region.** `data-accent` on a region re-points the accent;
  everything else stays neutral.
- **Contrast is enforced by the build**: 4.5:1 for text pairs and 3:1 for control borders and
  graphics, in both themes.

## Type

One sans family (`--ds-font-sans`: Archivo, falling back to the system UI font; components never
fetch fonts) and one mono. A fixed scale, no in-between sizes:

| Token | Size / line | Use                                           |
| ----- | ----------- | --------------------------------------------- |
| `xs`  | 11.5 / 16   | Field labels, table headers (uppercase), axes |
| `sm`  | 13 / 20     | Body, controls, table cells                   |
| `md`  | 14 / 20     | Emphasised body                               |
| `lg`  | 16 / 24     | Section and dialog titles                     |
| `xl`  | 22 / 28     | Page titles                                   |
| `2xl` | 28 / 36     | Headline figures                              |

Figures in tables and charts are tabular, so columns of numbers line up.

## Space, size, shape

- Tailwind's 4px spacing scale.
- `--ds-size-control` 34px for every button, field and select; `--ds-size-row` 40px for table rows.
- Radii: `sm` 3px (controls), `md` 4px (panels, tables, dialog), `ear` 6px (tab ears).
- One elevation, `shadow-overlay`, for dialogs and tooltips only. Panels use hairlines, not shadows.

## Components

- **Button.** Neutral by default (surface, strong border, a faint bottom edge); `variant="primary"`
  (accent fill) and `variant="danger"`. Pressed moves down 1px.
- **Fields** (input, textarea, select). A small muted label above a 34px box. Focus: accent border
  and ring. Invalid (only after the user has interacted, `:user-invalid`): a red border and ring.
- **Checkbox** is native, coloured with `accent-color`, so the mark always contrasts with its
  fill. **Switch** is a track with a knob; on is told by position as well as fill. **Radio** is a
  drawn ring with an accent centre.
- **Tabs** are index dividers: sunken ears, the active ear raised in surface white with a 3px
  accent top edge and joined to its panel.
- **Table.** A label window: sunken uppercase header band, 40px rows on soft rules, tabular
  figures, end-aligned numeric columns (`align: 'end'`). Scrolls sideways when narrow, and is then
  a focusable region. The header stays put while rows scroll. Header controls are quiet until
  used: a small triangle (with a level number when sorting by several columns) marks the sort,
  a muted funnel turns accent while its filter is active, and a 2px accent line shows a resize
  edge or a drop position. Only the label truncates, so the marks stay whole. Group rows are
  sunken and semibold with a chevron, and rows inside them indent 20px per level. Rows still
  loading are soft bars; a failed load is a `bad-soft` row with Retry.
- **Dialog.** One surface panel with the overlay shadow over the scrim; rises 6px on open.
- **Tooltip.** Inverted: ink ground, surface text, `xs`.
- **Charts.** Muted axes on a strong baseline, hairline ticks. Series colours in a fixed order:
  accent, a neutral, then green, amber, red, blue. `--ds-chart-color-N` overrides any of them.
  Legends always name each colour.

## States

Every state is its own mark, not just a tint:

| State    | Mark                                             |
| -------- | ------------------------------------------------ |
| Hover    | Sunken face, or a stronger border on fields      |
| Pressed  | 1px down, edge shadow removed                    |
| Focus    | 2px accent outline (`--ds-focus-ring` overrides) |
| Invalid  | Red border and ring                              |
| Disabled | Dashed border on a sunken face, muted text       |
| Selected | Accent fill, or the raised accent-edged tab ear  |

## Themes

Light by default; dark follows the OS. `data-theme="light|dark"` on any element forces either,
when the app loads `tokens.css`. Components without any app CSS use built-in values that follow
the OS. Motion is short (100 to 150ms) and turns off under `prefers-reduced-motion`.

## Known gaps

- Chart band labels can collide in narrow charts (no label thinning or rotation yet).
- No badge, alert, card or navigation components: the example screen builds those with the
  preset, which is the pattern apps follow until they exist.
