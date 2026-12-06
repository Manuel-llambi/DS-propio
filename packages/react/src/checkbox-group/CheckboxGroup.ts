// The Base UI CheckboxGroup with our class applied and one prop of our own, `orientation`, rendered
// as `data-ds-orientation` (the ADR 0011 pattern). Every other prop, the ref, the state and Base UI's
// data attributes are Base UI's. See ../../README.md.
import { createElement, forwardRef } from 'react';
import {
  CheckboxGroup as BaseCheckboxGroup,
  type CheckboxGroupChangeEventDetails,
  type CheckboxGroupChangeEventReason,
  type CheckboxGroupProps as BaseCheckboxGroupProps,
  type CheckboxGroupState,
} from '@base-ui/react/checkbox-group';
import { withClassName } from '../internal/withClassName';
import styles from './CheckboxGroup.module.css';

const StyledCheckboxGroup = withClassName(BaseCheckboxGroup, styles.root);

export interface CheckboxGroupProps extends BaseCheckboxGroupProps {
  /**
   * Whether the checkboxes stack or sit in a row. The values are the Figma `Orientation` axis,
   * lower-cased.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal' | undefined;
}

export type CheckboxGroupOrientation = NonNullable<CheckboxGroupProps['orientation']>;

export const CheckboxGroup = forwardRef<HTMLDivElement, Omit<CheckboxGroupProps, 'ref'>>(
  function CheckboxGroup({ orientation = 'vertical', ...rest }, ref) {
    // Always set, the default included, so the stylesheet never has to guess which value is
    // implied. Placed after `rest`, so the attribute always agrees with the prop.
    const attributes = { 'data-ds-orientation': orientation };
    return createElement(StyledCheckboxGroup, { ...rest, ref, ...attributes });
  },
);

CheckboxGroup.displayName = 'CheckboxGroup';

// The type namespace Base UI merges onto its export, restated with our prop.
export namespace CheckboxGroup {
  export type State = CheckboxGroupState;
  export type Props = CheckboxGroupProps;
  export type ChangeEventReason = CheckboxGroupChangeEventReason;
  export type ChangeEventDetails = CheckboxGroupChangeEventDetails;
}

export type {
  CheckboxGroupChangeEventDetails,
  CheckboxGroupChangeEventReason,
  CheckboxGroupState,
} from '@base-ui/react/checkbox-group';
export { CheckboxGroupDataAttributes } from '@base-ui/react/checkbox-group';
