import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronRightIcon } from 'lucide-react';
import { Collapsible } from './Collapsible';

const meta: Meta = { title: 'Components/Collapsible' };
export default meta;

function AdvancedSettings({ defaultOpen = false }: { defaultOpen?: boolean }) {
  return (
    <Collapsible.Root defaultOpen={defaultOpen} style={{ width: 360 }}>
      <Collapsible.Trigger>
        <ChevronRightIcon aria-hidden />
        Advanced settings
      </Collapsible.Trigger>
      <Collapsible.Panel>
        <span>Request timeout: 30 s</span>
        <span>Retries: 3</span>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

export const Closed: StoryObj = { render: () => <AdvancedSettings /> };

export const Open: StoryObj = { render: () => <AdvancedSettings defaultOpen /> };
