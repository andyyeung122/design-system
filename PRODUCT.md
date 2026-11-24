# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Teams building internal business apps: dashboards, admin tools and data-heavy screens. The people using those apps work in them for hours at a time, so the components are read and operated far more than they are admired. Application developers are the second audience: they assemble screens from these components in plain HTML, React 18 (`@design-system/react`, `@design-system/react-charts`) or Angular 22 (`@design-system/ngx`).

## Product Purpose

A framework-agnostic design system: web components (`@design-system/web-components`) and D3 chart components (`@design-system/charts`) that behave like native form controls and work in any framework. Success means an internal app built from it looks deliberate and consistent without the app team writing component CSS, and stays usable through long, dense working sessions.

## Positioning

One set of real custom elements, with form participation, keyboard support and accessibility built in, shared by every framework through thin adapters rather than reimplemented per framework.

## Operating Context

- Components render in Shadow DOM; styling reaches them through CSS custom properties and `::part()`.
- Storybook (`npm run storybook`) is the reference: the host on 4400 shows Components and Charts, and the React Storybook on 4403 is composed in as a React section.
- Typical screens: forms, filters, settings, data tables, tabs, dialogs, tooltips and bar/line/pie charts.

## Capabilities and Constraints

- Components: button, input, textarea, select/option, checkbox, switch, radio group/radio, tabs/tab panel, dialog, tooltip, table; charts: bar, line, pie/donut.
- `@design-system/web-components` has zero runtime dependencies; build-time tools are allowed. Charts keep D3 as peer dependencies.
- Styling is to be built with Tailwind CSS v3, with design tokens exposed as CSS variables (requested 2026-11-24).
- Themes: light and dark. Dark follows the OS setting, and an app can force either with `data-theme="light"` or `data-theme="dark"`.
- Apps get the same tokens: a `tokens.css` and a Tailwind v3 preset, so app pages and components share one palette, type scale and spacing.
- No existing brand: no prescribed colors, fonts, logo or product name.

## Brand Commitments

None. The identity is created from scratch (confirmed 2026-11-24).

## Evidence on Hand

- Every component and chart has Storybook stories with interaction and accessibility (axe) tests: 70 web-component and chart stories and 24 React stories.
- There are no screenshots, customers or usage data. Nothing of that kind should be invented.

## Product Principles

1. Operate first: legibility, scan speed and density beat ornament on screens people use all day.
2. Native behaviour is the floor: keyboard, focus, forms and screen readers work the way platform controls do.
3. One source of truth: tokens drive the components and the apps alike, so a theme change lands everywhere.
4. Framework-neutral: nothing in the look depends on React or Angular.

## Accessibility & Inclusion

WCAG 2.2 AA: every story already fails its test on any axe violation, and the redesign keeps that bar, including colour contrast in both themes and visible focus.
