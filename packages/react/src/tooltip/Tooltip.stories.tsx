import type { Meta, StoryObj } from '@storybook/react-vite';
import { LinkIcon } from 'lucide-react';
import { Button } from '../button/Button';
import { Tooltip } from './Tooltip';

const meta: Meta = { title: 'Components/Tooltip' };
export default meta;

type Side = 'top' | 'bottom';

// Figma's Side axis: Top above the trigger, Bottom below it. Figma does not draw the distance to the
// trigger; `sideOffset` here is unmeasured.
function CopyLink({ side }: { side: Side }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<Button variant="outline" size="sm" />} aria-label="Copy link">
        <LinkIcon aria-hidden />
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side={side} sideOffset={8}>
          <Tooltip.Popup>
            <Tooltip.Arrow />
            Copy link
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export const Top: StoryObj = {
  render: () => (
    <Tooltip.Provider>
      <CopyLink side="top" />
    </Tooltip.Provider>
  ),
};

export const Bottom: StoryObj = {
  render: () => (
    <Tooltip.Provider>
      <CopyLink side="bottom" />
    </Tooltip.Provider>
  ),
};
