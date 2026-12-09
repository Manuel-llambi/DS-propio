# Inventory: what the DS offers

Build the inventory fresh on every run; the DS changes between reports.

## Figma side

Run through `figma_execute`. It returns names only, never node dumps.

```js
await figma.loadAllPagesAsync();
const pageOf = (n) => {
  while (n.type !== 'PAGE') n = n.parent;
  return n.name.trim();
};
const sets = figma.root
  .findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] })
  .filter((n) => !(n.type === 'COMPONENT' && n.parent.type === 'COMPONENT_SET'))
  .map((n) => ({
    id: n.id,
    name: n.name,
    page: pageOf(n),
    axes:
      n.type === 'COMPONENT_SET'
        ? Object.fromEntries(
            Object.entries(n.componentPropertyDefinitions).map(([k, d]) => [
              k.split('#')[0],
              d.type === 'VARIANT' ? d.variantOptions : d.type,
            ]),
          )
        : {},
  }));
return sets;
```

Skip sets on documentation pages (Foundations, reports) and internal parts whose name contains a dot
(`Checkbox.Root`): they are pieces of a component, not something a screen uses directly.

## Code side

- Exported entries: `packages/react/src/index.ts`.
- Props and their allowed values: `packages/react/prop-catalogue.json`.

## Joining the two

A Figma set and a code entry are the same component when their names match after removing spaces
and case (`Number Field` ⇄ `NumberField`). Sets named after a part or a state of a component
(`Select trigger`, `Select popup`, `Combobox input`) belong to that component.

| Found in       | Counts as                                           |
| -------------- | --------------------------------------------------- |
| Figma and code | Available: can be 🟢                                |
| Figma only     | At best 🟠, note "existe en Figma, falta en código" |
| Code only      | At best 🟠, note "existe en código, falta en Figma" |

## Matching an element to a component

Match on purpose, not looks: a "date selector" is not an `Input` because it is a box with text. When a
component covers the purpose but not the variant the image shows (a larger button, a pill-shaped input),
it is 🟠 with the missing value named. When only a generic container would do (a card built from a
plain frame), it is 🔴 for the component the screen actually needs.
