// Every Autocomplete part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
import { Autocomplete as Base } from '@base-ui/react/autocomplete';
import { withClassName } from '../internal/withClassName';
import styles from './Autocomplete.module.css';

export import Root = Base.Root;
export import Value = Base.Value;
export import Trigger = Base.Trigger;
export import Icon = Base.Icon;
export import Clear = Base.Clear;
export import List = Base.List;
export import Status = Base.Status;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import Arrow = Base.Arrow;
export import Group = Base.Group;
export import GroupLabel = Base.GroupLabel;
export import Row = Base.Row;
export import Collection = Base.Collection;
export import Empty = Base.Empty;
export import Separator = Base.Separator;
export const useFilter = Base.useFilter;
export const useFilteredItems = Base.useFilteredItems;

export const InputGroup = withClassName(Base.InputGroup, styles.inputGroup);
export namespace InputGroup {
  export type State = Base.InputGroup.State;
  export type Props = Base.InputGroup.Props;
}

export const Input = withClassName(Base.Input, styles.input);
export namespace Input {
  export type State = Base.Input.State;
  export type Props = Base.Input.Props;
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
