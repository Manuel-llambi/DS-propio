// Every ScrollArea part. A styled part is a Base UI part with our class applied and nothing else
// changed, and restates the type namespace Base UI merges onto it; a part with no styles is passed
// through. Content and Corner are not drawn in Figma. See ../../README.md → "How a module is styled".
import { ScrollArea as Base } from '@base-ui/react/scroll-area';
import { withClassName } from '../internal/withClassName';
import styles from './ScrollArea.module.css';

export import Content = Base.Content;
export import Corner = Base.Corner;

export const Root = withClassName(Base.Root, styles.root);
export namespace Root {
  export type State = Base.Root.State;
  export type Props = Base.Root.Props;
}

export const Viewport = withClassName(Base.Viewport, styles.viewport);
export namespace Viewport {
  export type State = Base.Viewport.State;
  export type Props = Base.Viewport.Props;
}

export const Scrollbar = withClassName(Base.Scrollbar, styles.scrollbar);
export namespace Scrollbar {
  export type State = Base.Scrollbar.State;
  export type Props = Base.Scrollbar.Props;
}

export const Thumb = withClassName(Base.Thumb, styles.thumb);
export namespace Thumb {
  export type State = Base.Thumb.State;
  export type Props = Base.Thumb.Props;
}
