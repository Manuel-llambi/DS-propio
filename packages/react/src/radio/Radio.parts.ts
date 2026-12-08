// Every Radio part, each a Base UI part with our class applied and nothing else changed. Each part
// restates the type namespace Base UI merges onto it. See ../../README.md → "How a module is
// styled".
import { Radio as Base } from '@base-ui/react/radio';
import { withClassName } from '../internal/withClassName';
import styles from './Radio.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props<TValue = any> = Base.Root.Props<TValue>;
}

export const Indicator = withClassName(Base.Indicator, styles.indicator);
export namespace Indicator {
  export type State = Base.Indicator.State;
  export type Props = Base.Indicator.Props;
}
