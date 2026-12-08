// The Base UI Separator with our class applied and nothing else changed: same props, ref, state and
// data attributes. See ../../README.md.
import {
  Separator as BaseSeparator,
  type SeparatorProps,
  type SeparatorState,
} from '@base-ui/react/separator';
import { withClassName } from '../internal/withClassName';
import styles from './Separator.module.css';

export const Separator = withClassName(BaseSeparator, styles.root);

// The type namespace Base UI merges onto its export (`Separator.Props`, `Separator.State`).
export namespace Separator {
  export type Props = SeparatorProps;
  export type State = SeparatorState;
}

export type * from '@base-ui/react/separator';
export { SeparatorDataAttributes } from '@base-ui/react/separator';
