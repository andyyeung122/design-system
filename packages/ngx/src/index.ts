import './lib/elements';
import { DsCheckedAccessor } from './lib/accessors';

export { DsCheckedAccessor };
export { validityErrors } from './lib/validity';

/** Forms support for every ds-* form element: add to a standalone component's `imports`. */
export const DS_FORMS = [DsCheckedAccessor] as const;
