import type { Meta, StoryObj } from '@storybook/react-vite';
import { MenuItems } from '../menu/Menu.stories';
import { ContextMenu } from './ContextMenu';

const meta: Meta = { title: 'Components/ContextMenu' };
export default meta;

// Figma's page draws the trigger as a dashed area; it reads as a sample, so the story draws it.
const area = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 520,
  height: 300,
  border: 'var(--ds-border-width-1) dashed var(--ds-color-border-strong)',
  borderRadius: 'var(--ds-radius-12)',
  background: 'var(--ds-color-bg-subtle)',
  color: 'var(--ds-color-text-muted)',
  fontFamily: 'var(--ds-font-family-sans)',
  fontSize: 'var(--ds-font-size-14)',
  lineHeight: 'var(--ds-line-height-20)',
};

export const Default: StoryObj = {
  render: () => (
    <ContextMenu.Root>
      <ContextMenu.Trigger style={area}>Right-click anywhere in this area</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup style={{ width: 228 }}>
            <MenuItems />
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  ),
};
