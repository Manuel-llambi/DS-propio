import type { Meta, StoryObj } from '@storybook/react-vite';
import { UserIcon } from 'lucide-react';
import { Avatar, type AvatarSize } from './Avatar';

const sizes: AvatarSize[] = ['24', '32', '40', '48', '64'];

const meta: Meta = { title: 'Components/Avatar' };
export default meta;

const row = { display: 'flex', alignItems: 'center', gap: 'var(--ds-spacing-12)' };

export const Initials: StoryObj = {
  render: () => (
    <div style={row}>
      {sizes.map((size) => (
        <Avatar.Root key={size} size={size}>
          <Avatar.Fallback>JD</Avatar.Fallback>
        </Avatar.Root>
      ))}
    </div>
  ),
};

export const Icon: StoryObj = {
  render: () => (
    <div style={row}>
      {sizes.map((size) => (
        <Avatar.Root key={size} size={size}>
          <Avatar.Fallback>
            <UserIcon aria-hidden />
          </Avatar.Fallback>
        </Avatar.Root>
      ))}
    </div>
  ),
};
