// A Base UI Checkbox inside a pill: a wrapping <label> draws the pill and holds `Checkbox.Root`,
// `Checkbox.Indicator` and the label text, so the whole pill toggles (ADR 0019). Base UI has no chip,
// so this is the second module, after TextArea, that does not re-export a Base UI entry point.
//
// No prop of our own (ADR 0019, rule 4): the props are `Checkbox.Root`'s, and `children` is the label
// text, rendered in the <label> after the box rather than inside it. As with `Input`, the ref and
// every Base UI prop — `className`, `style` and `render` included — go to `Checkbox.Root`, so
// keyboard, focus, form and accessible name stay Base UI's. Base UI names the box from the wrapping
// <label> (its `aria-labelledby` fallback for a <span> control). See ../../README.md.
import { createElement, forwardRef } from 'react';
import {
  Checkbox as BaseCheckbox,
  type CheckboxRootChangeEventDetails,
  type CheckboxRootChangeEventReason,
  type CheckboxRootProps,
  type CheckboxRootState,
} from '@base-ui/react/checkbox';
import { CheckIcon } from 'lucide-react';
import { withClassName } from '../internal/withClassName';
import styles from './CheckboxChip.module.css';

const StyledRoot = withClassName(BaseCheckbox.Root, styles.box);
const StyledIndicator = withClassName(BaseCheckbox.Indicator, styles.indicator);

export type CheckboxChipProps = CheckboxRootProps;
export type CheckboxChipState = CheckboxRootState;
export type CheckboxChipChangeEventReason = CheckboxRootChangeEventReason;
export type CheckboxChipChangeEventDetails = CheckboxRootChangeEventDetails;

export const CheckboxChip = forwardRef<HTMLElement, Omit<CheckboxChipProps, 'ref'>>(
  function CheckboxChip({ children, ...rest }, ref) {
    return createElement(
      'label',
      { className: styles.root },
      createElement(
        StyledRoot,
        { ...rest, ref },
        // The check is the one the Checkbox stories use (ADR 0010); it is decorative.
        createElement(StyledIndicator, null, createElement(CheckIcon, { 'aria-hidden': true })),
      ),
      children,
    );
  },
);

CheckboxChip.displayName = 'CheckboxChip';

// The same type namespace Base UI merges onto its components (`Checkbox.Root.Props`, …).
export namespace CheckboxChip {
  export type Props = CheckboxChipProps;
  export type State = CheckboxChipState;
  export type ChangeEventReason = CheckboxChipChangeEventReason;
  export type ChangeEventDetails = CheckboxChipChangeEventDetails;
}
