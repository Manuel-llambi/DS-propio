// Every Dialog part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. Popup also takes `size`, a prop of our own. See ../../README.md → "How a module is styled".
import { createElement, forwardRef } from 'react';
import { Dialog as Base } from '@base-ui/react/dialog';
import { withClassName } from '../internal/withClassName';
import styles from './Dialog.module.css';

export import Root = Base.Root;
export import Trigger = Base.Trigger;
export import Portal = Base.Portal;
export import Viewport = Base.Viewport;
export import Close = Base.Close;
export import Handle = Base.Handle;
export const createHandle = Base.createHandle;

export const Backdrop = withClassName(Base.Backdrop, styles.backdrop);
export namespace Backdrop {
  export type Props = Base.Backdrop.Props;
  export type State = Base.Backdrop.State;
}

const StyledPopup = withClassName(Base.Popup, styles.popup);

export interface PopupProps extends Base.Popup.Props {
  /**
   * The popup's width. The values are the Figma `Size` axis.
   * @default 'md'
   */
  size?: 'sm' | 'md' | undefined;
}

// Popup takes one prop of our own, `size`, rendered as `data-ds-size` (the ADR 0011 pattern).
export const Popup = forwardRef<HTMLDivElement, Omit<PopupProps, 'ref'>>(function DialogPopup(
  { size = 'md', ...rest },
  ref,
) {
  // Always set, the default included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-size': size };
  return createElement(StyledPopup, { ...rest, ref, ...attributes });
});

Popup.displayName = 'DialogPopup';

export namespace Popup {
  export type Props = PopupProps;
  export type State = Base.Popup.State;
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
