import '@design-system/web-components/dialog';
import '@design-system/web-components/input';
import type { DsDialog, DsInput } from '@design-system/web-components';
import { act, createRef, useState } from 'react';
import { userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from '../../test/render.js';
import { createComponent } from './create-component.js';

// Hand-written calls, the same shape the generator will emit.
const Input = createComponent<
  DsInput,
  'value' | 'label' | 'name',
  { onInput: 'input'; onChange: 'change' }
>({
  tagName: 'ds-input',
  displayName: 'Input',
  properties: ['value', 'label', 'name'],
  events: { onInput: 'input', onChange: 'change' },
});
const Dialog = createComponent<
  DsDialog,
  'open' | 'label',
  { onDsOpen: 'ds-open'; onDsClose: 'ds-close' }
>({
  tagName: 'ds-dialog',
  displayName: 'Dialog',
  properties: ['open', 'label'],
  events: { onDsOpen: 'ds-open', onDsClose: 'ds-close' },
});

const inner = (el: DsInput) =>
  el.shadowRoot?.querySelector('input') as HTMLInputElement;

describe('createComponent', () => {
  it('sets known props as properties, not attributes', () => {
    const { container: view } = render(<Input label="Email" value="a@b.c" />);
    const el = view.querySelector('ds-input') as DsInput;
    expect(el.value).toBe('a@b.c');
    expect(inner(el).value).toBe('a@b.c');
    expect(el.label).toBe('Email');
  });

  it('controlled value follows typing and outside state, without moving the cursor', async () => {
    let setOutside: (v: string) => void = () => undefined;
    let bump: () => void = () => undefined;
    function Form() {
      const [value, setValue] = useState('');
      const [, setTick] = useState(0);
      setOutside = setValue;
      bump = () => setTick((t) => t + 1);
      return (
        <>
          <Input
            label="Name"
            value={value}
            onInput={(e) => setValue((e.currentTarget as DsInput).value)}
          />
          <output>{value}</output>
        </>
      );
    }
    const { container: view } = render(<Form />);
    const el = view.querySelector('ds-input') as DsInput;
    el.focus();
    await act(() => userEvent.keyboard('abc'));
    expect(view.querySelector('output')).toHaveTextContent('abc');
    expect(el.value).toBe('abc');

    // Count writes to `value` from here on, delegating to the real setter.
    const proto = Object.getPrototypeOf(el);
    const desc = (function find(o: object): PropertyDescriptor {
      return (
        Object.getOwnPropertyDescriptor(o, 'value') ??
        find(Object.getPrototypeOf(o))
      );
    })(proto);
    let writes = 0;
    Object.defineProperty(el, 'value', {
      configurable: true,
      get: () => desc.get?.call(el),
      set: (v) => {
        writes++;
        desc.set?.call(el, v);
      },
    });

    inner(el).setSelectionRange(1, 1);
    act(() => bump()); // re-render with the same value
    expect(writes).toBe(0);
    expect(inner(el).selectionStart).toBe(1);

    act(() => setOutside('reset'));
    expect(writes).toBe(1);
    expect(el.value).toBe('reset');
  });

  it('restores the element default when a prop is removed', () => {
    const { container: view, rerender } = render(
      <Input label="L" name="email" />,
    );
    const el = view.querySelector('ds-input') as DsInput;
    expect(el.name).toBe('email');
    rerender(<Input label="L" />);
    expect(el.name).toBe('');
    rerender(<Input label="L" name="again" />);
    expect(el.name).toBe('again');
  });

  it('calls the latest handler once per native event, with the native event', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { container: view, rerender } = render(
      <Input label="X" onChange={first} />,
    );
    const el = view.querySelector('ds-input') as DsInput;
    const event = new Event('change');
    el.dispatchEvent(event);
    expect(first).toHaveBeenCalledExactlyOnceWith(event);

    rerender(<Input label="X" onChange={second} />);
    el.dispatchEvent(new Event('change'));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('removes listeners on unmount', () => {
    const onDsClose = vi.fn();
    const { container: view, rerender } = render(
      <Dialog label="D" onDsClose={onDsClose} />,
    );
    const el = view.querySelector('ds-dialog') as DsDialog;
    rerender(null);
    el.dispatchEvent(new Event('ds-close'));
    expect(onDsClose).not.toHaveBeenCalled();
  });

  it('custom events fire through open/close', async () => {
    const onDsOpen = vi.fn();
    const onDsClose = vi.fn();
    const { container: view, rerender } = render(
      <Dialog label="Confirm" onDsOpen={onDsOpen} onDsClose={onDsClose}>
        Body
      </Dialog>,
    );
    const el = view.querySelector('ds-dialog') as DsDialog;
    rerender(
      <Dialog label="Confirm" open onDsOpen={onDsOpen} onDsClose={onDsClose}>
        Body
      </Dialog>,
    );
    expect(el.open).toBe(true);
    expect(onDsOpen).toHaveBeenCalledTimes(1);
    act(() => el.close());
    // The native <dialog> fires `close` in a later task, so ds-close follows it.
    await vi.waitFor(() => expect(onDsClose).toHaveBeenCalledTimes(1));
  });

  it('forwards ref to the element and passes other props through', () => {
    const ref = createRef<DsInput>();
    const { container: view } = render(
      <Input
        ref={ref}
        label="L"
        id="email"
        className="wide"
        aria-describedby="hint"
        data-test="x"
      />,
    );
    const el = view.querySelector('ds-input') as DsInput;
    expect(ref.current).toBe(el);
    expect(el.id).toBe('email');
    expect(el.getAttribute('class')).toBe('wide');
    expect(el.getAttribute('aria-describedby')).toBe('hint');
    expect(el.dataset['test']).toBe('x');
  });
});
