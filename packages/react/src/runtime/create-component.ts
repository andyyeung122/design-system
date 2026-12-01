import {
  createElement,
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type PropsWithoutRef,
  type ReactNode,
  type Ref,
  type RefAttributes,
} from 'react';

/** The DOM event type for an event name, when the element package declares it; else `Event`. */
export type EventFor<N extends string> = N extends keyof HTMLElementEventMap
  ? HTMLElementEventMap[N]
  : Event;

/** `{ onInput: 'input', … }`: React prop name → DOM event name. */
export type EventMap = Record<string, string>;

export type WrapperProps<
  El extends HTMLElement,
  P extends keyof El,
  E extends EventMap,
> = Omit<HTMLAttributes<El>, P | keyof E | 'children'> &
  Partial<Pick<El, P>> & {
    [K in keyof E]?: (event: EventFor<E[K]>) => void;
  } & { children?: ReactNode };

export type Wrapper<
  El extends HTMLElement,
  P extends keyof El,
  E extends EventMap,
> = ForwardRefExoticComponent<
  PropsWithoutRef<WrapperProps<El, P, E>> & RefAttributes<El>
>;

export interface ComponentOptions<P extends string, E extends EventMap> {
  tagName: string;
  displayName: string;
  /** Props set as element properties (from the manifest's writable fields). */
  properties: readonly P[];
  events: E;
}

/**
 * A React component for a custom element. React 18 would set every prop as a string
 * attribute and ignore custom events, so known fields are set as properties and known
 * events are listened to directly. Everything else passes through to the element.
 */
export function createComponent<
  El extends HTMLElement,
  P extends keyof El & string,
  E extends EventMap,
>({
  tagName,
  displayName,
  properties,
  events,
}: ComponentOptions<P, E>): Wrapper<El, P, E> {
  const isProperty = new Set<string>(properties);
  const eventEntries = Object.entries(events);

  const Component = forwardRef<El, WrapperProps<El, P, E>>(
    function Component(props, forwardedRef) {
      const element = useRef<El | null>(null);
      const handlers = useRef<Record<string, unknown>>({});
      // Each property's value before React first set it, restored when its prop is removed.
      const initial = useRef<Record<string, unknown>>({});

      const values: Record<string, unknown> = {};
      const current: Record<string, unknown> = {};
      const passThrough: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(props)) {
        if (isProperty.has(key)) values[key] = value;
        else if (key in events) current[key] = value;
        // React 18 only maps className → class for built-in elements.
        else if (key === 'className') passThrough['class'] = value;
        else passThrough[key] = value;
      }

      // Runs after every render. Only changed values are written, so re-renders don't
      // re-run element setters (validation, rendering) for values the element already has.
      useLayoutEffect(() => {
        handlers.current = current;
        const el = element.current as unknown as Record<string, unknown>;
        for (const key of properties) {
          if (values[key] !== undefined && !(key in initial.current)) {
            initial.current[key] = el[key];
          }
          const value =
            values[key] !== undefined ? values[key] : initial.current[key];
          if (value !== undefined && el[key] !== value) el[key] = value;
        }
      });

      // One listener per event for the element's lifetime, calling the latest handler,
      // so swapping handlers can never double-fire or leak.
      useLayoutEffect(() => {
        const el = element.current as El;
        const listeners = eventEntries.map(([prop, name]) => {
          const listener = (event: Event) =>
            (handlers.current[prop] as ((e: Event) => void) | undefined)?.(
              event,
            );
          el.addEventListener(name, listener);
          return () => el.removeEventListener(name, listener);
        });
        return () => listeners.forEach((remove) => remove());
      }, []);

      const ref = useCallback(
        (node: El | null) => {
          element.current = node;
          setRef(forwardedRef, node);
        },
        [forwardedRef],
      );

      return createElement(tagName, { ...passThrough, ref });
    },
  );
  Component.displayName = displayName;
  return Component;
}

function setRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}
