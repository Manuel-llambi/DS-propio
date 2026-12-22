// The Base UI Checkbox with our classes applied to every part, and one prop of our own on Root,
// `size`. See ./Checkbox.parts.ts and ../../README.md.
import type { RootProps } from './Checkbox.parts';

export * as Checkbox from './Checkbox.parts';

export type CheckboxRootProps = RootProps;
export type CheckboxSize = NonNullable<RootProps['size']>;

// Base UI's other types; the local CheckboxRootProps above takes precedence over Base UI's.
export type * from '@base-ui/react/checkbox';
export {
  CheckboxRootDataAttributes,
  CheckboxIndicatorDataAttributes,
} from '@base-ui/react/checkbox';
