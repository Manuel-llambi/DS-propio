import type { Meta, StoryObj } from '@storybook/react-vite';
import { Menu } from '../menu/Menu';
import { MenuItems } from '../menu/Menu.stories';
import { Menubar } from './Menubar';

const meta: Meta = { title: 'Components/Menubar' };
export default meta;

const menus = ['File', 'Edit', 'View', 'Help'];

export const Default: StoryObj = {
  render: () => (
    <Menubar>
      {menus.map((label) => (
        <Menu.Root key={label}>
          <Menu.Trigger>{label}</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={8} align="start">
              <Menu.Popup style={{ width: 228 }}>
                <MenuItems />
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ))}
    </Menubar>
  ),
};
