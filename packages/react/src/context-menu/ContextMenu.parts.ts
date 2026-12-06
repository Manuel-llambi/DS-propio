// Every ContextMenu part. Base UI builds ContextMenu from Menu's parts, so the popup, the items and
// the separator are Menu's styled parts, reused rather than restyled. Only the positioner is
// ContextMenu's own part with a class of ours. See ../../README.md → "How a module is styled".
import { ContextMenu as Base } from '@base-ui/react/context-menu';
import { withClassName } from '../internal/withClassName';
import styles from './ContextMenu.module.css';

export import Root = Base.Root;
export import Trigger = Base.Trigger;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import Arrow = Base.Arrow;
export import Group = Base.Group;
export import RadioGroup = Base.RadioGroup;
export import SubmenuRoot = Base.SubmenuRoot;

export {
  Popup,
  Item,
  LinkItem,
  CheckboxItem,
  CheckboxItemIndicator,
  RadioItem,
  RadioItemIndicator,
  SubmenuTrigger,
  GroupLabel,
  Separator,
} from '../menu/Menu.parts';

export const Positioner = withClassName(Base.Positioner, styles.positioner);
export namespace Positioner {
  export type State = Base.Positioner.State;
  export type Props = Base.Positioner.Props;
}
