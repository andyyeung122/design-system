# Spec: design tokens and the Index & Binder look — V1 (Status: IMPLEMENTED 2026-11-24)

Modules: new `tokens`; changes to `web-components`, `charts`, `storybook-host`, `storybook-react` (see spec/capability-map.md)

## Objective

Give every component and chart one deliberate look, built with Tailwind CSS v3 and driven by design tokens that apps can use too.

- **Look:** Index & Binder, chosen on the decision page. Pressboard-grey ground, white surfaces, near-black ink, hairline rules, 40px rows, tabular figures. Four binder colours (blue, green, red, amber) identify areas, and are always paired with a text label.
- **Signature move:** an inherited accent (named `--ds-color-accent` in the build, with `data-accent` as the one-attribute shortcut from `tokens.css`). Setting `data-accent="green"` (or `--ds-color-accent`) on any element recolours the tabs, selection, focus ring and first chart series of every component inside it. So an app can give each area its own binder colour with one line of CSS.
- **Themes:** light and dark. Dark follows the OS; `data-theme="light"` or `"dark"` on `<html>` (or any ancestor) forces one.
- **Apps share it:** `@design-system/tokens` publishes `tokens.css` and a Tailwind v3 preset, so app pages use the same colours, type, spacing and radii as the components.

## Decisions

1. **One token source.** `packages/tokens/src/tokens.ts` holds every token once, with a light and a dark value where they differ. A build script generates the rest from it:
   - `tokens.css`: `:root` (light), `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` (dark), and `[data-theme="dark"]` / `[data-theme="light"]`, which also work on any element below `<html>`.
   - `preset.cjs`: the Tailwind v3 preset. Colours are `rgb(var(--ds-color-…) / <alpha-value>)`, with the variables stored as channels (`29 91 166`), as the Tailwind docs recommend. So `bg-accent/10` works.
   - The `:host` fallback block that the components embed (decision 3).
2. **Token set (V1).** Names are `--ds-<group>-<name>`:
   - Colour: `ground`, `surface`, `surface-sunken`, `ink`, `ink-muted`, `line`, `line-soft`, `accent`, `on-accent`, the four binder colours `binder-blue|green|red|amber`, and status `ok`, `warn`, `bad` with `-soft` backgrounds.
   - Type: font families `sans` (`"Archivo", ui-sans-serif, system-ui, …`) and `mono`, plus a fixed size scale `xs 11.5 / sm 13 / md 14 / lg 16 / xl 22 / 2xl 28` (px, as rem).
   - Space: Tailwind's 4px scale, unchanged. Control height `--ds-size-control` 34px, row height `--ds-size-row` 40px.
   - Radius: `sm 3px`, `md 4px`, `ear 6px` (tab ears).
   - Focus: `--ds-focus-ring` keeps its name and becomes `2px solid rgb(var(--ds-color-accent))`.

   `--ds-space` and `--ds-focus-ring` (today's two tokens) keep working.

3. **Components work with no CSS from the app.** Each shadow sheet starts with a generated `:host` block that sets private variables to the public token or a built-in default:
   `:host { --_ink: var(--ds-color-ink, 22 25 29) }`, and a dark copy inside `@media (prefers-color-scheme: dark)`.
   - Without `tokens.css`: light or dark from the OS.
   - With `tokens.css`: the app's values (and `data-theme`) win, because the public variables inherit through the shadow boundary.
   - An app overrides any token by setting `--ds-…` on any ancestor, which is how `--ds-color-accent` (or `data-accent`) scoping works.
4. **Tailwind runs at build time only.** Each of web-components and charts gets a `tailwind.config.cjs` (the tokens preset, `content` = its own `src/lib/**/*.ts`, `preflight: false`) and an `src/styles.css` with `@tailwind components; @tailwind utilities;` plus `@layer components` rules for states and `::slotted`. A new `styles` target runs the Tailwind CLI and writes `src/generated/styles.ts` (`export const css = "…"`), gitignored like the React wrappers.
   - `shared/shadow.ts` builds `baseStyles` from that string. Templates use Tailwind classes, e.g. `<button part="button" class="h-control px-3 rounded-sm …">`.
   - `build`, `test`, `typecheck`, `lint`, `cem` and both Storybooks depend on `styles`.
   - web-components keeps zero runtime dependencies: `tailwindcss` and `@design-system/tokens` are devDependencies, and the published JS contains only the CSS string.
   - The inline style blocks in radio-group, table and tooltip move into the shared sheet.
5. **What each component looks like.** Every state below is its own drawn mark (rest, hover, pressed, focus-visible, disabled, invalid, checked/selected):
   - **button:** neutral (surface, hairline border) by default; `variant="primary"` (accent fill) and `variant="danger"`. `variant` is a new reflected attribute.
   - **input, textarea, select:** 34px boxes, hairline border, accent border and focus ring on focus, `bad` border plus `aria-invalid` when invalid after interaction.
   - **checkbox, switch, radio:** accent-filled when on; the switch track shows its state by position and fill, never colour alone.
   - **tabs:** divider ears. Inactive ears are sunken grey; the active ear is surface-white, raised, with a 3px accent top edge, and joins the panel below.
   - **table:** uppercase `xs` headers on a sunken band, 40px rows, `line-soft` row rules, tabular figures, numeric columns end-aligned with a new optional `align: 'end'` field on the `DsTableColumn` object. (Columns are objects set through the `columns` property, not elements; corrected 2026-11-24 during T4.)
   - **dialog:** surface panel, 4px radius, one shadow, ink-tinted backdrop.
   - **tooltip:** inverted (ink ground, surface text), 12px.
   - **charts:** axes and gridlines in `line`/`ink-muted`; series take binder colours in a fixed order, starting from `--ds-color-accent` (or `data-accent`); the pie/donut uses the same order; values use tabular figures.
6. **New attributes are additive.** `variant` on button and the optional `align` field of `DsTableColumn` are the only API changes. `variant` goes into the manifest, so the React wrappers and props tables pick it up through the existing generator; `align` reaches React through the exported `DsTableColumn` type.
7. **Storybook shows both themes.** Each Storybook gets a toolbar toggle (Light / Dark / OS) that sets `data-theme` on the preview `<html>`, loads `tokens.css` and Archivo. The host gains one story, `Examples/Purchase orders`, that composes the components into the chosen screen.
8. **Contrast is enforced.** The token build checks each text/background pair it is meant for (ink on surface, on-accent on accent, each status on its soft background, ink-muted on surface) for 4.5:1 in both themes, and fails the build if one misses. The amber binder colour is fill-only (it fails as text on white); it gets `on-binder-amber` = ink.
9. **New dev dependencies (covered by this approval):** `tailwindcss@3.4.19` (root devDependency). Nothing else.

## Tech Stack

- Tailwind CSS 3.4.19 (CLI, PostCSS bundled), presets, `<alpha-value>` colours
- Node 26 scripts in TS (the token build), as for the React generator
- Existing: Storybook 10.6.8, Vitest browser mode with axe

## Commands

```
Tokens:     npx nx build tokens            # tokens.css, preset.cjs, generated host block
Styles:     npx nx run web-components:styles  (and charts:styles)
All:        npm run build && npm test && npm run lint
Storybook:  npm run storybook              # host 4400 + React 4403
```

## Project Structure

```
packages/tokens/
  src/tokens.ts            # the one source
  scripts/build.ts         # writes dist/tokens.css, dist/preset.cjs, dist/host.css; checks contrast
  src/tokens.spec.ts       # generated output and contrast tests
packages/web-components/
  tailwind.config.cjs, src/styles.css
  src/generated/styles.ts  # gitignored
packages/charts/            # same three files
```

## Testing Strategy

- **tokens (node):** every token appears in `tokens.css` under both themes; the preset resolves `bg-accent/10` to `rgb(var(--ds-color-accent) / 0.1)`; the contrast check fails on a deliberately bad pair (probe, then reverted).
- **Components (Chromium):** a theme test per package mounts each element and reads computed styles:
  - with no `tokens.css`, `color-scheme: dark` emulation flips the button's background;
  - `data-theme="dark"` on an ancestor overrides a light OS;
  - `--ds-color-accent` (or `data-accent`) set on a wrapper reaches the active tab's top edge and the focus ring.
- **Accessibility:** every existing story already fails on any axe violation. The Storybook Vitest run executes all stories twice, light and dark, so contrast is checked in both themes.
- **No behaviour changes:** all existing interaction tests stay green unchanged.
- **Visual check:** screenshots of the purchase-orders story in both themes at 1440×900, reviewed against the chosen sketch (`.impeccable/mocks/decision/assigned.html`), then the design skill's detector and finish review.

## Boundaries

- **Always:** tokens are defined once in `tokens.ts`; components read only `--_…` private variables or Tailwind classes built from the preset; colour never carries meaning alone.
- **Ask first:** any new runtime dependency; renaming or removing an existing attribute, part or event; fetching fonts from components.
- **Never:** Tailwind or tokens as a runtime dependency of web-components; global CSS injected into the app's document by a component; hand-copied token values in component files.

## Success Criteria

1. `npx nx build tokens` writes `tokens.css`, `preset.cjs` and the host block; an app's `tailwind.config` with `presets: [require('@design-system/tokens/preset')]` produces `bg-surface`, `text-ink`, `bg-accent/10`, `rounded-ear`, `h-control`.
2. Every `ds-*` component and chart is styled from the shared sheet; no component file contains a colour literal or an inline `<style>`.
3. With no app CSS, components follow the OS theme; with `tokens.css`, `data-theme` on an ancestor forces either theme.
4. `--ds-color-accent` (or `data-accent`) on a region recolours tabs, checked controls, focus rings and the first chart series inside it, and nothing outside it.
5. Every story passes axe in light and dark.
6. The token build fails when a required pair is under 4.5:1.
7. All existing tests pass unchanged; `npm run build && npm test && npm run lint` is green; web-components `dist` imports nothing outside itself.
8. `button[variant]` appears in `custom-elements.json`, the React wrappers and both props tables; `DsTableColumn.align` type-checks in the React wrapper.
9. Storybook has the Light / Dark / OS toggle in both Storybooks and the `Examples/Purchase orders` story.
10. `DESIGN.md` describes the shipped system, and the finish review's material fixes are done.

## Out of Scope (Deferred)

- Tailwind v4 (asked for v3).
- New components the sketch implies but the library lacks: badge/status label, alert, nav rail, card. The purchase-orders story builds those parts with plain HTML and the preset, which also proves the preset works for apps.
- Density modes (compact/comfortable), RTL review, a high-contrast theme.
- Self-hosting Archivo; apps load it if they want it, otherwise the system font applies.

## Resolved Questions

1. `ds-button` gets `variant` (primary, danger): yes (approved with the spec).
2. `@design-system/tokens` is published like the other packages: yes (approved with the spec).
