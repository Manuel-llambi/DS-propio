// Every Tooltip part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
import { Tooltip as Base } from '@base-ui/react/tooltip';
import { withClassName } from '../internal/withClassName';
import styles from './Tooltip.module.css';

export import Provider = Base.Provider;
export import Root = Base.Root;
export import Trigger = Base.Trigger;
export import Portal = Base.Portal;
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
