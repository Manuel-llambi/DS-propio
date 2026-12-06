// The Base UI Toggle with our class applied and one prop of our own, `layout`, rendered as
// `data-ds-layout` (the ADR 0011 pattern). Every other prop, the ref, the state and Base UI's data
// attributes are Base UI's. See ../../README.md.
import { createElement, forwardRef } from 'react';
import {
  Toggle as BaseToggle,
  type ToggleChangeEventDetails,
  type ToggleChangeEventReason,
  type ToggleProps as BaseToggleProps,
  type ToggleState,
} from '@base-ui/react/toggle';
import { withClassName } from '../internal/withClassName';
import styles from './Toggle.module.css';

const StyledToggle = withClassName(BaseToggle, styles.root);

export interface ToggleProps<TValue extends string = string> extends BaseToggleProps<TValue> {
  /**
   * Whether the toggle holds an icon alone or an icon with a text label. CSS cannot tell the two
   * apart, so the consumer says which. The values are the Figma `State` axis's `With label` value
   * against every other one.
   * @default 'icon'
   */
  layout?: 'icon' | 'label' | undefined;
}

export type ToggleLayout = NonNullable<ToggleProps['layout']>;

const ToggleWithLayout = forwardRef<HTMLButtonElement, Omit<ToggleProps, 'ref'>>(function Toggle(
  { layout = 'icon', ...rest },
  ref,
) {
  // Always set, the default included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-layout': layout };
  return createElement(StyledToggle, { ...rest, ref, ...attributes });
});

ToggleWithLayout.displayName = 'Toggle';

// `forwardRef` drops Base UI's generic `value` type; this restates the generic call signature.
export const Toggle = ToggleWithLayout as typeof ToggleWithLayout &
  (<TValue extends string = string>(
    props: Omit<ToggleProps<TValue>, 'ref'> & React.RefAttributes<HTMLButtonElement>,
  ) => React.JSX.Element);

// The type namespace Base UI merges onto its export (`Toggle.Props`, `Toggle.State`), restated with
// our prop.
export namespace Toggle {
  export type State = ToggleState;
  export type Props<TValue extends string = string> = ToggleProps<TValue>;
  export type ChangeEventReason = ToggleChangeEventReason;
  export type ChangeEventDetails = ToggleChangeEventDetails;
}

export type {
  ToggleChangeEventDetails,
  ToggleChangeEventReason,
  ToggleState,
} from '@base-ui/react/toggle';
export { ToggleDataAttributes } from '@base-ui/react/toggle';
