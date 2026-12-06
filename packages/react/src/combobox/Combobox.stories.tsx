import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react';
import { Combobox } from './Combobox';

const fruits = ['Apple', 'Banana', 'Bandicoot fruit', 'Cherry', 'Grape', 'Mango'];

const meta: Meta = { title: 'Components/Combobox' };
export default meta;

function Options() {
  return (
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={4}>
        <Combobox.Popup>
          <Combobox.Empty>No fruits match</Combobox.Empty>
          <Combobox.List>
            {(fruit: string) => (
              <Combobox.Item key={fruit} value={fruit}>
                <Combobox.ItemIndicator keepMounted>
                  <CheckIcon aria-hidden />
                </Combobox.ItemIndicator>
                {fruit}
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

function Actions() {
  return (
    <>
      <Combobox.Clear aria-label="Clear">
        <XIcon aria-hidden />
      </Combobox.Clear>
      <Combobox.Trigger aria-label="Open">
        <ChevronDownIcon aria-hidden />
      </Combobox.Trigger>
    </>
  );
}

export const Single: StoryObj = {
  render: () => (
    <Combobox.Root items={fruits}>
      <Combobox.InputGroup style={{ width: 280 }}>
        <Combobox.Input placeholder="Search fruits" aria-label="Fruit" />
        <Actions />
      </Combobox.InputGroup>
      <Options />
    </Combobox.Root>
  ),
};

export const Multiple: StoryObj = {
  render: () => (
    <Combobox.Root items={fruits} multiple defaultValue={['Apple', 'Cherry']}>
      <Combobox.InputGroup style={{ width: 280 }}>
        <Combobox.Chips>
          <Combobox.Value>
            {(values: string[]) => (
              <>
                {values.map((fruit) => (
                  <Combobox.Chip key={fruit}>
                    {fruit}
                    <Combobox.ChipRemove aria-label={`Remove ${fruit}`}>
                      <XIcon aria-hidden />
                    </Combobox.ChipRemove>
                  </Combobox.Chip>
                ))}
                <Combobox.Input aria-label="Fruits" />
              </>
            )}
          </Combobox.Value>
        </Combobox.Chips>
        <Actions />
      </Combobox.InputGroup>
      <Options />
    </Combobox.Root>
  ),
};

export const Disabled: StoryObj = {
  render: () => (
    <Combobox.Root items={fruits} disabled>
      <Combobox.InputGroup style={{ width: 280 }}>
        <Combobox.Input placeholder="Search fruits" aria-label="Fruit" />
        <Actions />
      </Combobox.InputGroup>
      <Options />
    </Combobox.Root>
  ),
};
