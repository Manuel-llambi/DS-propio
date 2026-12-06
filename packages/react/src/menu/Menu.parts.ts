// Every Menu part. A styled part is a Base UI part with our class applied and nothing else changed,
// and restates the type namespace Base UI merges onto it; a part with no styles is passed through.
// Item also takes `variant`, a prop of our own.
// ContextMenu reuses the styled parts. See ../../README.md → "How a module is styled".
import { createElement, forwardRef } from 'react';
import { Menu as Base } from '@base-ui/react/menu';
import { withClassName } from '../internal/withClassName';
import styles from './Menu.module.css';

export import Root = Base.Root;
export import Trigger = Base.Trigger;
export import Portal = Base.Portal;
export import Backdrop = Base.Backdrop;
export import Arrow = Base.Arrow;
export import Viewport = Base.Viewport;
export import Group = Base.Group;
export import RadioGroup = Base.RadioGroup;
export import SubmenuRoot = Base.SubmenuRoot;
export import Handle = Base.Handle;
export import FilterProvider = Base.FilterProvider;
export import Input = Base.Input;
export import List = Base.List;
export import Clear = Base.Clear;
export import Empty = Base.Empty;
export const createHandle = Base.createHandle;
export const useFilter = Base.useFilter;

export const Positioner = withClassName(Base.Positioner, styles.positioner);
export namespace Positioner {
  export type State = Base.Positioner.State;
  export type Props = Base.Positioner.Props;
}

export const Popup = withClassName(Base.Popup, styles.popup);
export namespace Popup {
  export type State = Base.Popup.State;
  export type Props = Base.Popup.Props;
}

const StyledItem = withClassName(Base.Item, styles.item);

export interface ItemProps extends Base.Item.Props {
  /**
   * Whether the item is a destructive action. The values are the Figma `Type` axis's `Danger`, and
   * every other action type as `'default'`.
   * @default 'default'
   */
  variant?: 'default' | 'danger' | undefined;
}

// Item takes one prop of our own, `variant`, rendered as `data-ds-variant` (the ADR 0011 pattern).
export const Item = forwardRef<HTMLElement, Omit<ItemProps, 'ref'>>(function MenuItem(
  { variant = 'default', ...rest },
  ref,
) {
  // Always set, the default included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-variant': variant };
  return createElement(StyledItem, { ...rest, ref, ...attributes });
});

Item.displayName = 'MenuItem';

export namespace Item {
  export type State = Base.Item.State;
  export type Props = ItemProps;
}

export const LinkItem = withClassName(Base.LinkItem, styles.linkItem);
export namespace LinkItem {
  export type State = Base.LinkItem.State;
  export type Props = Base.LinkItem.Props;
}

export const CheckboxItem = withClassName(Base.CheckboxItem, styles.checkboxItem);
export namespace CheckboxItem {
  export type State = Base.CheckboxItem.State;
  export type Props = Base.CheckboxItem.Props;
}

export const CheckboxItemIndicator = withClassName(
  Base.CheckboxItemIndicator,
  styles.checkboxItemIndicator,
);
export namespace CheckboxItemIndicator {
  export type State = Base.CheckboxItemIndicator.State;
  export type Props = Base.CheckboxItemIndicator.Props;
}

export const RadioItem = withClassName(Base.RadioItem, styles.radioItem);
export namespace RadioItem {
  export type State = Base.RadioItem.State;
  export type Props = Base.RadioItem.Props;
}

export const RadioItemIndicator = withClassName(Base.RadioItemIndicator, styles.radioItemIndicator);
export namespace RadioItemIndicator {
  export type State = Base.RadioItemIndicator.State;
  export type Props = Base.RadioItemIndicator.Props;
}

export const SubmenuTrigger = withClassName(Base.SubmenuTrigger, styles.submenuTrigger);
export namespace SubmenuTrigger {
  export type State = Base.SubmenuTrigger.State;
  export type Props = Base.SubmenuTrigger.Props;
}

export const GroupLabel = withClassName(Base.GroupLabel, styles.groupLabel);
export namespace GroupLabel {
  export type State = Base.GroupLabel.State;
  export type Props = Base.GroupLabel.Props;
}

// Base UI's Separator, the same component the separator module exports, with the menu's line.
export const Separator = withClassName(Base.Separator, styles.separator);
export namespace Separator {
  export type State = Base.Separator.State;
  export type Props = Base.Separator.Props;
}
