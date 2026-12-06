// Every AlertDialog part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
import { AlertDialog as Base } from '@base-ui/react/alert-dialog';
import { withClassName } from '../internal/withClassName';
import styles from './AlertDialog.module.css';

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

export const Popup = withClassName(Base.Popup, styles.popup);
export namespace Popup {
  export type Props = Base.Popup.Props;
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
