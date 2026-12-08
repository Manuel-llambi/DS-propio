// Every PreviewCard part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. Figma draws no arrow and no trigger, so both pass through. See ../../README.md → "How a
// module is styled".
import { PreviewCard as Base } from '@base-ui/react/preview-card';
import { withClassName } from '../internal/withClassName';
import styles from './PreviewCard.module.css';

export import Root = Base.Root;
export import Trigger = Base.Trigger;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import Arrow = Base.Arrow;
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
