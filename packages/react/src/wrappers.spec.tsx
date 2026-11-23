import type {
  DsCheckbox,
  DsInput,
  DsSelect,
  DsTabs,
} from '@design-system/web-components';
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '../test/render.js';
import {
  Button,
  Checkbox,
  Input,
  Option,
  Select,
  TabPanel,
  Table,
  Tabs,
} from './index.js';

const shadow = (el: Element, sel: string) => [
  ...(el.shadowRoot?.querySelectorAll<HTMLElement>(sel) ?? []),
];

describe('generated wrappers', () => {
  it('Table: columns and rows arrive as properties and render cells', () => {
    const { container } = render(
      <Table
        caption="People"
        columns={[
          { key: 'name', header: 'Name' },
          { key: 'age', header: 'Age' },
        ]}
        rows={[
          { name: 'Ada', age: 36 },
          { name: 'Alan', age: 41 },
        ]}
      />,
    );
    const table = container.querySelector('ds-table') as Element;
    expect(shadow(table, 'th').map((c) => c.textContent)).toEqual([
      'Name',
      'Age',
    ]);
    expect(shadow(table, 'td').map((c) => c.textContent)).toEqual([
      'Ada',
      '36',
      'Alan',
      '41',
    ]);
  });

  it('Checkbox: checked toggles both ways', () => {
    const { container, rerender } = render(<Checkbox label="Agree" checked />);
    const box = container.querySelector('ds-checkbox') as DsCheckbox;
    expect(box.checked).toBe(true);
    rerender(<Checkbox label="Agree" checked={false} />);
    expect(box.checked).toBe(false);
  });

  it('Select: value selects an Option on first render', async () => {
    const { container } = render(
      <Select label="Size" value="b">
        <Option value="a" label="Small" />
        <Option value="b" label="Medium" />
      </Select>,
    );
    const select = container.querySelector('ds-select') as DsSelect;
    // ds-select rebuilds its options in a microtask after React's commit (before paint).
    await vi.waitFor(() => expect(select.value).toBe('b'));
    const native = select.shadowRoot?.querySelector(
      'select',
    ) as HTMLSelectElement;
    expect([...native.options].map((o) => o.textContent)).toEqual([
      'Small',
      'Medium',
    ]);
    expect(native.value).toBe('b');
  });

  it('Tabs: onDsTabChange receives detail.index', () => {
    const onDsTabChange = vi.fn();
    const { container } = render(
      <Tabs label="Settings" onDsTabChange={onDsTabChange}>
        <TabPanel label="General">General settings</TabPanel>
        <TabPanel label="Privacy">Privacy settings</TabPanel>
      </Tabs>,
    );
    const tabs = container.querySelector('ds-tabs') as DsTabs;
    act(() => shadow(tabs, '[role="tab"]')[1].click());
    expect(onDsTabChange).toHaveBeenCalledTimes(1);
    expect(onDsTabChange.mock.calls[0][0].detail).toEqual({ index: 1 });
    expect(tabs.selected).toBe(1);
  });

  it('Button: children render, React onClick fires', () => {
    const onClick = vi.fn();
    const { container } = render(<Button onClick={onClick}>Save</Button>);
    const button = container.querySelector('ds-button') as HTMLElement;
    expect(button).toHaveTextContent('Save');
    act(() => button.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Input: takes part in its form (FormData and reset)', () => {
    const { container } = render(
      <form>
        <Input label="Email" name="email" value="a@b.c" />
      </form>,
    );
    const form = container.querySelector('form') as HTMLFormElement;
    const input = container.querySelector('ds-input') as DsInput;
    expect(new FormData(form).get('email')).toBe('a@b.c');
    input.value = 'changed';
    expect(new FormData(form).get('email')).toBe('changed');
    act(() => form.reset());
    expect(input.value).toBe('');
    expect(new FormData(form).get('email')).toBe('');
  });
});
