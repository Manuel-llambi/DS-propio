// A generic surface with two props of our own, `variant` and `tone` (ADR 0020). Base UI has no card,
// so this is the third module that does not re-export a Base UI entry point, and the first with no
// Base UI component underneath: it has no behaviour and no parts. The only thing taken from Base UI
// is `useRender`, through our own `../use-render` seam, so `render` works as on every other module
// (ADR 0020, rule 14). See ../../README.md.
import { forwardRef } from 'react';
import { useRender } from '../use-render/useRender';
import styles from './Card.module.css';

export interface CardProps extends Omit<useRender.ComponentProps<'div'>, 'ref'> {
  /**
   * How the card separates from the background: `outlined` with a border, `elevated` with a shadow
   * and no border.
   * @default 'outlined'
   */
  variant?: 'outlined' | 'elevated' | undefined;
  /**
   * The colour of the border. Appearance only: it announces nothing to assistive technology and adds
   * no text or icon, so the content must carry any meaning (WCAG 1.4.1). With `variant="elevated"`
   * there is no border, so `tone` is ignored: no error and no visual change.
   * @default 'neutral'
   */
  tone?: 'neutral' | 'success' | undefined;
}

export type CardVariant = NonNullable<CardProps['variant']>;
export type CardTone = NonNullable<CardProps['tone']>;

function join(ours: string | undefined, theirs: string | undefined): string | undefined {
  if (!ours) return theirs;
  if (!theirs) return ours;
  return `${ours} ${theirs}`;
}

export const Card = forwardRef<HTMLElement, CardProps>(function Card(
  { variant = 'outlined', tone = 'neutral', render, className, ...rest },
  ref,
) {
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    // Ours is placed first, so a consumer's class follows it. The two attributes are always set,
    // defaults included, and placed after `rest`, so they always agree with the props (ADR 0020,
    // rule 13).
    props: {
      ...rest,
      className: join(styles.root, className),
      'data-ds-variant': variant,
      'data-ds-tone': tone,
    },
  });
});

Card.displayName = 'Card';

// The same type namespace Base UI merges onto its components (`Button.Props`, …).
export namespace Card {
  export type Props = CardProps;
}
