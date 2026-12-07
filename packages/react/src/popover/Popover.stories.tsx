import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { XIcon } from 'lucide-react';
import { Button } from '../button/Button';
import { Input } from '../input/Input';
import { Popover } from './Popover';

const meta: Meta = { title: 'Components/Popover' };
export default meta;

// The header and the field row are drawn in Figma but are not Base UI parts, so this story lays them
// out with tokens.
const header: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
};
const text: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-4)',
};
const fields: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-12)',
};

// Figma's "Anchored to a trigger": an outline Button opens the popup `spacing.4` below it, with the
// arrow pointing at the trigger.
export const Default: StoryObj = {
  render: () => (
    <Popover.Root>
      <Popover.Trigger render={<Button variant="outline" />}>Dimensions</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={4}>
          <Popover.Popup>
            <Popover.Arrow />
            <div style={header}>
              <div style={text}>
                <Popover.Title>Dimensions</Popover.Title>
                <Popover.Description>Set the size of the layer.</Popover.Description>
              </div>
              <Popover.Close render={<Button variant="ghost" size="sm" />} aria-label="Close">
                <XIcon aria-hidden />
              </Popover.Close>
            </div>
            <div style={fields}>
              <Input aria-label="Width" defaultValue="1200" />
              <Input aria-label="Height" defaultValue="800" />
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  ),
};
