// Every Accordion part, each a Base UI part with our class applied and nothing else changed. Each
// part restates the type namespace Base UI merges onto it. See ../../README.md → "How a module is
// styled".
import { Accordion as Base } from '@base-ui/react/accordion';
import { withClassName } from '../internal/withClassName';
import styles from './Accordion.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type Value<TValue = any> = Base.Root.Value<TValue>;
  export type State<TValue = any> = Base.Root.State<TValue>;
  export type Props<TValue = any> = Base.Root.Props<TValue>;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
}

export const Item = withClassName(Base.Item, styles.item);
export namespace Item {
  export type State = Base.Item.State;
  export type Props = Base.Item.Props;
  export type ChangeEventReason = Base.Item.ChangeEventReason;
  export type ChangeEventDetails = Base.Item.ChangeEventDetails;
}

export const Header = withClassName(Base.Header, styles.header);
export namespace Header {
  export type State = Base.Header.State;
  export type Props = Base.Header.Props;
}

export const Trigger = withClassName(Base.Trigger, styles.trigger);
export namespace Trigger {
  export type State = Base.Trigger.State;
  export type Props = Base.Trigger.Props;
}

export const Panel = withClassName(Base.Panel, styles.panel);
export namespace Panel {
  export type State = Base.Panel.State;
  export type Props = Base.Panel.Props;
}
