// Every Checkbox part, each a Base UI part with our class applied. Root also takes one prop of our
// own, `size`, rendered as `data-ds-size` (the ADR 0011 pattern). Each part restates the type
// namespace Base UI merges onto it. See ../../README.md → "How a module is styled".
import { createElement, forwardRef } from 'react';
import { Checkbox as Base } from '@base-ui/react/checkbox';
import { withClassName } from '../internal/withClassName';
import styles from './Checkbox.module.css';

const StyledRoot = withClassName(Base.Root, styles.root);

export interface RootProps extends Base.Root.Props {
  /**
   * The box size, the indicator icon size, the border width and the corner radius. Only the size
   * changes; colours and states are the same for every value.
   * @default 'md'
   */
  size?: 'md' | 'lg' | undefined;
}

export const Root = forwardRef<HTMLElement, Omit<RootProps, 'ref'>>(function CheckboxRoot(
  { size = 'md', ...rest },
  ref,
) {
  // Always set, the default included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-size': size };
  return createElement(StyledRoot, { ...rest, ref, ...attributes });
});

Root.displayName = 'CheckboxRoot';

export namespace Root {
  export type State = Base.Root.State;
  export type Props = RootProps;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
}

export const Indicator = withClassName(Base.Indicator, styles.indicator);
export namespace Indicator {
  export type State = Base.Indicator.State;
  export type Props = Base.Indicator.Props;
}
