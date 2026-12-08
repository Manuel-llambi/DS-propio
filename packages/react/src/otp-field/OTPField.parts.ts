// Every OTPField part, each a Base UI part with our class applied and nothing else changed. Each
// part restates the type namespace Base UI merges onto it. See ../../README.md → "How a module is
// styled".
import { OTPField as Base } from '@base-ui/react/otp-field';
import { withClassName } from '../internal/withClassName';
import styles from './OTPField.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
  export type ValidationType = Base.Root.ValidationType;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
  export type InvalidEventReason = Base.Root.InvalidEventReason;
  export type InvalidEventDetails = Base.Root.InvalidEventDetails;
  export type CompleteEventReason = Base.Root.CompleteEventReason;
  export type CompleteEventDetails = Base.Root.CompleteEventDetails;
}

export const Input = withClassName(Base.Input, styles.input);
export namespace Input {
  export type State = Base.Input.State;
  export type Props = Base.Input.Props;
}

export const Separator = withClassName(Base.Separator, styles.separator);
export namespace Separator {
  export type State = Base.Separator.State;
  export type Props = Base.Separator.Props;
}
