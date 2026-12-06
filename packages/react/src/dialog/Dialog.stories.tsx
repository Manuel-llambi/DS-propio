import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MailIcon, XIcon } from 'lucide-react';
import { Button } from '../button/Button';
import { Input } from '../input/Input';
import { Dialog, type DialogPopupSize } from './Dialog';

const meta: Meta = { title: 'Components/Dialog' };
export default meta;

// The header, body and footer are drawn in Figma but are not Base UI parts, so this story lays them
// out with tokens.
const header: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 'var(--ds-spacing-12)',
};
const text: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-8)',
};
const body: CSSProperties = {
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
const footer: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 'var(--ds-spacing-12)',
};

function InviteDialog({ size }: { size: DialogPopupSize }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button />}>Invite teammates</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size={size}>
            <div style={header}>
              <div style={text}>
                <Dialog.Title>Invite teammates</Dialog.Title>
                <Dialog.Description>
                  They get an email with a link to join this workspace. The link expires in 7 days.
                </Dialog.Description>
              </div>
              <Dialog.Close render={<Button variant="ghost" size="sm" />} aria-label="Close">
                <XIcon aria-hidden />
              </Dialog.Close>
            </div>
            <label style={body}>
              <span style={label}>Email addresses</span>
              <Input leadingIcon={<MailIcon />} placeholder="name@company.com" />
            </label>
            <div style={footer}>
              <Dialog.Close render={<Button variant="outline" />}>Cancel</Dialog.Close>
              <Button>Send invites</Button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const Small: StoryObj = { render: () => <InviteDialog size="sm" /> };

export const Medium: StoryObj = { render: () => <InviteDialog size="md" /> };
