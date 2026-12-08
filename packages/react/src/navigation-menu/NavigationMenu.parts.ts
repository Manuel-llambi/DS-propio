// Every NavigationMenu part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
import { NavigationMenu as Base } from '@base-ui/react/navigation-menu';
import { withClassName } from '../internal/withClassName';
import styles from './NavigationMenu.module.css';

export import Root = Base.Root;
export import Item = Base.Item;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import Arrow = Base.Arrow;

export const List = withClassName(Base.List, styles.list);
export namespace List {
  export type State = Base.List.State;
  export type Props = Base.List.Props;
}

export const Trigger = withClassName(Base.Trigger, styles.trigger);
export namespace Trigger {
  export type State = Base.Trigger.State;
  export type Props = Base.Trigger.Props;
}

export const Icon = withClassName(Base.Icon, styles.icon);
export namespace Icon {
  export type State = Base.Icon.State;
  export type Props = Base.Icon.Props;
}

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

export const Viewport = withClassName(Base.Viewport, styles.viewport);
export namespace Viewport {
  export type State = Base.Viewport.State;
  export type Props = Base.Viewport.Props;
}

export const Content = withClassName(Base.Content, styles.content);
export namespace Content {
  export type State = Base.Content.State;
  export type Props = Base.Content.Props;
}

export const Link = withClassName(Base.Link, styles.link);
export namespace Link {
  export type State = Base.Link.State;
  export type Props = Base.Link.Props;
}
