import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  MailIcon,
  ScissorsIcon,
  Trash2Icon,
} from 'lucide-react';
import { Button } from '../button/Button';
import { Menu } from './Menu';

const meta: Meta = { title: 'Components/Menu', excludeStories: ['MenuItems'] };
export default meta;

// The keyboard shortcut is not a Base UI part; Figma draws it 12/16 in `text.subtle`, at the end.
const shortcut = {
  marginLeft: 'auto',
  color: 'var(--ds-color-text-subtle)',
  fontSize: 'var(--ds-font-size-12)',
  lineHeight: 'var(--ds-line-height-16)',
};
// Figma draws the radio indicator as a dot in `text.default`; the dot has no token for its size.
const dot = {
  width: 6,
  height: 6,
  borderRadius: 'var(--ds-radius-full)',
  background: 'currentColor',
};

// Shared with the ContextMenu story: the same popup Figma composes on both pages.
export function MenuItems() {
  return (
    <>
      <Menu.Item>
        <CopyIcon aria-hidden />
        Copy
        <span style={shortcut}>⌘C</span>
      </Menu.Item>
      <Menu.Item>
        <ScissorsIcon aria-hidden />
        Cut
        <span style={shortcut}>⌘X</span>
      </Menu.Item>
      <Menu.SubmenuRoot>
        <Menu.SubmenuTrigger>
          <MailIcon aria-hidden />
          Share
          <ChevronRightIcon aria-hidden />
        </Menu.SubmenuTrigger>
        <Menu.Portal>
          <Menu.Positioner>
            <Menu.Popup>
              <Menu.Item>Email</Menu.Item>
              <Menu.Item>Message</Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.SubmenuRoot>
      <Menu.Separator />
      <Menu.Group>
        <Menu.GroupLabel>View</Menu.GroupLabel>
        <Menu.CheckboxItem defaultChecked>
          <Menu.CheckboxItemIndicator keepMounted>
            <CheckIcon aria-hidden />
          </Menu.CheckboxItemIndicator>
          Show grid
        </Menu.CheckboxItem>
        <Menu.RadioGroup defaultValue="compact">
          <Menu.RadioItem value="compact">
            <Menu.RadioItemIndicator keepMounted>
              <span style={dot} />
            </Menu.RadioItemIndicator>
            Compact
          </Menu.RadioItem>
        </Menu.RadioGroup>
      </Menu.Group>
      <Menu.Separator />
      <Menu.Item variant="danger">
        <Trash2Icon aria-hidden />
        Delete
      </Menu.Item>
    </>
  );
}

export const Default: StoryObj = {
  render: () => (
    <Menu.Root>
      <Menu.Trigger render={<Button variant="outline" />}>Open menu</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="start">
          <Menu.Popup style={{ width: 228 }}>
            <MenuItems />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  ),
};
