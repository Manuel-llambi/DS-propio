import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { XIcon } from 'lucide-react';
import { Button } from '../button/Button';
import { Input } from '../input/Input';
import { Drawer } from './Drawer';

const meta: Meta = { title: 'Components/Drawer' };
export default meta;

// The grabber and the header are parts of our own, `Drawer.Grabber` (ADR 0023) and
// `Drawer.Header` (ADR 0024). The fields are drawn in Figma but are no part of the module, so this
// story lays them out with tokens.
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
// The header gives what follows the texts no typography (ADR 0024, rule 3): the consumer sets it.
const count: CSSProperties = {
  color: 'var(--ds-color-text-muted)',
  fontSize: 'var(--ds-font-size-14)',
  fontWeight: 'var(--ds-font-weight-400)',
  lineHeight: 'var(--ds-line-height-20)',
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
            <Drawer.Header>
              <Drawer.Title>Edit details</Drawer.Title>
              <Drawer.Description>Changes save when you close.</Drawer.Description>
              <Drawer.Close render={<Button variant="ghost" size="sm" />} aria-label="Close">
                <XIcon aria-hidden />
              </Drawer.Close>
            </Drawer.Header>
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
            <Drawer.Grabber />
            <Drawer.Header>
              <Drawer.Title>Share file</Drawer.Title>
              <Drawer.Description>Anyone with the link can view.</Drawer.Description>
            </Drawer.Header>
            <Fields />
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  ),
};

// What follows the texts in the header sits at the end, centred on them (ADR 0024).
export const BottomWithTrailing: StoryObj = {
  render: () => (
    <Drawer.Root swipeDirection="down">
      <Drawer.Trigger render={<Button variant="outline" />}>See my buildings</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Viewport>
          <Drawer.Popup>
            <Drawer.Grabber />
            <Drawer.Header>
              <Drawer.Title>See my buildings</Drawer.Title>
              <span style={count}>1 building</span>
            </Drawer.Header>
            <Drawer.Content>
              <Drawer.Description>Atlas, 12 floors, owned by Jordan Diaz.</Drawer.Description>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  ),
};
