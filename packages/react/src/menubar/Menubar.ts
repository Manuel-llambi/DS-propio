// The Base UI Menubar with our class applied and nothing else changed. Its triggers are Menu's; the
// bar styles them (./Menubar.module.css). See ../../README.md.
import {
  Menubar as BaseMenubar,
  type MenubarProps,
  type MenubarState,
} from '@base-ui/react/menubar';
import { withClassName } from '../internal/withClassName';
import styles from './Menubar.module.css';

export const Menubar = withClassName(BaseMenubar, styles.root);

// The type namespace Base UI merges onto its export (`Menubar.Props`, `Menubar.State`), restated.
export namespace Menubar {
  export type State = MenubarState;
  export type Props = MenubarProps;
}

export type { MenubarProps, MenubarState } from '@base-ui/react/menubar';
export { MenubarDataAttributes } from '@base-ui/react/menubar';
