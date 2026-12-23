# @ds/react

The React component library. Every Base UI component is re-exported here, and every component module
is styled with a CSS Module (42 of them; the four utilities have no styles). The API is Base UI's
except for the props of our own listed under [Props of our own](#props-of-our-own) — `Button`'s
`variant` and `size`, `Input`'s `leadingIcon`, `Toast.Root`'s `appearance` among them. Four modules
are not a Base UI re-export at all: `TextArea`, because Base UI has no multi-line component, is a
native `<textarea>` wired to `Field`
([ADR 0012](../../docs/ADR/0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md));
`CheckboxChip`, because Base UI has no chip, is Base UI's `Checkbox` inside a pill-shaped
`<label>`
([ADR 0019](../../docs/ADR/0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md));
`Card`, because Base UI has no card, is a plain surface with no Base UI component underneath,
rendered through `useRender`
([ADR 0020](../../docs/ADR/0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md));
and `Badge`, because Base UI has no badge, is a non-interactive pill rendered through `useRender`
the same way
([ADR 0022](../../docs/ADR/0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md)).

## What is decided

| Fact                                                                 | Where it is recorded                                                                                                     |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Behaviour comes from `@base-ui/react`, re-exported unchanged         | [ADR 0003](../../docs/ADR/0003-the-library-re-exports-base-ui-entry-points-unchanged.md)                                 |
| Styles are CSS Modules beside the component                          | [ADR 0004](../../docs/ADR/0004-component-styles-are-written-as-css-modules.md)                                           |
| A stylesheet reads tokens as `var(--ds-…)` and holds no other value  | [ADR 0009](../../docs/ADR/0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md) |
| `Button`'s `variant` and `size`, rendered as `data-ds-*` attributes  | [ADR 0011](../../docs/ADR/0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)                         |
| `Input`'s `leadingIcon`, rendered as `data-ds-icon`                  | [Props of our own](#props-of-our-own), under ADR 0003 rule 5                                                             |
| Icons are Lucide, imported from `lucide-react`                       | [ADR 0010](../../docs/ADR/0010-icons-come-from-lucide.md)                                                                |
| One folder per component, named after its Base UI entry point        | [ADR 0005](../../docs/ADR/0005-one-folder-per-component-named-after-its-base-ui-entry-point.md)                          |
| `TextArea`: a native `<textarea>` over `Field.Control`, no own props | [ADR 0012](../../docs/ADR/0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md)                   |
| `CheckboxChip`: Base UI `Checkbox` in a `<label>` pill, no own props | [ADR 0019](../../docs/ADR/0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)     |
| `Card`: a surface over `useRender`, with `variant`, `tone` and parts | [ADR 0020](../../docs/ADR/0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md)                      |
| `Badge`: a non-interactive pill over `useRender`, with `icon`        | [ADR 0022](../../docs/ADR/0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md)               |
| `Drawer.Grabber`: a decorative part of our own, bottom side only     | [ADR 0023](../../docs/ADR/0023-the-drawer-grabber-is-a-decorative-part-of-our-own-for-the-bottom-side.md)                |
| `Drawer.Header`: a part of our own, the texts and a trailing slot    | [ADR 0024](../../docs/ADR/0024-the-drawer-header-is-a-part-of-our-own-with-a-trailing-slot.md)                           |
| React 18 and 19 are supported as peers                               | `package.json` → `peerDependencies`                                                                                      |
| The package scope and the CSS / data-attribute prefixes              | `/ds.config.json` — never hard-code                                                                                      |
| Stories sit beside their component                                   | `apps/storybook/README.md`                                                                                               |
| The prop surface is a generated catalogue, checked in CI             | [ADR 0006](../../docs/ADR/0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md)                               |
| Each style is extracted from its CSS Module to a generated contract  | [ADR 0014](../../docs/ADR/0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)         |

## What is here

```
src/<entry>/<Name>.ts            re-exports @base-ui/react/<entry>
src/<entry>/<Name>.parts.ts      STYLED MODULES ONLY, when the export is a namespace of parts
src/<entry>/<Name>.module.css    STYLED MODULES ONLY: the stylesheet
src/<entry>/<Name>.stories.tsx   the component assembled with placeholder content
src/<entry>/<Name>.test.tsx      ONLY modules with props or parts of our own, TextArea and CheckboxChip: what the component writes onto the element
src/internal/withClassName.tsx   gives a Base UI part a class and changes nothing else about it
src/css-modules.d.ts             the type of a `*.module.css` import
src/<entry>/<Name>.props.json    GENERATED: every component and part of the module, with its props
prop-catalogue.json              GENERATED: the index — which components take each prop
src/<entry>/<Name>.style.json    GENERATED: the style of the module's CSS Module, as cells another platform reads
src/index.ts                     the barrel: one line per module
```

42 components and 4 utilities (`CSPProvider`, `DirectionProvider`, `mergeProps`, `useRender`). The
utilities have no story.

### Modules

| Folder                | Main export         | Story | Styled |
| --------------------- | ------------------- | ----- | ------ |
| `accordion/`          | `Accordion`         | yes   | yes    |
| `alert-dialog/`       | `AlertDialog`       | yes   | yes    |
| `autocomplete/`       | `Autocomplete`      | yes   | yes    |
| `avatar/`             | `Avatar`            | yes   | yes    |
| `badge/`              | `Badge`             | yes   | yes    |
| `button/`             | `Button`            | yes   | yes    |
| `card/`               | `Card`              | yes   | yes    |
| `checkbox/`           | `Checkbox`          | yes   | yes    |
| `checkbox-chip/`      | `CheckboxChip`      | yes   | yes    |
| `checkbox-group/`     | `CheckboxGroup`     | yes   | yes    |
| `collapsible/`        | `Collapsible`       | yes   | yes    |
| `combobox/`           | `Combobox`          | yes   | yes    |
| `context-menu/`       | `ContextMenu`       | yes   | yes    |
| `csp-provider/`       | `CSPProvider`       | no    | no     |
| `dialog/`             | `Dialog`            | yes   | yes    |
| `direction-provider/` | `DirectionProvider` | no    | no     |
| `drawer/`             | `Drawer`            | yes   | yes    |
| `field/`              | `Field`             | yes   | yes    |
| `fieldset/`           | `Fieldset`          | yes   | yes    |
| `form/`               | `Form`              | yes   | yes    |
| `input/`              | `Input`             | yes   | yes    |
| `menu/`               | `Menu`              | yes   | yes    |
| `menubar/`            | `Menubar`           | yes   | yes    |
| `merge-props/`        | `mergeProps`        | no    | no     |
| `meter/`              | `Meter`             | yes   | yes    |
| `navigation-menu/`    | `NavigationMenu`    | yes   | yes    |
| `number-field/`       | `NumberField`       | yes   | yes    |
| `otp-field/`          | `OTPField`          | yes   | yes    |
| `popover/`            | `Popover`           | yes   | yes    |
| `preview-card/`       | `PreviewCard`       | yes   | yes    |
| `progress/`           | `Progress`          | yes   | yes    |
| `radio/`              | `Radio`             | yes   | yes    |
| `radio-group/`        | `RadioGroup`        | yes   | yes    |
| `scroll-area/`        | `ScrollArea`        | yes   | yes    |
| `select/`             | `Select`            | yes   | yes    |
| `separator/`          | `Separator`         | yes   | yes    |
| `slider/`             | `Slider`            | yes   | yes    |
| `switch/`             | `Switch`            | yes   | yes    |
| `tabs/`               | `Tabs`              | yes   | yes    |
| `text-area/`          | `TextArea`          | yes   | yes    |
| `toast/`              | `Toast`             | yes   | yes    |
| `toggle/`             | `Toggle`            | yes   | yes    |
| `toggle-group/`       | `ToggleGroup`       | yes   | yes    |
| `toolbar/`            | `Toolbar`           | yes   | yes    |
| `tooltip/`            | `Tooltip`           | yes   | yes    |
| `use-render/`         | `useRender`         | no    | no     |

Usage, parts and props are Base UI's, except `text-area/`, `checkbox-chip/`, `card/` and `badge/`,
which have no Base UI entry point: each folder is its main export in kebab-case (ADR 0012, rule 2;
ADR 0019, rule 1; ADR 0020, rule 1; ADR 0022, rule 1), and `Drawer.Grabber` and `Drawer.Header`, parts of our
own in a Base UI module (ADR 0023, ADR 0024; see [The Drawer](#the-drawer)). The reference for a module is the page of the same name in
the documentation bundled with the dependency, under `docs/react/components/` in the installed
`@base-ui/react` package.

### The prop catalogue

`<Name>.props.json` and `prop-catalogue.json` are written by `pnpm prop-catalogue` from the types
the barrel exports: for each prop its type, its documented default (`null` when none is documented),
whether it is required, and its `origin` — `"ds"` when a file of this package declares it,
`"base-ui"` when `@base-ui/react` does (ADR 0006, rule 6). Start at the index to find where a prop is used, then open one
module's file. Never edit them by hand.

`pnpm prop-catalogue:check` fails when they no longer match the types — after an upgrade of
`@base-ui/react` or `typescript`, or an edit to a module. If the change is intended, regenerate and
commit the result with it.

### The style contract

`<Name>.style.json` is written by `pnpm style-contract` from `<Name>.module.css`, beside it
([ADR 0014](../../docs/ADR/0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)).
It is for another platform — the Flutter widgets — to read which token goes on which part, variant
and state without interpreting CSS. The CSS Module stays the source: never edit the contract by
hand, and nothing generates CSS from it.

It is a list of **cells**, one per selector of every rule that sets a visual property:

- `part` — the class; `slot` — `icon` (`> svg`), `trigger` (`> button`), `placeholder`, `after`,
  or `children` minus `except`; `within` — an ancestor part other than `root`.
- `when` — the variant axes (`data-ds-*`), `state` / `exceptState` (Base UI attributes and
  pseudo-classes), `slotState`, `withinState`, `childState` / `exceptChildState` (`:has(…)`),
  `contains`, and `pointerOnly` (`@media (hover: hover)`) and `reducedMotion`.
- `order` and `specificity` — so a reader can reproduce the cascade when two cells set the same
  property.
- `props` — visual properties only, each value tagged: `token` (its path, `color.brand.default`),
  `keyword`, `runtime` (a Base UI variable such as `--anchor-width`), `literal`, or a named
  `shape` (`inset-ring`, `multiply`).

Layout (display, flex, grid, position, transform…) is left out; a rule with nothing visual is
skipped. The full vocabulary is the header of [`scripts/style-contract.mjs`](../../scripts/style-contract.mjs),
and the shape is [`scripts/style-contract.schema.json`](../../scripts/style-contract.schema.json). A
selector outside the vocabulary fails the run, naming the file, line and selector: write the CSS in
a form it reads, or widen the vocabulary in the same change.

`pnpm style-contract:check` fails when a contract no longer matches its CSS Module. After a style
change, run `pnpm style-contract` and commit the diff with it — it shows the change cell by cell.

Import components from `@ds/react`, not from `@base-ui/react`: the module is where a component will
gain its styles, and a direct import bypasses it.

## Working on a component

Styling a component, or narrowing what it exposes, happens in its module and its folder.

### How a module is styled

`button/` is the shape to copy for a single component with props of our own.

- **A single component** (`Separator`, `Form`): the module redeclares the export as `withClassName(Base, styles.root)`,
  restates the type namespace Base UI merges onto it, and re-exports the entry point's other names
  (its prop and state types, its `…DataAttributes`).
- **A single component with props of our own** (`Button`): the same, but the export is a
  `forwardRef` component over `withClassName(Base, styles.root)`. It takes the props off, writes each
  as a `data-ds-<prop>` attribute, always (defaults included), and passes everything else through.
  Its props type extends Base UI's, and the namespace restates that type.
- **A void element with content of our own** (`Input`): an `<input>` takes no children, so the
  `forwardRef` component renders a wrapper `<span class={styles.root}>` holding the content and
  `withClassName(Base, styles.input)`. The `data-ds-<prop>` attribute goes on the wrapper; the ref
  and every Base UI prop — `className`, `style` and `render` included — go to the Base UI element.
  The wrapper reads the element's state with `:has()`.
- **A namespace of parts** (`Switch`, `Combobox`): a `<Name>.parts.ts` file exports every part. A
  styled part is `withClassName(Base.Part, styles.part)` plus its type namespace; a part with no
  styles is passed through with `export import Part = Base.Part`. The module then does
  `export * as <Name> from './<Name>.parts'`.

Apart from props of our own, the props are Base UI's: `pnpm prop-catalogue:check` is the check that
a styled module did not alter the prop surface unintentionally. A consumer's `className` — a string or a function of the part's
state — is kept and placed after ours.

Interactive states are styled with pseudo-classes and Base UI's data attributes, never with a prop:
`:hover`, `:active`, `:focus-visible`, `[data-disabled]`. The attributes a part sets are listed in
its `…DataAttributes` export. A prop of our own is styled through its attribute
(`.root[data-ds-variant='danger']`), never through a class per value.

The stylesheet reads tokens, so a page using a styled component must load `@ds/tokens`'s
`tokens.css`. Storybook does; nothing tells a consumer to yet.

### What a stylesheet may contain

Token references and structure, nothing else
([ADR 0009](../../docs/ADR/0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md),
rule 7). **Nothing enforces this**: a hard-coded colour or pixel value in a CSS Module passes every
check in this repository, and so does `var()` of a custom property that does not exist.

Do not add a token to fill a gap in a component. Where the first styled modules met a gap, they did
without, and the gap is listed below.

### Gaps the Button met

`Button` was measured on the Figma component set `Button` (all 35 variants: every variant and size,
every state) through the figma-console bridge; each value in the stylesheet is the variable bound in
Figma, mapped through [`.figma/maps/tokens.json`](../../.figma/maps/tokens.json). Each gap below is
a decision that was not made, recorded so it is not mistaken for one.

- **The typeface is not loaded.** `font-family.sans` names Nunito, and nothing ships or loads the
  font file; where Nunito is not installed the button renders in the generic `sans-serif`.
- **Disabled is opacity alone.** Figma dims the whole button with `opacity.40` and keeps the label
  on the variant's text colour; `text.disabled` is not used.
- **The focus ring.** Figma draws it as a `border.focus` stroke of `border-width.2` outside the edge,
  with no gap, so `outline-offset` is `0`. It is the same for every variant.
- **Danger has no Active colour.** There is no `color.danger.active`; Figma's Danger/Active cell is
  bound to `danger.hover`, and so is the stylesheet. No token was added.
- **sm and lg states are not drawn.** Figma draws the five states at md only, and Default at sm and
  lg; the stylesheet gives sm and lg the md state colours.
- **Outline keeps its border on focus.** Figma's Outline/Focus cell replaces the 1px stroke with the
  focus stroke and is 2px narrower; the stylesheet keeps the border so focus does not change the
  width.
- **No transition.** Figma defines none, so the state changes are instant.
- **Height is below the touch target.** `size.36` (md) and `size.32` (sm) are under the 44-point
  target in [`form-and-layering`](../../docs/design/form-and-layering.md) (DR5); only lg reaches it.
- **Icon stroke width.** Unbound in Figma (1.5 at 16px, 2 at 20px), so not set; see
  [ADR 0010](../../docs/ADR/0010-icons-come-from-lucide.md).

### Props of our own

A prop that follows the ADR 0011 pattern (rendered as a `data-ds-<name>` attribute that is always
set, typed in the module, listed in the catalogue) needs no new record: ADR 0003 rule 5 covers it,
and it is listed here. `Button`'s `variant` and `size` have their own record, ADR 0011, because they
set the pattern.

| Component                                           | Prop          | Type                                                      | Default      | Attribute                                                        | Figma axis                                                                           | Approved                 |
| --------------------------------------------------- | ------------- | --------------------------------------------------------- | ------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------ |
| `Input`                                             | `leadingIcon` | `ReactNode`                                               | `undefined`  | `data-ds-icon`: `'leading'` when an icon is given, else `'none'` | `Icon` (`None`, `Leading`)                                                           | By the owner, 2026-12-04 |
| `Avatar.Root`                                       | `size`        | `'24' \| '32' \| '40' \| '48' \| '64'` (`AvatarSize`)     | `'40'`       | `data-ds-size`, always set                                       | `Size` (`24`–`64`)                                                                   | By the owner, 2026-12-04 |
| `CheckboxGroup`                                     | `orientation` | `'vertical' \| 'horizontal'` (`CheckboxGroupOrientation`) | `'vertical'` | `data-ds-orientation`, always set                                | `Orientation` (`Vertical`, `Horizontal`)                                             | By the owner, 2026-12-04 |
| `Menu.Item` (and `ContextMenu.Item`, the same part) | `variant`     | `'default' \| 'danger'` (`MenuItemVariant`)               | `'default'`  | `data-ds-variant`, always set                                    | `Type` (`Danger`; every other action type is `'default'`)                            | By the owner, 2026-12-04 |
| `Dialog.Popup`                                      | `size`        | `'sm' \| 'md'` (`DialogPopupSize`)                        | `'md'`       | `data-ds-size`, always set                                       | `Size` (`sm`, `md`); widths are the `panel-width` tokens                             | By the owner, 2026-12-04 |
| `Meter.Root`                                        | `level`       | `'low' \| 'medium' \| 'high'` (`MeterLevel`)              | `'low'`      | `data-ds-level`, always set                                      | `Level` (`Low`, `Medium`, `High`)                                                    | By the owner, 2026-12-04 |
| `Toggle`                                            | `layout`      | `'icon' \| 'label'` (`ToggleLayout`)                      | `'icon'`     | `data-ds-layout`, always set                                     | `State` (`With label`; every other state is `'icon'`)                                | By the owner, 2026-12-06 |
| `RadioGroup`                                        | `orientation` | `'vertical' \| 'horizontal'` (`RadioGroupOrientation`)    | `'vertical'` | `data-ds-orientation`, always set                                | `Orientation` (`Vertical`, `Horizontal`)                                             | By the owner, 2026-12-06 |
| `Toast.Root`                                        | `appearance`  | `'default' \| 'card'` (`ToastRootAppearance`)             | `'default'`  | `data-ds-appearance`, always set                                 | `Appearance` (`Default`, `Card`), in the exploration `Toast / exploración` (74:2298) | By the owner, 2026-12-10 |
| `Card`                                              | `variant`     | `'outlined' \| 'elevated'` (`CardVariant`)                | `'outlined'` | `data-ds-variant`, always set                                    | The exploration `Card / exploración` (ADR 0020)                                      | By the owner, 2026-12-22 |
| `Card`                                              | `tone`        | `'neutral' \| 'success'` (`CardTone`)                     | `'neutral'`  | `data-ds-tone`, always set; ignored with `elevated`              | The exploration `Card / exploración` (ADR 0020)                                      | By the owner, 2026-12-22 |
| `Checkbox.Root`                                     | `size`        | `'md' \| 'lg'` (`CheckboxSize`)                           | `'md'`       | `data-ds-size`, always set                                       | Axis `Size` of the component set `Checkbox` (6:4774)                                 | By the owner, 2026-12-22 |
| `Badge`                                             | `icon`        | `ReactNode`                                               | `undefined`  | `data-ds-icon`: `'leading'` when an icon is given, else `'none'` | `Icon` (`None`, `Leading`)                                                           | By the owner, 2026-12-23 |

`Checkbox.Root`'s `size` changes only the box (`size.16` → `size.44`), the indicator icon
(`size.12` → `size.28`), the border width (`border-width.1` → `border-width.2`) and the radius
(`radius.4` → `radius.12`); colours, focus, hover, disabled and the checked and indeterminate fills
are the same at both sizes. `CheckboxChip` composes Base UI's `Checkbox.Root`, not ours, so it does
not take `size`.

`leadingIcon` and `Badge`'s `icon` are decorative: the component wraps each in `aria-hidden`, so it
carries no meaning a screen reader would miss. Icons come from `lucide-react`
([ADR 0010](../../docs/ADR/0010-icons-come-from-lucide.md)).

### Gaps the Input met

`Input` was measured on the Figma component set `Input` (all 12 variants: Icon None and Leading,
every state) through the figma-console bridge, the same way as `Button`. Every bound value has its
token; the gaps are values Figma does not bind and states it does not draw.

- **Width.** Figma draws every cell 240 wide, unbound, so no width is set: the box takes the
  input's intrinsic width. `className` and `style` reach the `<input>`, not the box, so a consumer
  cannot size the box from outside yet.
- **The focus ring.** Figma draws it as a `border.focus` stroke of `border-width.2` inside the edge.
  The stylesheet keeps the `border-width.1` border, recoloured, and adds an inset shadow of
  `border-width.1`, so the content does not move by a pixel on focus.
- **Focus is `:focus-visible`, not `data-focused`.** Base UI sets `data-focused`, `data-filled` and
  `data-invalid` only inside `Field.Root`. Focus uses the pseudo-class, as `Button` does, so it works
  outside a Field.
- **Filled needs no selector.** Figma's Filled state is the value in `text.default` against the
  placeholder in `text.subtle`; `::placeholder` expresses it, so `data-filled` is not used.
- **Invalid works only inside a Field.** It reads `data-invalid`; a standalone input with
  `aria-invalid` is not styled.
- **Combined states are not drawn.** Figma has no Invalid + Hover or Invalid + Focus cell. The
  stylesheet lets Invalid override Hover and Focus override Invalid; that order is an inference.
- **Disabled is opacity and `bg.muted`.** The text keeps its colour; `text.disabled` is not used.
- **Icon stroke width.** Unbound in Figma (1.5 at 16px), so not set, as on `Button`.
- **No transition** and **the typeface is not loaded**: the same gaps as `Button`. Unlike `Button`
  md and sm, the height is `size.44`, which meets the 44-point touch target in
  [`form-and-layering`](../../docs/design/form-and-layering.md) (DR5).

### The TextArea

`TextArea` renders Base UI's `Field.Control` with `render` set to a `<textarea>`, so Field labels
it, names it, validates it and sets `data-invalid`, `data-disabled`, `data-focused` and `data-filled`
on it, as it does for `Input`
([ADR 0012](../../docs/ADR/0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md)).
It adds no design props: there is no variant or size axis. It takes the native `<textarea>`
attributes (`rows` included), plus `className` and `style` as a string or a function of the state,
and `onValueChange`. Those three are declared by hand in `TextAreaProps`, because Base UI types its
control over `<input>`, so the prop catalogue records their `origin` as `"ds"`: a Base UI change to
the same props does not reach them. `render` is not accepted; the element is always a `<textarea>`.

- **The types are adapted by hand.** `Field.Control` is typed over `<input>`; the module casts the
  props and the ref. A Base UI release that makes `Field.Control` depend on `<input>` would not be a
  type error: `TextArea.test.tsx` is the check.
- **The stylesheet is a copy.** `TextArea.module.css` uses `Input.module.css`'s token for every state;
  only the vertical padding (`spacing.8`) and the minimum height (`size.80`) differ. Nothing keeps the
  two in step.
- **It fills its container, does not resize and does not grow.** `width: 100%`, `resize: none`, and
  text taller than the box scrolls inside it (ADR 0012, rules 7 to 9).
- **The Input's other gaps apply.** Focus is `:focus-visible`, Invalid works only inside a Field,
  combined states are not drawn, and there is no transition.

### The CheckboxChip

`CheckboxChip` renders a `<label>` that draws the pill, holding Base UI's `Checkbox.Root` (the box),
its `Checkbox.Indicator` with Lucide's check, and then its `children` as the label text, so a click
anywhere on the pill toggles it
([ADR 0019](../../docs/ADR/0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)).
It has no prop of its own: its props type is `Checkbox.Root`'s, and the prop catalogue records every
prop with `origin` `"base-ui"`. As on `Input`, the ref and every Base UI prop — `className`, `style`
and `render` included — go to `Checkbox.Root`. The tokens are the table of the Figma exploration
`CheckboxChip / exploración`, approved by the owner on 2026-12-17.

- **The pill reads the box's state with `:has()`.** Checked is `data-checked` on the box, so the
  pill's `success.border` stroke is `.root:has(> .box[data-checked])`; Disabled and focus are read the
  same way. `Input` already relies on `:has()`.
- **Focus is drawn on the pill, not the box.** Focus lands on `Checkbox.Root` inside the label; the
  pill draws `Checkbox`'s ring (a `border.focus` outline of `border-width.2`, offset `0`) through
  `:has(> .box:focus-visible)`, and the box draws none.
- **The checked box has no stroke of its own.** Its border is `transparent` over the
  `success.default` fill, as `Checkbox` draws its checked box, so the box keeps its size.
- **Only Checked and Unchecked are drawn.** `indeterminate` is still a prop, from Base UI; it is not
  styled. `data-invalid` is not read (ADR 0019, rule 5).
- **Hover and dark mode are not decided**, so nothing is set for them.
- **The pill cannot be styled from outside.** `className` and `style` reach the box, as on `Input`.
- **Nothing keeps it in step with `Checkbox`.** Its tokens are its own; a change to one is not a
  change to the other. Nothing checks the 44 minimum height either.
- **No transition** and **the typeface is not loaded**: the same gaps as `Button`.

### The Card

`Card` renders a `<div>` that draws one surface — background, border or shadow, radius and a
`spacing.12` padding — and stacks its children with a `spacing.8` gap. It has no behaviour and no
interactive states
([ADR 0020](../../docs/ADR/0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md)).
It is the first module with no Base UI component underneath; it is built with `useRender` from
`../use-render`, so `render` works as on every other module (`render={<article />}` in a list of
cards), and the ref, `className` and every other prop go to the rendered element, our class first.
Its two props of our own, `variant` and `tone`, are listed above. The tokens are the table of the
Figma exploration `Card / exploración`, approved by the owner on 2026-12-22, and the spacings of the
reference `Card exploracion (Version final)` (node 143:603), approved on 2026-12-23 (rule 19).

`<Card>` is the root, not `Card.Root`, and carries four optional parts as static members (rules 3
and 15). Each renders a `<div>` by default, takes `render`, `className` and the HTML props, and has
no prop of its own; `Card.props.json` lists them as `Card.Header`, `Card.Title`, …

| Part               | What it is                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `Card.Header`      | A row: `Card.Title` above `Card.Description` in one column, one item before them (a `Checkbox`) and one after (a `Badge`), `spacing.16` apart |
| `Card.Title`       | `typography.title.sm` in `color.text.default`. A `<div>`: ask for a heading with `render={<h3 />}`                                            |
| `Card.Description` | `typography.body.md` in `color.text.muted`                                                                                                    |
| `Card.Footer`      | A row at the end of the card, its content aligned to the end                                                                                  |

There is no `Card.Body`: what goes between the header and the footer is direct children of `Card`
(rule 16). The card knows nothing of its content (rule 17): the checkbox, badge, progress bar and
button of a habit card are system components the consumer places in the parts.

- **The header lays out one item per side.** It is a grid whose columns exist only when their items
  do. A second item on the same side goes below the first; wrap several in one element to put them
  side by side.
- **The header needs `Card.Title` or `Card.Description`.** Content is placed before or after them;
  with neither, nothing is a side, and every item stacks in one column.
- **The sides depend on CSS `:has`.** The header picks its columns with `:has()`. The repository
  states no browser support policy; in a browser without `:has`, the header does not lay out as
  designed.
- **Title and description outside `Card.Header`** render with their typography but without the
  stacking or the header's spacing. Nothing warns.
- **The title is not a heading by default.** Without `render={<h3 />}` (or another level), the card
  does not appear in a screen reader's heading navigation. Nothing checks it.
- **The typography roles are written as their primitives**, as in the Badge: the title as
  `font-family.sans`, `font-size.18`, `line-height.24`, `font-weight.700`, the description as
  `font-family.sans`, `font-size.14`, `line-height.20`, `font-weight.400`. A change to the role does
  not reach them.
- **The footer sets no gap.** The space between several items in it is not decided.
- **`tone` is appearance only.** `success` sets no role or `aria-*` attribute and adds no text or
  icon; the content has to say what it means (ADR 0020, rule 5; WCAG 1.4.1).
- **`tone` is ignored with `elevated`.** `variant="elevated" tone="success"` is accepted and looks
  like `elevated`: there is no border to colour (rule 12). Nothing warns.
- **The success border is a fill role.** It is `color.success.default`, not `color.success.border`
  (rule 11), so a change to that fill for buttons or checkboxes changes the border too.
- **Not `Toast.Root` `appearance="card"`.** The two share a word, not a stylesheet; nothing keeps
  their radius or padding in step (rule 7).
- **Dark mode is not decided**, so nothing is set for it.

### The Badge

`Badge` renders a `<span>` that draws one pill — background, radius, padding, text — and, when
`icon` is given, an `aria-hidden` icon before the text, at `size.16` with a `spacing.6` gap
([ADR 0022](../../docs/ADR/0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md)).
It is built like `Card`: no Base UI component underneath, `useRender` from `../use-render`, and the
ref, `className` and every other prop go to the rendered element, our class first. It has one
appearance and no interactive states. The tokens are the table the owner approved on 2026-12-23
(ADR 0022, rule 7).

- **The text is the label.** The icon is hidden from assistive technology, so a badge with only an
  icon has no accessible name; nothing stops a consumer passing one (rule 5).
- **No role, no live region.** A changing badge announces nothing (rule 6).
- **The background is a shared role.** It is `color.brand.subtle`, a little lighter than the
  screen's sample; a change to that role for another component changes the badge too (rule 8).
- **The typography role is written as its primitives.** `typography.label.md` is written as the four
  primitives it aliases (`font-family.sans`, `font-size.14`, `line-height.20`, `font-weight.700`):
  `pnpm style-contract` does not read the role's `--ds-typography-label-md-*` properties yet. The
  values are the same; nothing keeps them in step if the role changes.
- **Dark mode and truncation are not decided**, so nothing is set for them; the text does not wrap.

### The Drawer

`Drawer` is Base UI's, with our classes, and two parts of our own that Base UI does not have. Each
renders a `<div>`, is built with `useRender` from `../use-render` like `Card`'s parts, takes
`render`, `className` and the HTML props, and has no prop of its own; `Drawer.props.json` lists them
as `Drawer.Grabber` and `Drawer.Header`. Their values are existing tokens.

| Part             | What it is                                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Drawer.Grabber` | The bar at the top of the bottom drawer: `size.40` by `size.4`, `radius.full`, `color.border.strong`. Decorative: `aria-hidden`, no role, no focus, no handlers (ADR 0023) |
| `Drawer.Header`  | A row: `Drawer.Title` above `Drawer.Description`, `spacing.4` apart, and whatever follows them at the end, `spacing.16` away and centred on them (ADR 0024)                |

```tsx
<Drawer.Popup>
  <Drawer.Grabber />
  <Drawer.Header>
    <Drawer.Title>See my buildings</Drawer.Title>
    <span>1 building</span>
  </Drawer.Header>
  <Drawer.Content>…</Drawer.Content>
</Drawer.Popup>
```

- **The grabber is not `Drawer.Handle`.** `Handle` is Base UI's imperative controller and stays
  re-exported unchanged.
- **Place the grabber first in `Drawer.Popup`, outside `Drawer.Content`.** The popup centres only its
  first child, so elsewhere it stretches to a line; and Base UI ignores a mouse drag that starts
  inside `Drawer.Content`. Nothing checks either.
- **The grabber is drawn only on the bottom side.** On the right side it is `display: none` and
  takes no space; nothing warns.
- **The grabber is the only sign of the drag, and it is hidden.** A screen reader user needs another
  way to close the drawer, such as `Drawer.Close`; that is the consumer's.
- **The grabber's contrast is 2.17:1 in light.** `color.border.strong` on `surface.overlay`,
  accepted for a decorative part (ADR 0023).
- **What follows the texts in the header has no typography of ours.** Text there inherits the
  popup's; give it a role (ADR 0021). It is not part of the drawer's accessible name.
- **The header has one trailing item and no leading one.** A second trailing item goes below the
  first; wrap several in one element. Content before `Drawer.Title` has no place in the layout.
- **The header has no behaviour.** It is not a button and has no expanded state; a tap that expands
  the drawer is the screen's.
- **The header copies `Card.Header`'s layout without sharing code.** Change one, review the other
  in the same PR (ADR 0024, rule 9). Like it, it picks its columns with CSS `:has`.

## What is not decided

Each of these is open. Decide it when a component forces the question, and write the decision down.

- Whether the public API stays Base UI's parts or gets narrowed per component
- How a consumer restyles a part
- Build tooling and the published entry points — `package.json` → `exports` points at source for
  now, which is enough for the workspace and Storybook but not for publishing
- Component testing beyond static markup. The `<Name>.test.tsx` files render with
  `react-dom/server`, so they check attributes and classes but not events or computed styles; there
  is no DOM environment in the test setup. `Input.test.tsx` checks its ref on the element tree the
  component returns, not on a mounted element
- Nothing checks that the modules here match the entry points of the installed Base UI version

## Commands

```bash
pnpm typecheck        # tsc over this package and the Storybook config
pnpm dev:storybook    # preview components
pnpm prop-catalogue   # regenerate the prop catalogue
pnpm style-contract   # regenerate every <Name>.style.json from its CSS Module
```

There is no `build` script yet. `pnpm build` at the root runs each package's `build` if it has one,
so adding the script here is all it takes to join the chain.
