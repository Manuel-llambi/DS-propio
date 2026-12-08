// Every Select part. A styled part is a Base UI part with our class applied and nothing else changed,
// and restates the type namespace Base UI merges onto it; a part with no styles is passed through.
// See ../../README.md → "How a module is styled".
import { Select as Base } from '@base-ui/react/select';
import { withClassName } from '../internal/withClassName';
import styles from './Select.module.css';

export import Root = Base.Root;
export import Label = Base.Label;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import List = Base.List;
export import ItemText = Base.ItemText;
export import Arrow = Base.Arrow;
export import ScrollDownArrow = Base.ScrollDownArrow;
export import ScrollUpArrow = Base.ScrollUpArrow;
export import Group = Base.Group;

export const Trigger = withClassName(Base.Trigger, styles.trigger);
export namespace Trigger {
  export type State = Base.Trigger.State;
  export type Props = Base.Trigger.Props;
}

export const Value = withClassName(Base.Value, styles.value);
export namespace Value {
  export type State = Base.Value.State;
  export type Props = Base.Value.Props;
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

export const Item = withClassName(Base.Item, styles.item);
export namespace Item {
  export type State = Base.Item.State;
  export type Props = Base.Item.Props;
}

export const ItemIndicator = withClassName(Base.ItemIndicator, styles.itemIndicator);
export namespace ItemIndicator {
  export type State = Base.ItemIndicator.State;
  export type Props = Base.ItemIndicator.Props;
}

export const GroupLabel = withClassName(Base.GroupLabel, styles.groupLabel);
export namespace GroupLabel {
  export type State = Base.GroupLabel.State;
  export type Props = Base.GroupLabel.Props;
}

export const Separator = withClassName(Base.Separator, styles.separator);
export namespace Separator {
  export type State = Base.Separator.State;
  export type Props = Base.Separator.Props;
}
