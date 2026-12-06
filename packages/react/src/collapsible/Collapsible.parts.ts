// Every Collapsible part, each a Base UI part with our class applied and nothing else changed. Each
// part restates the type namespace Base UI merges onto it. See ../../README.md → "How a module is
// styled".
import { Collapsible as Base } from '@base-ui/react/collapsible';
import { withClassName } from '../internal/withClassName';
import styles from './Collapsible.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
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
