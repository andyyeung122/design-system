export * from './generated/index.js';
export {
  createComponent,
  type EventFor,
  type Wrapper,
  type WrapperProps,
} from './runtime/create-component.js';
// Host apps set iconConfig.path once at startup; re-exported so they needn't depend on the web components.
export { iconConfig } from '@design-system/web-components/icon';
