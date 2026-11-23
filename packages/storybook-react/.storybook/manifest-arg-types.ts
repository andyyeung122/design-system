import charts from '@design-system/charts/custom-elements.json';
import wc from '@design-system/web-components/custom-elements.json';
import type { Preview } from '@storybook/react-vite';
import type { StrictArgTypes } from 'storybook/internal/types';

// The docs props table, built from the same manifests the wrappers are generated from:
// react-docgen can't read the wrappers, which come from dist like in an app.
interface Member {
  kind: string;
  name: string;
  static?: boolean;
  readonly?: boolean;
  privacy?: string;
  description?: string;
  type?: { text?: string };
}
interface Declaration {
  tagName?: string;
  customElement?: boolean;
  members?: Member[];
  events?: { name?: string; description?: string; type?: { text?: string } }[];
}
interface Manifest {
  modules: { declarations?: Declaration[] }[];
}

const pascal = (s: string) =>
  s
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');

// Same filter as isProp in packages/react/scripts/generate.ts: what a React prop can set.
const isProp = (m: Member) =>
  m.kind === 'field' &&
  !m.static &&
  !m.readonly &&
  !m.name.startsWith('#') &&
  m.privacy !== 'private' &&
  m.privacy !== 'protected';

const CONTROLS: Record<string, string> = {
  string: 'text',
  boolean: 'boolean',
  number: 'number',
};

function argTypesOf(d: Declaration): StrictArgTypes {
  const props = (d.members ?? []).filter(isProp).map((m) => [
    m.name,
    {
      name: m.name,
      description: m.description,
      control: CONTROLS[m.type?.text ?? ''] ?? false,
      table: {
        category: 'props',
        type: { summary: m.type?.text ?? 'unknown' },
      },
    },
  ]);
  const events = (d.events ?? []).flatMap((e) =>
    e.name
      ? [
          [
            `on${pascal(e.name)}`,
            {
              name: `on${pascal(e.name)}`,
              description: e.description ?? `Fires on \`${e.name}\`.`,
              control: false,
              table: {
                category: 'events',
                type: {
                  summary: `(event: ${e.type?.text ?? 'Event'}) => void`,
                },
              },
            },
          ],
        ]
      : [],
  );
  return Object.fromEntries([...props, ...events]);
}

/** Wrapper displayName (e.g. `BarChart`) → its argTypes. */
const byComponent = new Map(
  [...(wc as Manifest).modules, ...(charts as Manifest).modules]
    .flatMap((mod) => mod.declarations ?? [])
    .filter((d) => d.customElement && d.tagName)
    .map((d) => [
      pascal((d.tagName as string).replace(/^ds-/, '')),
      argTypesOf(d),
    ]),
);

export const manifestArgTypes: NonNullable<
  Preview['argTypesEnhancers']
>[number] = (context) => {
  const name = (context.component as { displayName?: string } | undefined)
    ?.displayName;
  const fromManifest = name ? byComponent.get(name) : undefined;
  return fromManifest
    ? { ...context.argTypes, ...fromManifest }
    : context.argTypes;
};
