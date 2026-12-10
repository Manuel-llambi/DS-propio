// The Base UI Toast with our classes applied to the parts Figma draws. See ./Toast.parts.ts and
// ../../README.md.
import type { RootProps } from './Toast.parts';

export * as Toast from './Toast.parts';

export type ToastRootProps = RootProps;
export type ToastRootAppearance = NonNullable<RootProps['appearance']>;

// Base UI's other types; the local ToastRootProps above takes precedence over Base UI's.

export type * from '@base-ui/react/toast';
export {
  ToastViewportCssVariables,
  ToastViewportDataAttributes,
  ToastRootCssVariables,
  ToastRootDataAttributes,
  ToastContentDataAttributes,
  ToastDescriptionDataAttributes,
  ToastTitleDataAttributes,
  ToastCloseDataAttributes,
  ToastActionDataAttributes,
  ToastPositionerCssVariables,
  ToastPositionerDataAttributes,
  ToastArrowDataAttributes,
} from '@base-ui/react/toast';
