// Every Toast part. A styled part is a Base UI part with our class applied and nothing else changed,
// and restates the type namespace Base UI merges onto it; a part with no styles is passed through.
// Close is unstyled on purpose: Figma draws it as an `Icon button`, which a consumer renders through
// its `render` prop with `Button`. Positioner and Arrow (anchored toasts) are not drawn in Figma.
// Root also takes `appearance`, a prop of our own. See ../../README.md → "How a module is styled".
import { createElement, forwardRef } from 'react';
import { Toast as Base } from '@base-ui/react/toast';
import { withClassName } from '../internal/withClassName';
import styles from './Toast.module.css';

export import Provider = Base.Provider;
export import Portal = Base.Portal;
export import Close = Base.Close;
export import Positioner = Base.Positioner;
export import Arrow = Base.Arrow;
export const useToastManager = Base.useToastManager;
export const createToastManager = Base.createToastManager;

export const Viewport = withClassName(Base.Viewport, styles.viewport);
export namespace Viewport {
  export type State = Base.Viewport.State;
  export type Props = Base.Viewport.Props;
}

const StyledRoot = withClassName(Base.Root, styles.root);

export interface RootProps extends Base.Root.Props {
  /**
   * The look of the toast. The values are the Figma `Appearance` axis, lower-cased: `'card'` is the
   * larger bottom card, with a circled icon, a larger title and an optional row of buttons below.
   * @default 'default'
   */
  appearance?: 'default' | 'card' | undefined;
}

// Root takes one prop of our own, `appearance`, rendered as `data-ds-appearance` (the ADR 0011
// pattern).
export const Root = forwardRef<HTMLDivElement, Omit<RootProps, 'ref'>>(function ToastRoot(
  { appearance = 'default', ...rest },
  ref,
) {
  // Always set, the default included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-appearance': appearance };
  return createElement(StyledRoot, { ...rest, ref, ...attributes });
});

Root.displayName = 'ToastRoot';

export namespace Root {
  export type ToastObject<Data extends object = any> = Base.Root.ToastObject<Data>;
  export type State = Base.Root.State;
  export type Props = RootProps;
}

export const Content = withClassName(Base.Content, styles.content);
export namespace Content {
  export type State = Base.Content.State;
  export type Props = Base.Content.Props;
}

export const Title = withClassName(Base.Title, styles.title);
export namespace Title {
  export type State = Base.Title.State;
  export type Props = Base.Title.Props;
}

export const Description = withClassName(Base.Description, styles.description);
export namespace Description {
  export type State = Base.Description.State;
  export type Props = Base.Description.Props;
}

export const Action = withClassName(Base.Action, styles.action);
export namespace Action {
  export type State = Base.Action.State;
  export type Props = Base.Action.Props;
}
