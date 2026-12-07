// The Base UI RadioGroup with our class applied and one prop of our own, `orientation`, rendered as
// `data-ds-orientation` (the ADR 0011 pattern). Every other prop, the ref, the state and Base UI's
// data attributes are Base UI's. See ../../README.md.
import { createElement, forwardRef } from 'react';
import {
  RadioGroup as BaseRadioGroup,
  type RadioGroupChangeEventDetails,
  type RadioGroupChangeEventReason,
  type RadioGroupProps as BaseRadioGroupProps,
  type RadioGroupState,
} from '@base-ui/react/radio-group';
import { withClassName } from '../internal/withClassName';
import styles from './RadioGroup.module.css';

const StyledRadioGroup = withClassName(BaseRadioGroup, styles.root);

export interface RadioGroupProps<TValue = any> extends BaseRadioGroupProps<TValue> {
  /**
   * Whether the radios stack or sit in a row. The values are the Figma `Orientation` axis,
   * lower-cased.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal' | undefined;
}

export type RadioGroupOrientation = NonNullable<RadioGroupProps['orientation']>;

const RadioGroupWithOrientation = forwardRef<HTMLDivElement, Omit<RadioGroupProps, 'ref'>>(
  function RadioGroup({ orientation = 'vertical', ...rest }, ref) {
    // Always set, the default included, so the stylesheet never has to guess which value is
    // implied. Placed after `rest`, so the attribute always agrees with the prop.
    const attributes = { 'data-ds-orientation': orientation };
    return createElement(StyledRadioGroup, { ...rest, ref, ...attributes });
  },
);

RadioGroupWithOrientation.displayName = 'RadioGroup';

// `forwardRef` drops Base UI's generic `value` type; this restates the generic call signature.
export const RadioGroup = RadioGroupWithOrientation as typeof RadioGroupWithOrientation &
  (<TValue>(
    props: Omit<RadioGroupProps<TValue>, 'ref'> & React.RefAttributes<HTMLDivElement>,
  ) => React.JSX.Element);

// The type namespace Base UI merges onto its export, restated with our prop.
export namespace RadioGroup {
  export type State = RadioGroupState;
  export type Props<TValue = any> = RadioGroupProps<TValue>;
  export type ChangeEventReason = RadioGroupChangeEventReason;
  export type ChangeEventDetails = RadioGroupChangeEventDetails;
}

export type {
  RadioGroupChangeEventDetails,
  RadioGroupChangeEventReason,
  RadioGroupState,
} from '@base-ui/react/radio-group';
export { RadioGroupDataAttributes } from '@base-ui/react/radio-group';
