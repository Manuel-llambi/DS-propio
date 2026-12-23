import type { Meta, StoryObj } from '@storybook/react-vite';
import { BuildingIcon } from 'lucide-react';
import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { children: 'Floor 3' },
  argTypes: { icon: { control: false } },
} satisfies Meta<typeof Badge>;
export default meta;

type Story = StoryObj<typeof meta>;

// Not interactive, so no hover, pressed or focus state; one appearance only (ADR 0022).
export const Default: Story = {};

// The icon is decorative: the text says what the badge means (ADR 0022, rule 5).
export const WithIcon: Story = { args: { icon: <BuildingIcon /> } };
