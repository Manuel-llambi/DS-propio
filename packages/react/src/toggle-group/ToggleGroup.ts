// The Base UI ToggleGroup with our class applied and nothing else changed. See ../../README.md.
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import { withClassName } from '../internal/withClassName';
import styles from './ToggleGroup.module.css';

export const ToggleGroup = withClassName(BaseToggleGroup, styles.root);

// The type namespace Base UI merges onto its export (`ToggleGroup.Props`, `ToggleGroup.State`),
// restated.
export namespace ToggleGroup {
  export type State = BaseToggleGroup.State;
  export type Props<TValue extends string = string> = BaseToggleGroup.Props<TValue>;
  export type ChangeEventReason = BaseToggleGroup.ChangeEventReason;
  export type ChangeEventDetails = BaseToggleGroup.ChangeEventDetails;
}

export type * from '@base-ui/react/toggle-group';
export { ToggleGroupDataAttributes } from '@base-ui/react/toggle-group';
