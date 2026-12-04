// The Base UI Input with our class applied and one prop of our own, `leadingIcon`. An <input> takes
// no children, so the component renders a wrapper <span> that draws the box and holds the icon. The
// ref and every Base UI prop — `className`, `style` and `render` included — go to the <input>, so
// Field and form integration stay Base UI's. See ../../README.md.
import { createElement, forwardRef, type ReactNode } from 'react';
import {
  Input as BaseInput,
  type InputChangeEventDetails,
  type InputChangeEventReason,
  type InputProps as BaseInputProps,
  type InputState,
} from '@base-ui/react/input';
import { withClassName } from '../internal/withClassName';
import styles from './Input.module.css';

const StyledInput = withClassName(BaseInput, styles.input);

export interface InputProps extends BaseInputProps {
  /**
   * An icon drawn before the value, inside the box: the Figma `Icon` axis, value `Leading`. It is
   * decorative and hidden from assistive technology. Icons come from `lucide-react` (ADR 0010).
   */
  leadingIcon?: ReactNode | undefined;
}

export const Input = forwardRef<HTMLElement, Omit<InputProps, 'ref'>>(function Input(
  { leadingIcon, ...rest },
  ref,
) {
  const hasIcon = leadingIcon !== undefined && leadingIcon !== null && leadingIcon !== false;
  // Always set, so the stylesheet never has to guess which value is implied (ADR 0011).
  const attributes = { 'data-ds-icon': hasIcon ? 'leading' : 'none' };
  return createElement(
    'span',
    { className: styles.root, ...attributes },
    hasIcon
      ? createElement('span', { className: styles.icon, 'aria-hidden': true }, leadingIcon)
      : null,
    createElement(StyledInput, { ...rest, ref }),
  );
});

Input.displayName = 'Input';

// The type namespace Base UI merges onto its export (`Input.Props`, `Input.State`, …), restated with
// our prop.
export namespace Input {
  export type Props = InputProps;
  export type State = InputState;
  export type ChangeEventReason = InputChangeEventReason;
  export type ChangeEventDetails = InputChangeEventDetails;
}

export type {
  InputChangeEventDetails,
  InputChangeEventReason,
  InputState,
} from '@base-ui/react/input';
export { InputDataAttributes } from '@base-ui/react/input';
