import './lib/elements';
import { DsCheckedAccessor, DsValueAccessor } from './lib/accessors';

export { DsCheckedAccessor, DsValueAccessor };
export { validityErrors } from './lib/validity';

/** Forms support for every ds-* form element: add to a standalone component's `imports`. */
export const DS_FORMS = [DsValueAccessor, DsCheckedAccessor] as const;
