import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { XIcon } from 'lucide-react';
import { Button } from '../button/Button';
import { Input } from '../input/Input';
import { Drawer } from './Drawer';

const meta: Meta = { title: 'Components/Drawer' };
export default meta;

// The header, the fields and the bottom sheet's handle are drawn in Figma but are not Base UI parts,
// so this story lays them out with tokens.
const header: CSSProperties = { display: 'flex', justifyContent: 'space-between' };
const text: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-4)',
};
const field: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-6)',
};
const label: CSSProperties = {
  color: 'var(--ds-color-text-default)',
  fontSize: 'var(--ds-font-size-14)',
  fontWeight: 'var(--ds-font-weight-500)',
  lineHeight: 'var(--ds-line-height-20)',
};
const handle: CSSProperties = {
  width: 40,
  height: 4,
  borderRadius: 'var(--ds-radius-full)',
  background: 'var(--ds-color-border-strong)',
};

function Fields() {
  return (
    <Drawer.Content>
      <label style={field}>
        <span style={label}>Name</span>
        <Input defaultValue="Atlas" />
      </label>
      <label style={field}>
        <span style={label}>Owner</span>
        <Input defaultValue="Jordan Diaz" />
      </label>
    </Drawer.Content>
  );
}

export const Right: StoryObj = {
  render: () => (
    <Drawer.Root swipeDirection="right">
      <Drawer.Trigger render={<Button variant="outline" />}>Edit details</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Viewport>
          <Drawer.Popup>
            <div style={header}>
              <div style={text}>
                <Drawer.Title>Edit details</Drawer.Title>
                <Drawer.Description>Changes save when you close.</Drawer.Description>
              </div>
              <Drawer.Close render={<Button variant="ghost" size="sm" />} aria-label="Close">
                <XIcon aria-hidden />
              </Drawer.Close>
            </div>
            <Fields />
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  ),
};

export const Bottom: StoryObj = {
  render: () => (
    <Drawer.Root swipeDirection="down">
      <Drawer.Trigger render={<Button variant="outline" />}>Share file</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Viewport>
          <Drawer.Popup>
            <span style={handle} aria-hidden />
            <div style={text}>
              <Drawer.Title>Share file</Drawer.Title>
              <Drawer.Description>Anyone with the link can view.</Drawer.Description>
            </div>
            <Fields />
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  ),
};
