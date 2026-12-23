// A generic surface with two props of our own, `variant` and `tone`, and four optional parts of
// composition, `Card.Header`, `Card.Title`, `Card.Description` and `Card.Footer` (ADR 0020). Base UI
// has no card, so this module has no Base UI component underneath and no behaviour. The only thing
// taken from Base UI is `useRender`, through our own `../use-render` seam, so `render` works on the
// card and on every part as on every other module (ADR 0020, rules 14 and 15). See ../../README.md.
//
// `<Card>` stays the root (rule 3): the parts hang off it as static members, not off a namespace
// with a `Root`, so a `<Card>` without parts keeps working as before.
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

/** A part has no props of its own (ADR 0020, rule 15): `render`, `className` and the HTML props. */
export type CardPartProps = Omit<useRender.ComponentProps<'div'>, 'ref'>;

export type CardVariant = NonNullable<CardProps['variant']>;
export type CardTone = NonNullable<CardProps['tone']>;

function join(ours: string | undefined, theirs: string | undefined): string | undefined {
  if (!ours) return theirs;
  if (!theirs) return ours;
  return `${ours} ${theirs}`;
}

const CardRoot = forwardRef<HTMLElement, CardProps>(function Card(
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

CardRoot.displayName = 'Card';

/**
 * One part: a `<div>` by default with our class first, `render` to change the element, and the ref,
 * `className` and every other prop on the rendered element (ADR 0020, rule 15).
 */
function part(name: string, ownClass: string | undefined) {
  const Part = forwardRef<HTMLElement, CardPartProps>(function CardPart(
    { render, className, ...rest },
    ref,
  ) {
    return useRender({
      defaultTagName: 'div',
      render,
      ref,
      props: { ...rest, className: join(ownClass, className) },
    });
  });
  Part.displayName = name;
  return Part;
}

/** A row: the title and the description stacked, with other content before and after them. */
const Header = part('Card.Header', styles.header);
/**
 * The main text, `typography.title.sm`. A `<div>`: ask for a heading with `render={<h3 />}`, at the
 * level the page needs (ADR 0020, rule 15).
 */
const Title = part('Card.Title', styles.title);
/** The secondary text, below the title, `typography.body.md`. */
const Description = part('Card.Description', styles.description);
/** A row at the end of the card, its content aligned to the end. */
const Footer = part('Card.Footer', styles.footer);

export const Card = Object.assign(CardRoot, { Header, Title, Description, Footer });

// The same type namespace Base UI merges onto its components (`Button.Props`, `Toast.Root.Props`, …).
export namespace Card {
  export type Props = CardProps;
  export namespace Header {
    export type Props = CardPartProps;
  }
  export namespace Title {
    export type Props = CardPartProps;
  }
  export namespace Description {
    export type Props = CardPartProps;
  }
  export namespace Footer {
    export type Props = CardPartProps;
  }
}
