import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  MapPinIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import { Button } from '../button/Button';
import { Toast } from './Toast';

const meta: Meta = { title: 'Components/Toast' };
export default meta;

// Figma's Type axis: the type picks the leading icon, and the stylesheet colours it from `data-type`.
const icons = {
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleXIcon,
} as const;

// The four toasts Figma draws; Danger carries an action.
const examples = [
  { label: 'Neutral', title: 'Changes saved', description: 'Your profile is up to date.' },
  {
    label: 'Success',
    type: 'success',
    title: 'Invite sent',
    description: 'Jane will get an email shortly.',
  },
  {
    label: 'Warning',
    type: 'warning',
    title: 'Storage almost full',
    description: 'You have used 90% of 5 GB.',
  },
  {
    label: 'Danger',
    type: 'danger',
    title: 'Upload failed',
    description: 'The file is larger than 25 MB.',
    actionProps: { children: 'Try again' },
  },
];

const buttons: CSSProperties = {
  display: 'flex',
  gap: 'var(--ds-spacing-8)',
};

function ToastButtons() {
  const toastManager = Toast.useToastManager();
  return (
    <div style={buttons}>
      {examples.map(({ label, ...toast }) => (
        <Button key={label} variant="outline" onClick={() => toastManager.add(toast)}>
          {label}
        </Button>
      ))}
    </div>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => {
    const Icon = icons[toast.type as keyof typeof icons] ?? InfoIcon;
    return (
      <Toast.Root key={toast.id} toast={toast}>
        <Icon aria-hidden />
        <Toast.Content>
          <Toast.Title />
          <Toast.Description />
          <Toast.Action render={<Button variant="outline" size="sm" />} />
        </Toast.Content>
        <Toast.Close render={<Button variant="ghost" size="sm" />} aria-label="Dismiss">
          <XIcon aria-hidden />
        </Toast.Close>
      </Toast.Root>
    );
  });
}

export const Types: StoryObj = {
  render: () => (
    <Toast.Provider>
      <ToastButtons />
      <Toast.Portal>
        <Toast.Viewport>
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  ),
};

// The persistent bottom card (Figma exploration, `Type=Neutral, Appearance=Card`). `timeout: 0` is
// Base UI's per-toast option: the toast stays until it is dismissed (or swiped away).
const cards = [
  { label: 'Card', title: 'Choose a plot to build your habit', timeout: 0 },
  {
    label: 'Card with buttons',
    title: 'Choose a plot to build your habit',
    timeout: 0,
    actionProps: { children: 'Choose plot' },
  },
];

function CardButtons() {
  const toastManager = Toast.useToastManager();
  return (
    <div style={buttons}>
      {cards.map(({ label, ...toast }) => (
        <Button key={label} variant="outline" onClick={() => toastManager.add(toast)}>
          {label}
        </Button>
      ))}
    </div>
  );
}

// No × close: the card is dismissed by its Cancel button. Close and Action are direct children of
// Root, after Content, so the stylesheet wraps them onto a row of two equal buttons.
function CardList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} appearance="card">
      <MapPinIcon aria-hidden />
      <Toast.Content>
        <Toast.Title />
        <Toast.Description />
      </Toast.Content>
      {toast.actionProps ? (
        <>
          <Toast.Close render={<Button variant="outline" size="lg" />}>Cancel</Toast.Close>
          <Toast.Action render={<Button variant="primary" size="lg" />} />
        </>
      ) : null}
    </Toast.Root>
  ));
}

export const Card: StoryObj = {
  render: () => (
    <Toast.Provider>
      <CardButtons />
      <Toast.Portal>
        <Toast.Viewport>
          <CardList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  ),
};
