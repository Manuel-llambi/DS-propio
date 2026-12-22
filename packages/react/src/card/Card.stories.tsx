import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button/Button';
import { Card } from './Card';

const meta = {
  title: 'Components/Card',
  component: Card,
  args: { children: 'Card content' },
} satisfies Meta<typeof Card>;
export default meta;

type Story = StoryObj<typeof meta>;

// A surface with no behaviour: not interactive, so no hover, pressed or focus state (ADR 0020).
export const Outlined: Story = { args: { variant: 'outlined', tone: 'neutral' } };

// The tone only colours the border; the content says what it means (ADR 0020, rule 5).
export const OutlinedSuccess: Story = { args: { variant: 'outlined', tone: 'success' } };

// A shadow and no border; `tone` is ignored (ADR 0020, rule 12).
export const Elevated: Story = { args: { variant: 'elevated' } };

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--ds-spacing-12)' } as const;

export const WithContent: Story = {
  render: (args) => (
    <Card {...args} render={<article />}>
      <div style={stack}>
        <h3 style={{ margin: 0 }}>Drink water</h3>
        <p style={{ margin: 0 }}>Eight glasses a day.</p>
        <div>
          <Button size="sm">Mark as done</Button>
        </div>
      </div>
    </Card>
  ),
};
