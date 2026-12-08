import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { Select } from './Select';

const groups = [
  { label: 'Fruits', items: ['Apple', 'Banana', 'Cherry'] },
  { label: 'Vegetables', items: ['Carrot'] },
];
const items = groups.flatMap((group) => group.items.map((item) => ({ label: item, value: item })));

const meta: Meta = { title: 'Components/Select' };
export default meta;

// Figma draws the trigger 224 wide; the width is unbound, so the story sets it.
const trigger = { width: 224 };
const row = { display: 'flex', alignItems: 'flex-start', gap: 'var(--ds-spacing-24)' };

const select = (props: { defaultValue?: string; disabled?: boolean }) => (
  <Select.Root items={items} {...props}>
    <Select.Trigger style={trigger} aria-label="Fruit">
      <Select.Value placeholder="Select a fruit" />
      <Select.Icon>
        <ChevronDownIcon aria-hidden />
      </Select.Icon>
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner sideOffset={4} alignItemWithTrigger={false}>
        <Select.Popup>
          <Select.List>
            {groups.map((group, index) => (
              <Select.Group key={group.label}>
                {index > 0 && <Select.Separator />}
                <Select.GroupLabel>{group.label}</Select.GroupLabel>
                {group.items.map((item) => (
                  <Select.Item key={item} value={item} disabled={item === 'Cherry'}>
                    <Select.ItemIndicator keepMounted>
                      <CheckIcon aria-hidden />
                    </Select.ItemIndicator>
                    <Select.ItemText>{item}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Group>
            ))}
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
);

// Figma's Placeholder, Filled and Disabled cells; Open is the trigger with its popup showing.
export const Default: StoryObj = {
  render: () => (
    <div style={row}>
      {select({})}
      {select({ defaultValue: 'Apple' })}
      {select({ defaultValue: 'Apple', disabled: true })}
    </div>
  ),
};
