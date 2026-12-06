import type { Meta, StoryObj } from '@storybook/react-vite';
import { SearchIcon } from 'lucide-react';
import { Autocomplete } from './Autocomplete';

const cities = ['New York', 'New York Mills', 'New Year Island', 'Newark', 'Newcastle'];

const meta: Meta = { title: 'Components/Autocomplete' };
export default meta;

function CityAutocomplete({ disabled = false }: { disabled?: boolean }) {
  return (
    <Autocomplete.Root items={cities} disabled={disabled}>
      <Autocomplete.InputGroup style={{ width: 280 }}>
        <SearchIcon aria-hidden />
        <Autocomplete.Input placeholder="Search cities" aria-label="City" />
      </Autocomplete.InputGroup>
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4}>
          <Autocomplete.Popup>
            <Autocomplete.Empty>No matches</Autocomplete.Empty>
            <Autocomplete.List>
              {(city: string) => (
                <Autocomplete.Item key={city} value={city}>
                  {city}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}

export const Default: StoryObj = { render: () => <CityAutocomplete /> };

export const Disabled: StoryObj = { render: () => <CityAutocomplete disabled /> };
