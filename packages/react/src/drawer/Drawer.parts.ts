// Every Drawer part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
//
// Two parts are our own, because Base UI has neither: `Grabber`, the decorative bar at the top of
// the bottom drawer (ADR 0023), and `Header`, the row of the title, the description and whatever
// follows them (ADR 0024). Each is a `<div>` built with `useRender`, through our own `../use-render`
// seam, as `Card`'s parts are, so it takes `render`, `className` and the HTML props, and has no prop
// of its own. Base UI's `Handle` is a different thing, the imperative controller, and stays
// re-exported unchanged.
import { Drawer as Base } from '@base-ui/react/drawer';
import { forwardRef } from 'react';
import { withClassName } from '../internal/withClassName';
import { useRender } from '../use-render/useRender';
import styles from './Drawer.module.css';

export import Root = Base.Root;
export import Provider = Base.Provider;
export import Trigger = Base.Trigger;
export import Portal = Base.Portal;
export import Close = Base.Close;
export import SwipeArea = Base.SwipeArea;
export import Indent = Base.Indent;
export import IndentBackground = Base.IndentBackground;
export import VirtualKeyboardProvider = Base.VirtualKeyboardProvider;
export import Handle = Base.Handle;
export const createHandle = Base.createHandle;

export const Viewport = withClassName(Base.Viewport, styles.viewport);
export namespace Viewport {
  export type Props = Base.Viewport.Props;
  export type State = Base.Viewport.State;
}

export const Backdrop = withClassName(Base.Backdrop, styles.backdrop);
export namespace Backdrop {
  export type Props = Base.Backdrop.Props;
  export type State = Base.Backdrop.State;
}

export const Popup = withClassName(Base.Popup, styles.popup);
export namespace Popup {
  export type Props = Base.Popup.Props;
  export type State = Base.Popup.State;
}

export const Content = withClassName(Base.Content, styles.content);
export namespace Content {
  export type Props = Base.Content.Props;
  export type State = Base.Content.State;
}

export const Title = withClassName(Base.Title, styles.title);
export namespace Title {
  export type Props = Base.Title.Props;
  export type State = Base.Title.State;
}

export const Description = withClassName(Base.Description, styles.description);
export namespace Description {
  export type Props = Base.Description.Props;
  export type State = Base.Description.State;
}

/** A part of our own has no props of its own: `render`, `className` and the HTML props. */
type DrawerPartProps = Omit<useRender.ComponentProps<'div'>, 'ref'>;

function join(ours: string | undefined, theirs: string | undefined): string | undefined {
  if (!ours) return theirs;
  if (!theirs) return ours;
  return `${ours} ${theirs}`;
}

/**
 * The bar that shows the bottom drawer can be dragged. Decorative (ADR 0023, rule 3): a `<div>`
 * hidden from assistive technology, with no role, no focus and no handlers; the drag is Base UI's,
 * on the whole popup. Place it as the first child of `Drawer.Popup`, outside `Drawer.Content`, where
 * a mouse drag that starts on it moves the drawer (rule 2). Drawn only on the bottom side; on the
 * right side it takes no space (rule 4).
 */
export const Grabber = forwardRef<HTMLElement, DrawerPartProps>(function DrawerGrabber(
  { render, className, ...rest },
  ref,
) {
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    // `aria-hidden` is placed after `rest`, so the part stays decorative whatever is passed.
    props: { ...rest, className: join(styles.grabber, className), 'aria-hidden': true },
  });
});
Grabber.displayName = 'Drawer.Grabber';
export namespace Grabber {
  export type Props = DrawerPartProps;
}

/**
 * A row (ADR 0024): `Drawer.Title` above `Drawer.Description` in a column that takes the remaining
 * width, and whatever comes after them at the end, centred on that column. What comes after is the
 * consumer's, with no typography of ours. No behaviour: it is not a button and has no state.
 */
export const Header = forwardRef<HTMLElement, DrawerPartProps>(function DrawerHeader(
  { render, className, ...rest },
  ref,
) {
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: { ...rest, className: join(styles.header, className) },
  });
});
Header.displayName = 'Drawer.Header';
export namespace Header {
  export type Props = DrawerPartProps;
}
