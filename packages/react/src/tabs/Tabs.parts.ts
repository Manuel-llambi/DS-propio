// Every Tabs part, each a Base UI part with our class applied and nothing else changed, restating the
// type namespace Base UI merges onto it. See ../../README.md → "How a module is styled".
import { Tabs as Base } from '@base-ui/react/tabs';
import { withClassName } from '../internal/withClassName';
import styles from './Tabs.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
  export type Orientation = Base.Root.Orientation;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
}

export const List = withClassName(Base.List, styles.list);
export namespace List {
  export type State = Base.List.State;
  export type Props = Base.List.Props;
}

export const Tab = withClassName(Base.Tab, styles.tab);
export namespace Tab {
  export type Value = Base.Tab.Value;
  export type ActivationDirection = Base.Tab.ActivationDirection;
  export type Position = Base.Tab.Position;
  export type Size = Base.Tab.Size;
  export type Metadata = Base.Tab.Metadata;
  export type State = Base.Tab.State;
  export type Props = Base.Tab.Props;
}

export const Indicator = withClassName(Base.Indicator, styles.indicator);
export namespace Indicator {
  export type State = Base.Indicator.State;
  export type Props = Base.Indicator.Props;
}

export const Panel = withClassName(Base.Panel, styles.panel);
export namespace Panel {
  export type Metadata = Base.Panel.Metadata;
  export type State = Base.Panel.State;
  export type Props = Base.Panel.Props;
}
