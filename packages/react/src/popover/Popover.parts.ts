// Every Popover part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. Close is unstyled on purpose: Figma draws it as an `Icon button`, which a consumer renders
// through its `render` prop with `Button`. See ../../README.md → "How a module is styled".
import { Popover as Base } from '@base-ui/react/popover';
import { withClassName } from '../internal/withClassName';
import styles from './Popover.module.css';

export import Root = Base.Root;
export import Trigger = Base.Trigger;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import Close = Base.Close;
export import Viewport = Base.Viewport;
export import Handle = Base.Handle;
export const createHandle = Base.createHandle;

export const Positioner = withClassName(Base.Positioner, styles.positioner);
export namespace Positioner {
  export type State = Base.Positioner.State;
  export type Props = Base.Positioner.Props;
}

export const Popup = withClassName(Base.Popup, styles.popup);
export namespace Popup {
  export type State = Base.Popup.State;
  export type Props = Base.Popup.Props;
}

export const Arrow = withClassName(Base.Arrow, styles.arrow);
export namespace Arrow {
  export type State = Base.Arrow.State;
  export type Props = Base.Arrow.Props;
}

export const Title = withClassName(Base.Title, styles.title);
export namespace Title {
  export type State = Base.Title.State;
  export type Props = Base.Title.Props;
}

export const Description = withClassName(Base.Description, styles.description);
export namespace Description {
  export type State = Base.Description.State;
  export type Props = Base.Description.Props;
}
