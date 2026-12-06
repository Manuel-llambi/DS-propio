// Every Checkbox part, each a Base UI part with our class applied and nothing else changed. Each
// part restates the type namespace Base UI merges onto it. See ../../README.md → "How a module is
// styled".
import { Checkbox as Base } from '@base-ui/react/checkbox';
import { withClassName } from '../internal/withClassName';
import styles from './Checkbox.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
}

export const Indicator = withClassName(Base.Indicator, styles.indicator);
export namespace Indicator {
  export type State = Base.Indicator.State;
  export type Props = Base.Indicator.Props;
}
