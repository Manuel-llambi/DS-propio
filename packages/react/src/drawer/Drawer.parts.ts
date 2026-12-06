// Every Drawer part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
import { Drawer as Base } from '@base-ui/react/drawer';
import { withClassName } from '../internal/withClassName';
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
