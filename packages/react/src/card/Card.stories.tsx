import type { Meta, StoryObj } from '@storybook/react-vite';
import { BuildingIcon, CheckIcon } from 'lucide-react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Checkbox } from '../checkbox/Checkbox';
import { Card } from './Card';

// The same matrix as the Figma component set (`.figma/maps/components.json` → Card): three
// variants, every part shown. The leading checkbox, the trailing badge, the content and the footer
// button mirror the Figma instance-swap defaults; they are examples composed by the consumer, not
// part of the card's API (ADR 0020, rule 17). The card is not interactive, so it has no hover,
// pressed or focus state.
const meta = {
  title: 'Components/Card',
  component: Card,
  render: (args) => (
    <Card {...args} render={<article />}>
      <Card.Header>
        <Checkbox.Root size="lg" aria-label="Done">
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        <Card.Title render={<h3 />}>Card title</Card.Title>
        <Card.Description>Card description</Card.Description>
        <Badge icon={<BuildingIcon />}>Badge</Badge>
      </Card.Header>
      <p style={{ margin: 0 }}>Consumer content</p>
      <Card.Footer>
        <Button variant="ghost" size="sm">
          Action
        </Button>
      </Card.Footer>
    </Card>
  ),
} satisfies Meta<typeof Card>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Outlined: Story = { args: { variant: 'outlined', tone: 'neutral' } };

// The tone only colours the border; the content says what it means (ADR 0020, rule 5).
export const OutlinedSuccess: Story = { args: { variant: 'outlined', tone: 'success' } };

// A shadow and no border; `tone` is ignored (ADR 0020, rule 12).
export const Elevated: Story = { args: { variant: 'elevated' } };
