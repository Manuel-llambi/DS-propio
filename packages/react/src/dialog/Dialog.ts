// The Base UI Dialog with our classes applied to the parts Figma draws. See ./Dialog.parts.ts and
// ../../README.md.
import type { PopupProps } from './Dialog.parts';

export * as Dialog from './Dialog.parts';

export type DialogPopupProps = PopupProps;
export type DialogPopupSize = NonNullable<PopupProps['size']>;

// Base UI's other types; the local DialogPopupProps above takes precedence over Base UI's.

export type * from '@base-ui/react/dialog';
export {
  DialogBackdropDataAttributes,
  DialogCloseDataAttributes,
  DialogPopupCssVariables,
  DialogPopupDataAttributes,
  DialogViewportDataAttributes,
  DialogTriggerDataAttributes,
} from '@base-ui/react/dialog';
