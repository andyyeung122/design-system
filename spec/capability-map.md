# Capability Map: Design System Monorepo (Status: APPROVED; storybook change approved 2026-11-23)

| Module id         | Responsibility                                                                                                                                                                                                                                                                                                  | Depends on                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| workspace         | Nx monorepo, shared TS/lint/test config, project graph, per-project build/test targets, `nx release` to npm                                                                                                                                                                                                     | none                                                           |
| web-components    | Framework-agnostic TS custom elements (basic, functional, minimal styling) + stories (run by the host)                                                                                                                                                                                                          | workspace                                                      |
| charts            | Separately built D3-based web-component charts + stories (run by the host) + unit tests                                                                                                                                                                                                                         | workspace                                                      |
| react             | Build script: reads web-components manifest, generates React 18 wrappers; tests                                                                                                                                                                                                                                 | web-components                                                 |
| react-charts      | Same generator applied to charts; tests                                                                                                                                                                                                                                                                         | charts, react (generator + runtime)                            |
| ngx               | Angular library: ControlValueAccessor / ngModel / reactive-forms support for web components; tests                                                                                                                                                                                                              | web-components                                                 |
| storybook-host    | The only web-components Storybook (port 4400): loads the `web-components` and `charts` stories by path, shows them as separate sidebar groups, runs all their story tests, and composes `storybook-react` via `refs`                                                                                            | web-components, charts (story files + manifests, not packages) |
| storybook-react   | One React Storybook (port 4403) with the stories for `react` and `react-charts` wrappers, plus their story tests; composed into the host                                                                                                                                                                        | react, react-charts                                            |
| tokens            | Design tokens from one source: `tokens.css` (light, dark, `data-theme`, `data-accent`), Tailwind v3 presets for apps and component builds, contrast check (approved 2026-11-24)                                                                                                                                 | workspace                                                      |
| table-data        | `Record` (a row with a stable id) and `RecordManager` (holds records; sorts, filters, groups; emits changes). Two modes: local, or server (emits the query, the app supplies the rows). Lives in `web-components`, exported as `@design-system/web-components/records`, zero dependencies (approved 2026-11-24) | workspace                                                      |
| data-table        | `ds-table` V2 on top of `table-data`: `valueFormatter`, DOM `cellRenderer`, sort and filter UI, column sizing and resizing, column moving, group rows, virtual scrolling for 10,000+ rows, keyboard and screen-reader support. `rows` keeps working (approved 2026-11-24)                                       | table-data, tokens                                             |
| react-table-cells | The React `Table` wrapper also takes JSX cell renderers, drawn into the virtual rows with portals (approved 2026-11-24)                                                                                                                                                                                         | react, data-table                                              |

Build order: workspace -> tokens -> web-components, charts -> storybook-host -> react, react-charts, ngx -> storybook-react (adds its `refs` entry to the host)

Table V2 (approved 2026-11-24): table-data -> data-table -> react-table-cells, each with its own spec, plan and approval

Decisions:

- storybook-host is its own project, separate from web-components.
- Chart engine: D3.
- Components v1: button, input, checkbox, radio, select, textarea, switch, dialog, tabs, tooltip, table.
- All publishable packages go to npm via `nx release`.
- Runtime dependencies: `web-components` has zero. `charts` has D3 (five modules) as peer dependencies and no runtime dependencies. `react`, `react-charts` and `ngx` may depend on their frameworks and the libraries their Storybooks need.
- `react-charts` reuses the generator and runtime helper from `react` (approved 2026-11-23), so it depends on both `charts` and `react`.
- One Storybook runs one framework: web-components and charts have no Storybook of their own and share the host, while React gets `storybook-react` (holding both react and react-charts stories), which the host composes by URL. Ports: host 4400, storybook-react 4403.

Notes:

- No cycles. The host reads story files and manifests from `web-components` and `charts` by path, which is declared as `implicitDependencies` so `nx affected` sees it. It reaches `storybook-react` by URL only, with no code dependency.
- `storybook-host` and `storybook-react` are private and never published.
- Generated React code is build output, never hand-edited.
- Contract: `web-components` and `charts` emit a Custom Elements Manifest that `react`, `react-charts` and `ngx` consume.
- Each module gets `spec/SPEC-<module-id>.md`, in build order.
