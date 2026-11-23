import type { ValidationErrors } from '@angular/forms';

const FLAGS = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooLong',
  'tooShort',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
  'customError',
] as const;

/**
 * The element's own validity as Angular errors. `valueMissing` becomes `required`, the key
 * Angular's RequiredValidator uses; other failing flags keep their names.
 */
export function validityErrors(
  validity: ValidityState,
): ValidationErrors | null {
  if (validity.valid) return null;
  const errors: ValidationErrors = {};
  for (const flag of FLAGS) {
    if (validity[flag])
      errors[flag === 'valueMissing' ? 'required' : flag] = true;
  }
  return errors;
}
