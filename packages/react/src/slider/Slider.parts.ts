// Every Slider part, each a Base UI part with our class applied and nothing else changed. Each part
// restates the type namespace Base UI merges onto it. See ../../README.md → "How a module is
// styled".
import { Slider as Base } from '@base-ui/react/slider';
import { withClassName } from '../internal/withClassName';
import styles from './Slider.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props<TValue extends number | readonly number[] = number | readonly number[]> =
    Base.Root.Props<TValue>;
  export type ChangeEventReason = Base.Root.ChangeEventReason;
  export type ChangeEventDetails = Base.Root.ChangeEventDetails;
  export type CommitEventReason = Base.Root.CommitEventReason;
  export type CommitEventDetails = Base.Root.CommitEventDetails;
}

export const Label = withClassName(Base.Label, styles.label);
export namespace Label {
  export type State = Base.Label.State;
  export type Props = Base.Label.Props;
}

export const Value = withClassName(Base.Value, styles.value);
export namespace Value {
  export type State = Base.Value.State;
  export type Props = Base.Value.Props;
}

export const Control = withClassName(Base.Control, styles.control);
export namespace Control {
  export type State = Base.Control.State;
  export type Props = Base.Control.Props;
}

export const Track = withClassName(Base.Track, styles.track);
export namespace Track {
  export type State = Base.Track.State;
  export type Props = Base.Track.Props;
}

export const Indicator = withClassName(Base.Indicator, styles.indicator);
export namespace Indicator {
  export type State = Base.Indicator.State;
  export type Props = Base.Indicator.Props;
}

export const Thumb = withClassName(Base.Thumb, styles.thumb);
export namespace Thumb {
  export type State = Base.Thumb.State;
  export type Props = Base.Thumb.Props;
}
