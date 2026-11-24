# @design-system/tokens

Design tokens for the `@design-system` components, for apps to share: one CSS file and a
Tailwind CSS v3 preset.

```js
import '@design-system/tokens/tokens.css';
```

```js
// tailwind.config.js
module.exports = {
  presets: [require('@design-system/tokens/preset')],
  content: ['./src/**/*.{html,ts,tsx}'],
};
```

| Export        | What it is                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `tokens.css`  | Every `--ds-*` variable: light by default, dark from the OS, `data-theme="light\|dark"` to force, `data-accent` per area |
| `preset`      | Tailwind v3 preset over the `--ds-*` variables (`bg-surface`, `text-ink-muted`, `bg-accent/10`, `h-control`, …)          |
| `host.css`    | The components' `:host` defaults (build-time use by the component packages)                                              |
| `host-preset` | The preset over the components' private variables (build-time use by the component packages)                             |

- **Themes.** Without `data-theme`, the OS setting decides. `data-theme` works on `<html>` or on
  any element, for one dark panel in a light page.
- **Areas.** `data-accent="blue|green|red|amber"` re-points `--ds-color-accent` (and its
  on-colour) inside that element. Components draw tabs, checked controls, focus rings and the
  first chart series from the accent.
- **Colour format.** Colours are RGB channels, so `rgb(var(--ds-color-surface) / 0.5)` and
  Tailwind's opacity modifiers work.
- **Contrast.** The build fails when a text pair is under 4.5:1 or a control or graphic pair
  under 3:1, in either theme (the pairs are listed in `src/tokens.ts`).

Tailwind is an optional peer dependency: only apps using the preset need it.
