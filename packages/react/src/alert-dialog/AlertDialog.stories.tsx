import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { TriangleAlertIcon } from 'lucide-react';
import { Button } from '../button/Button';
import { AlertDialog } from './AlertDialog';

const meta: Meta = { title: 'Components/AlertDialog' };
export default meta;

// The header, icon badge and footer are drawn in Figma but are not Base UI parts. The library does
// not style them yet (see ../../README.md), so this story lays them out with tokens.
const header: CSSProperties = { display: 'flex', gap: 'var(--ds-spacing-16)' };
const text: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-8)',
};
const badge: CSSProperties = {
  display: 'flex',
  flexShrink: 0,
  alignItems: 'center',
  justifyContent: 'center',
  width: 'var(--ds-size-40)',
  height: 'var(--ds-size-40)',
  borderRadius: 'var(--ds-radius-full)',
  backgroundColor: 'var(--ds-color-danger-subtle)',
  color: 'var(--ds-color-danger-text)',
};
const footer: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 'var(--ds-spacing-12)',
};

export const Default: StoryObj = {
  render: () => (
    <AlertDialog.Root>
      <AlertDialog.Trigger render={<Button variant="danger" />}>Delete project</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Viewport>
          <AlertDialog.Popup style={{ width: 420 }}>
            <div style={header}>
              <span style={badge} aria-hidden>
                <TriangleAlertIcon size={20} />
              </span>
              <div style={text}>
                <AlertDialog.Title>Delete project?</AlertDialog.Title>
                <AlertDialog.Description>
                  This removes &quot;Atlas&quot; and its 24 files for everyone. You cannot undo
                  this.
                </AlertDialog.Description>
              </div>
            </div>
            <div style={footer}>
              <AlertDialog.Close render={<Button variant="outline" />}>Cancel</AlertDialog.Close>
              <AlertDialog.Close render={<Button variant="danger" />}>
                Delete project
              </AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  ),
};
