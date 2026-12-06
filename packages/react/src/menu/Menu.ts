// The Base UI Menu with our classes applied to the parts Figma draws. See ./Menu.parts.ts and
// ../../README.md.
import type { ItemProps } from './Menu.parts';

export * as Menu from './Menu.parts';

export type MenuItemProps = ItemProps;
export type MenuItemVariant = NonNullable<ItemProps['variant']>;

// Base UI's other types; the local MenuItemProps above takes precedence over Base UI's.

export type * from '@base-ui/react/menu';
export {
  MenuArrowDataAttributes,
  MenuBackdropDataAttributes,
  MenuCheckboxItemDataAttributes,
  MenuCheckboxItemIndicatorDataAttributes,
  MenuItemDataAttributes,
  MenuLinkItemDataAttributes,
  MenuPopupDataAttributes,
  MenuPositionerCssVariables,
  MenuPositionerDataAttributes,
  MenuRadioItemDataAttributes,
  MenuRadioItemIndicatorDataAttributes,
  MenuTriggerDataAttributes,
  MenuViewportCssVariables,
  MenuViewportDataAttributes,
  MenuSeparatorDataAttributes,
  MenuSubmenuTriggerDataAttributes,
  MenuInputDataAttributes,
  MenuClearDataAttributes,
} from '@base-ui/react/menu';
