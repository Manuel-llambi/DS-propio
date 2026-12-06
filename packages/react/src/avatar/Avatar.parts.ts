// Every Avatar part, each a Base UI part with our class applied. Root also takes one prop of our
// own, `size`, rendered as `data-ds-size` (the ADR 0011 pattern). Each part restates the type
// namespace Base UI merges onto it. See ../../README.md → "How a module is styled".
import { createElement, forwardRef } from 'react';
import { Avatar as Base } from '@base-ui/react/avatar';
import { withClassName } from '../internal/withClassName';
import styles from './Avatar.module.css';

const StyledRoot = withClassName(Base.Root, styles.root);

export interface RootProps extends Base.Root.Props {
  /**
   * The diameter, the initials' type size and the icon size. The values are the Figma `Size` axis,
   * in pixels.
   * @default '40'
   */
  size?: '24' | '32' | '40' | '48' | '64' | undefined;
}

export const Root = forwardRef<HTMLSpanElement, Omit<RootProps, 'ref'>>(function AvatarRoot(
  { size = '40', ...rest },
  ref,
) {
  // Always set, the default included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-size': size };
  return createElement(StyledRoot, { ...rest, ref, ...attributes });
});

Root.displayName = 'AvatarRoot';

export namespace Root {
  export type State = Base.Root.State;
  export type Props = RootProps;
}

export const Image = withClassName(Base.Image, styles.image);
export namespace Image {
  export type State = Base.Image.State;
  export type Props = Base.Image.Props;
}

export const Fallback = withClassName(Base.Fallback, styles.fallback);
export namespace Fallback {
  export type State = Base.Fallback.State;
  export type Props = Base.Fallback.Props;
}
