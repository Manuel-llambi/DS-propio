// Every Progress part, each a Base UI part with our class applied and nothing else changed, restating
// the type namespace Base UI merges onto it. See ../../README.md → "How a module is styled".
import { Progress as Base } from '@base-ui/react/progress';
import { withClassName } from '../internal/withClassName';
import styles from './Progress.module.css';

export type Status = Base.Status;

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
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
