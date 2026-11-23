# Capability Map: Design System Monorepo (Status: APPROVED with decisions below)

| Module id      | Responsibility                                                                                                  | Depends on                                                 |
| -------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| workspace      | Nx monorepo, shared TS/lint/test config, project graph, per-project build/test targets, `nx release` to npm     | none                                                       |
| web-components | Framework-agnostic TS custom elements (basic, functional, minimal styling) + stories + Storybook tests          | workspace                                                  |
| charts         | Separately built D3-based web-component charts + stories + tests                                                | workspace                                                  |
| react          | Build script: reads web-components manifest, generates React 18 wrappers; React Storybook (own port) + tests    | web-components                                             |
| react-charts   | Same generator applied to charts; own Storybook (own port) + tests                                              | charts                                                     |
| ngx            | Angular library: ControlValueAccessor / ngModel / reactive-forms support for web components; tests              | web-components                                             |
| storybook-host | Separate project: parent Storybook composing the child Storybooks via `refs` (URLs only, no package dependency) | none at build time; runs after the five Storybook projects |

Build order: workspace -> web-components, charts -> react, react-charts, ngx -> storybook-host

Decisions:

- storybook-host is its own project, separate from web-components.
- Chart engine: D3.
- Components v1: button, input, checkbox, radio, select, textarea, switch, dialog, tabs, tooltip, table.
- All publishable packages go to npm via `nx release`.
- Runtime dependencies: `web-components` has zero. `charts` has D3 (five modules) as peer dependencies and no runtime dependencies. `react`, `react-charts` and `ngx` may depend on their frameworks and the libraries their Storybooks need.

Notes:

- No cycles. The host references child Storybooks by URL/port only, so it has no code dependency on them.
- Generated React code is build output, never hand-edited.
- Contract: `web-components` and `charts` emit a Custom Elements Manifest that `react`, `react-charts` and `ngx` consume.
- Each module gets `spec/SPEC-<module-id>.md`, in build order.
