// Every NumberField part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. See ../../README.md → "How a module is styled".
import { NumberField as Base } from '@base-ui/react/number-field';
import { withClassName } from '../internal/withClassName';
import styles from './NumberField.module.css';

export import ScrubAreaCursor = Base.ScrubAreaCursor;

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
  export type CommitEventReason = Base.Root.CommitEventReason;
  export type CommitEventDetails = Base.Root.CommitEventDetails;
}

export const ScrubArea = withClassName(Base.ScrubArea, styles.scrubArea);
export namespace ScrubArea {
  export type State = Base.ScrubArea.State;
  export type Props = Base.ScrubArea.Props;
}

export const Group = withClassName(Base.Group, styles.group);
export namespace Group {
  export type State = Base.Group.State;
  export type Props = Base.Group.Props;
}

export const Decrement = withClassName(Base.Decrement, styles.stepper);
export namespace Decrement {
  export type State = Base.Decrement.State;
  export type Props = Base.Decrement.Props;
}

export const Input = withClassName(Base.Input, styles.input);
export namespace Input {
  export type State = Base.Input.State;
  export type Props = Base.Input.Props;
}

export const Increment = withClassName(Base.Increment, styles.stepper);
export namespace Increment {
  export type State = Base.Increment.State;
  export type Props = Base.Increment.Props;
}
