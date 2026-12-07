// Every Toolbar part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. Button is unstyled on purpose: Figma fills the toolbar with `Toggle` and `Button`
// instances, which a consumer renders through its `render` prop. See ../../README.md.
import { Toolbar as Base } from '@base-ui/react/toolbar';
import { withClassName } from '../internal/withClassName';
import styles from './Toolbar.module.css';

export import Button = Base.Button;
export import Input = Base.Input;

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type ItemMetadata = Base.Root.ItemMetadata;
  export type Orientation = Base.Root.Orientation;
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
}

export const Group = withClassName(Base.Group, styles.group);
export namespace Group {
  export type State = Base.Group.State;
  export type Props = Base.Group.Props;
}

export const Separator = withClassName(Base.Separator, styles.separator);
export namespace Separator {
  export type State = Base.Separator.State;
  export type Props = Base.Separator.Props;
}

export const Link = withClassName(Base.Link, styles.link);
export namespace Link {
  export type State = Base.Link.State;
  export type Props = Base.Link.Props;
}
