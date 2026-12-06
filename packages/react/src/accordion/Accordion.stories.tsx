import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronDownIcon } from 'lucide-react';
import { Accordion } from './Accordion';

const meta: Meta = { title: 'Components/Accordion' };
export default meta;

const items = [
  {
    value: 'invite',
    title: 'How do I invite my team?',
    body: 'Open Settings, then Members, and send an invitation by email.',
  },
  {
    value: 'plan',
    title: 'Can I change my plan later?',
    body: 'Yes. Change it from Billing at any time.',
  },
  {
    value: 'data',
    title: 'Where is my data stored?',
    body: 'In the region you chose when the workspace was created.',
  },
];

export const Default: StoryObj = {
  render: () => (
    <Accordion.Root defaultValue={['invite']} style={{ width: 480 }}>
      {items.map((item) => (
        <Accordion.Item key={item.value} value={item.value}>
          <Accordion.Header>
            <Accordion.Trigger>
              {item.title}
              <ChevronDownIcon aria-hidden />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>{item.body}</Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  ),
};
