import type { Meta, StoryObj } from '@storybook/react-vite';
import { BuildingIcon, CheckIcon } from 'lucide-react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Checkbox } from '../checkbox/Checkbox';
import { Progress } from '../progress/Progress';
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

// The parts (ADR 0020, rule 15): a header with the title and the description, the content as
// direct children, and a footer aligned to the end. The title is a heading because it asks for one.
export const WithParts: Story = {
  render: (args) => (
    <Card {...args} render={<article />}>
      <Card.Header>
        <Card.Title render={<h3 />}>Drink water</Card.Title>
        <Card.Description>Eight glasses a day.</Card.Description>
      </Card.Header>
      <p style={{ margin: 0 }}>Content goes between the header and the footer.</p>
      <Card.Footer>
        <Button size="sm">Mark as done</Button>
      </Card.Footer>
    </Card>
  ),
};

// The habit card of the reference `Card exploracion (Version final)` (node 143:603), composed by
// the consumer from system components: a checkbox before the texts, a badge after them, a progress
// bar as content and a ghost button in the footer. The card knows none of them (ADR 0020, rule 17),
// and `tone="success"` is not the only sign of "done": the checkbox and the text say it too.
export const HabitLike: Story = {
  render: (args) => (
    <Card {...args} tone="success" render={<article />}>
      <Card.Header>
        <Checkbox.Root defaultChecked aria-label="Done">
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        <Card.Title render={<h3 />}>Morning walk</Card.Title>
        <Card.Description>Done today</Card.Description>
        <Badge icon={<BuildingIcon />}>Floor 3</Badge>
      </Card.Header>
      <Progress.Root value={60}>
        <Progress.Label>Day 6 of 10</Progress.Label>
        <Progress.Value />
        <Progress.Track>
          <Progress.Indicator />
        </Progress.Track>
      </Progress.Root>
      <Card.Footer>
        <Button variant="ghost" size="sm">
          See details
        </Button>
      </Card.Footer>
    </Card>
  ),
};
