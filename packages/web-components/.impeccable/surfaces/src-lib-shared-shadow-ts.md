---
version: 1
slug: "src-lib-shared-shadow-ts"
primary_target: "src/lib/shared/shadow.ts"
related_targets: []
---

# Surface brief: component look (web-components + charts)

Scope: the shared shadow stylesheet of every `ds-*` component and chart, plus the tokens apps share. Visitor mode: operate. Audience: people working in internal business apps for hours; app developers assembling screens.

## Direction contract

THESIS: Everything is filed. Each work area of an app owns a binder colour, and that colour follows it into tabs, selection, focus and chart series. Refuses the category default of grey screens with one blue accent and soft cards.

OWN-WORLD: Pressboard-grey ground, white "label window" surfaces, near-black ink, hairline rules. Four binder colours (blue, green, red, amber) used only to identify, always with a text label. Divider-ear tabs, label-window status marks, 3-4px radii, 40px rows, tabular figures, Archivo with a system fallback.

STORY: A user knows which area they are in from its colour before reading, scans dense tables without fatigue, and sees every control state as a distinct mark.

FIRST VIEWPORT: Storybook purchase-orders reference screen: dark rail with colour spines, filter row of select/input/switch, divider-ear tabs over a dense table, budget alert, spend bar chart in binder colours. Primary action: the filled button top right.

FORM: Index & Binder, position 3 of 7 on the ordered list; seed:2ff7113cd4855510. Signature move: the inherited binder accent. Setting `--ds-accent` on any region recolours tabs, selection, focus and the first chart series inside it.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Raises kept from declined worlds: hairline border system and honest density; every state a distinct drawn mark; one fixed magnitude ramp in charts; colour never without a text label; strict type scale with tabular figures.

## Unresolved

- Archivo is referenced by name only; components never fetch fonts.
