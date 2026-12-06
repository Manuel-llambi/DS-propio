// Every Combobox part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
import { Combobox as Base } from '@base-ui/react/combobox';
import { withClassName } from '../internal/withClassName';
import styles from './Combobox.module.css';

export import Root = Base.Root;
export import Label = Base.Label;
export import Value = Base.Value;
export import List = Base.List;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import Arrow = Base.Arrow;
export import Icon = Base.Icon;
export import Group = Base.Group;
export import GroupLabel = Base.GroupLabel;
export import Row = Base.Row;
export import Collection = Base.Collection;
export import Separator = Base.Separator;
export const useFilter = Base.useFilter;
export const useFilteredItems = Base.useFilteredItems;
export const createItems = Base.createItems;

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

export const Chips = withClassName(Base.Chips, styles.chips);
export namespace Chips {
  export type State = Base.Chips.State;
  export type Props = Base.Chips.Props;
}

export const Chip = withClassName(Base.Chip, styles.chip);
export namespace Chip {
  export type State = Base.Chip.State;
  export type Props = Base.Chip.Props;
}

export const ChipRemove = withClassName(Base.ChipRemove, styles.chipRemove);
export namespace ChipRemove {
  export type State = Base.ChipRemove.State;
  export type Props = Base.ChipRemove.Props;
}

export const Clear = withClassName(Base.Clear, styles.clear);
export namespace Clear {
  export type State = Base.Clear.State;
  export type Props = Base.Clear.Props;
}

export const Trigger = withClassName(Base.Trigger, styles.trigger);
export namespace Trigger {
  export type State = Base.Trigger.State;
  export type Props = Base.Trigger.Props;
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

export const Empty = withClassName(Base.Empty, styles.empty);
export namespace Empty {
  export type State = Base.Empty.State;
  export type Props = Base.Empty.Props;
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

export const Status = withClassName(Base.Status, styles.status);
export namespace Status {
  export type State = Base.Status.State;
  export type Props = Base.Status.Props;
}
