// The Base UI Drawer with our classes applied to the parts Figma draws, plus two parts of our own,
// `Grabber` (ADR 0023) and `Header` (ADR 0024). See ./Drawer.parts.ts and ../../README.md.
export * as Drawer from './Drawer.parts';

export type * from '@base-ui/react/drawer';
export {
  DrawerBackdropCssVariables,
  DrawerBackdropDataAttributes,
  DrawerPopupCssVariables,
  DrawerPopupDataAttributes,
  DrawerSwipeAreaDataAttributes,
  DrawerViewportCssVariables,
  DrawerViewportDataAttributes,
  DrawerTriggerDataAttributes,
  DrawerCloseDataAttributes,
} from '@base-ui/react/drawer';
