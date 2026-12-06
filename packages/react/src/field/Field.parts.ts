// Every Field part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. The control is left unstyled: Figma draws our Input in its place. See ../../README.md →
// "How a module is styled".
import { Field as Base } from '@base-ui/react/field';
import { withClassName } from '../internal/withClassName';
import styles from './Field.module.css';

export import Control = Base.Control;
export import Validity = Base.Validity;
export import Item = Base.Item;
export type ValidityData = Base.ValidityData;

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
  export type Actions = Base.Root.Actions;
}

export const Label = withClassName(Base.Label, styles.label);
export namespace Label {
  export type State = Base.Label.State;
  export type Props = Base.Label.Props;
}

export const Description = withClassName(Base.Description, styles.description);
export namespace Description {
  export type State = Base.Description.State;
  export type Props = Base.Description.Props;
}

export const Error = withClassName(Base.Error, styles.error);
export namespace Error {
  export type State = Base.Error.State;
  export type Props = Base.Error.Props;
}
