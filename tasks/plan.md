# Implementation Plan: table-data (DsRecord, DsRecordManager)

Source spec: spec/SPEC-table-data.md (approved 2026-12-01)
Previous plan (design tokens, complete): see git history, commit aa150c9.

## Overview

One new module, `packages/web-components/src/lib/records/records.ts`, with no DOM and no dependencies. Build it in thin slices, each proven by `records.spec.ts` in Node: records and local sort/filter first, then grouping and collapse, then server mode, then the speed test, exports and the full check.

## Architecture Decisions

- **The view is one array, rebuilt on change.** Local mode keeps `#records` (insertion order) and a `#view: ViewRow[]` rebuilt by filter → sort → group → flatten. `rowAt(i)` and `rowCount` read `#view`. A full rebuild is O(n log n); at 10,000 rows that fits the 200 ms bound, so no incremental updates.
- **Values read once per rebuild.** Sorting reads `record.get(key)` into a key array before comparing, so a derived `fields[key].value` runs n times, not n log n.
- **Grouping sorts groups, then records within each group.** Group order follows that field's sort entry if present, else ascending, using the same compare. Group ids are the JSON of the field/value path (`[["dept","IT"],["status","Open"]]`), stable across re-sorts and data changes. The collapsed set holds ids (or, when `groupsExpanded: false`, the expanded set does).
- **Server mode is a block cache.** `Map<blockIndex, ViewRow[]>` plus `#pending: Map<blockIndex, AbortController>`. Any query-state change aborts pending blocks and clears both maps, but keeps `rowCount` until the first answer. `respond` and `fail` act only while their own controller is still the pending one for their block, so stale and repeated answers do nothing.
- **No new package wiring.** The package's `./*` export already maps `@design-system/web-components/records` to `src/lib/records/records.ts` and `dist/lib/records/records.js`. The React generator only reads `customElement: true` declarations, so the plain classes in the manifest generate no wrappers.

## Dependency Graph

```
T1 records + local sort/filter + data changes
  └─ T2 grouping + collapse
       └─ T3 server mode
            └─ T4 speed, exports, full check
```

## Risks

| Risk                                                        | Mitigation                                                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Intl.Collator` compare too slow for 10,000 text values     | One shared collator instance; values read once per rebuild; measured in T4                                         |
| A late server answer applied to a newer query               | Pending-controller check in `respond`/`fail`, plus `signal` aborted; test answers an old query after a sort change |
| Manifest gains plain classes and breaks a manifest consumer | `manifest.spec.ts` only checks tags; react `collect` skips non-elements (already covered by `generate.spec`)       |
