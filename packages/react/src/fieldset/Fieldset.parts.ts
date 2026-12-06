// Every Fieldset part, each a Base UI part with our class applied and nothing else changed. Each
// part restates the type namespace Base UI merges onto it. See ../../README.md → "How a module is
// styled".
import { Fieldset as Base } from '@base-ui/react/fieldset';
import { withClassName } from '../internal/withClassName';
import styles from './Fieldset.module.css';

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
}

export const Legend = withClassName(Base.Legend, styles.legend);
export namespace Legend {
  export type State = Base.Legend.State;
  export type Props = Base.Legend.Props;
}
