// The Base UI Button with our class applied and two props of our own, `variant` and `size`
// (ADR 0011). Every other prop, the ref, the state and Base UI's data attributes are Base UI's.
// See ../../README.md.
import { createElement, forwardRef } from 'react';
import {
  Button as BaseButton,
  type ButtonProps as BaseButtonProps,
  type ButtonState,
} from '@base-ui/react/button';
import { withClassName } from '../internal/withClassName';
import styles from './Button.module.css';

const StyledButton = withClassName(BaseButton, styles.root);

export interface ButtonProps extends BaseButtonProps {
  /**
   * The look of the button. The values are the Figma `Variant` axis, lower-cased.
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | undefined;
  /**
   * The height, padding, gap, label size and icon size. The values are the Figma `Size` axis.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg' | undefined;
}

export type ButtonVariant = NonNullable<ButtonProps['variant']>;
export type ButtonSize = NonNullable<ButtonProps['size']>;

export const Button = forwardRef<HTMLElement, Omit<ButtonProps, 'ref'>>(function Button(
  { variant = 'primary', size = 'md', ...rest },
  ref,
) {
  // Always set, defaults included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-variant': variant, 'data-ds-size': size };
  return createElement(StyledButton, { ...rest, ref, ...attributes });
});

Button.displayName = 'Button';

// The type namespace Base UI merges onto its export (`Button.Props`, `Button.State`), restated with
// our props.
export namespace Button {
  export type State = ButtonState;
  export type Props = ButtonProps;
}

export type { ButtonState } from '@base-ui/react/button';
export { ButtonDataAttributes } from '@base-ui/react/button';
