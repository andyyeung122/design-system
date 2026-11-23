import { describe, expect, it } from 'vitest';
import { validityErrors } from './validity';

const state = (flags: Partial<Record<keyof ValidityState, boolean>>) =>
  ({ valid: Object.values(flags).every((f) => !f), ...flags }) as ValidityState;

describe('validityErrors', () => {
  it('is null when valid', () => {
    expect(validityErrors(state({}))).toBeNull();
  });
  it('maps valueMissing to required', () => {
    expect(validityErrors(state({ valueMissing: true }))).toEqual({
      required: true,
    });
  });
  it('keeps other flag names', () => {
    expect(
      validityErrors(state({ typeMismatch: true, tooShort: true })),
    ).toEqual({
      typeMismatch: true,
      tooShort: true,
    });
  });
});
