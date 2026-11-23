// `@design-system/react/runtime`: the wrapper helper alone. Unlike the package root, it
// registers no custom elements, so other wrapper packages (react-charts) can build on it.
export {
  createComponent,
  type ComponentOptions,
  type EventFor,
  type EventMap,
  type Wrapper,
  type WrapperProps,
} from './create-component.js';
