// A short piece of data in a pill, with one prop of our own, `icon` (ADR 0022). Base UI has no badge,
// so, like `Card`, this module has no Base UI component underneath: it is not interactive and has no
// behaviour. The only thing taken from Base UI is `useRender`, through our own `../use-render` seam,
// so `render` works as on every other module (ADR 0022, rule 2). See ../../README.md.
import { createElement, forwardRef, Fragment, type ReactNode } from 'react';
import { useRender } from '../use-render/useRender';
import styles from './Badge.module.css';

export interface BadgeProps extends Omit<useRender.ComponentProps<'span'>, 'ref'> {
  /**
   * An icon drawn before the text. It is decorative and hidden from assistive technology, so the
   * text must carry the meaning on its own; a badge with only an icon is not supported. Icons come
   * from `lucide-react` (ADR 0010; ADR 0022, rules 4 and 5).
   */
  icon?: ReactNode | undefined;
}

function join(ours: string | undefined, theirs: string | undefined): string | undefined {
  if (!ours) return theirs;
  if (!theirs) return ours;
  return `${ours} ${theirs}`;
}

export const Badge = forwardRef<HTMLElement, BadgeProps>(function Badge(
  { icon, render, className, children, ...rest },
  ref,
) {
  const hasIcon = icon !== undefined && icon !== null && icon !== false;
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    // Ours is placed first, so a consumer's class follows it. The attribute is always set and placed
    // after `rest`, so it always agrees with the prop (ADR 0022, rule 4; ADR 0011).
    props: {
      ...rest,
      className: join(styles.root, className),
      'data-ds-icon': hasIcon ? 'leading' : 'none',
      children: hasIcon
        ? createElement(
            Fragment,
            null,
            createElement('span', { className: styles.icon, 'aria-hidden': true }, icon),
            children,
          )
        : children,
    },
  });
});

Badge.displayName = 'Badge';

// The same type namespace Base UI merges onto its components (`Button.Props`, …).
export namespace Badge {
  export type Props = BadgeProps;
}
