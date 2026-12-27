# ds_ui (Dart)

Flutter widgets that mirror the components of the React library, decided in
[ADR 0015](../../docs/ADR/0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md).
Each widget takes the same own props as its React component, with the same values, and every value
it draws comes from the design tokens in [`ds_tokens`](../tokens_dart/README.md) and the style
contract of that component. Behaviour (focus, keyboard, gestures, semantics) comes from Material,
in the `material_ui` package, as Base UI gives it on the web.

The widgets are reviewed in the Widgetbook app, [`apps/widgetbook/`](../../apps/widgetbook/README.md)
(ADR 0016).

## What is here

| Path                                        | Written by                              | What it is                                                                                          |
| ------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `lib/ds_ui.dart`                            | hand                                    | The entry library, named after the package; it exports every widget                                 |
| `lib/src/<module>/`                         | hand                                    | One widget, such as `DsButton`, and its manifest `<widget>.contract.json`                           |
| `test/<module>/<widget>_test.dart`          | hand                                    | The API and behaviour: props and defaults, input, keyboard, semantics, focus                        |
| `test/<module>/<widget>_style_harness.dart` | hand                                    | How the style tests drive a state and read a CSS property from the widget tree                      |
| `test/<module>/*_style_generated_test.dart` | `pnpm dart-style-tests` — **generated** | One test per implemented cell of the module's `<Name>.style.json`                                   |
| `lib/src/ds_text_style_scope.dart`          | hand                                    | `DsTextStyleScope`, internal: how every widget applies its text style (below)                       |
| `test/text_decoration_guard_test.dart`      | hand                                    | The guard of that rule, across every widget: a package-wide test, so it sits at the root of `test/` |
| `pubspec.yaml`                              | hand                                    | Package name, SDK constraint, dependencies                                                          |

One folder per widget, named after the React module it mirrors in snake_case, as Dart names
directories (`button/` for `packages/react/src/button/`, `text_area/` for
`packages/react/src/text-area/`), in `lib/src/` and in `test/`.

`DsInput`'s `invalid` is not a prop of `Input.props.json`: on the web, Base UI sets `data-invalid` on
the input from a Field. The widget has no Field, so the state the contract styles
(`root[childState=input:invalid]`) arrives as a prop, as `enabled` stands for `data-disabled`.

`DsInput`'s `maxLength` mirrors the native `maxlength` attribute, which `Input`, a native `<input>`,
accepts on the web. It is not in `Input.props.json` because the prop catalogue lists only the
module's own props. Typing past it is blocked (Flutter counts grapheme clusters), and, as on the web,
no counter is drawn and no space is kept for one. It is behaviour, not style: the style contract and
the manifest do not mention it.

`DsTextArea` takes the same props as `DsInput` but `leadingIcon`: `TextArea` has no own prop (ADR
0012, rule 6), so `invalid`, `enabled` and `maxLength` stand for Base UI's `data-invalid`,
`data-disabled` and the native `maxlength`, as for `DsInput`. Its box is `size.80` tall: CSS gives
a minimum height (rule 5), and without `rows`, which the widget does not take, the box sits at that
minimum and does not grow; longer text scrolls inside it (rule 8). It fills the width it is given
(rule 9) and cannot be resized by the user (rule 7). `width: 100%` is checked by the hand-written
test, not a generated one: a percentage has no Dart literal to compare with.

`DsToast` mirrors `Toast.Root` and the parts inside it: the leading icon, `Toast.Title`,
`Toast.Description` and the buttons. Its own prop is `appearance`, whose React values are
`'default'` and `'card'`. `default` is a reserved word in Dart, so that value is
`DsToastAppearance.defaultAppearance`: a value keeps its React name, as `DsButton`'s do, unless the
name is reserved, and then it takes the axis name as a suffix. The generator names it the same way.
`type` (`neutral`, `success`, `warning`, `danger`) stands for Base UI's `data-type`, which the web's
toast manager sets; no type on the web is `neutral` here, and it changes only the icon's colour.
`icon` is the app's own icon, as React's consumer `<svg>`; the toast sizes and colours it and hides
it from assistive technology. `actions` are the buttons: in the default appearance at most one,
below the description (`Toast.Action`), and in the card a second row of equal parts. The surface
fills the width it is given, and the toast is a live region (`Semantics(liveRegion: true)`), so a
screen reader announces it when it appears.

`DsToast` is only the toast. It has no viewport, no manager, no stack, no timeout and no swipe: the
app decides where it is placed and when it goes away, so the contract's `viewport` cell is
`notApplicable`. Close has no prop: React leaves Close unstyled for the consumer to render as a
button, and here such a button is one of the `actions`. The card draws no border at all, because a
Flutter side of width 0 draws a hairline where CSS `border: 0` draws nothing.

`DsCheckbox`, in `checkbox/`, mirrors `Checkbox.Root` and `Checkbox.Indicator`. Its own prop is
`size` (`md`, `lg`), with React's values and default; it changes only the box, the icon, the border
width and the radius. `value`, `indeterminate` and `onChanged` stand for Base UI's `checked`,
`indeterminate` and `onCheckedChange`, and a null `onChanged` disables it, as for
`DsCheckboxChip`. As in Base UI, `indeterminate` wins over `value`: the box is then neither checked
nor unchecked, and it is announced as mixed. A tap, or Space or Enter while it has focus, calls
`onChanged` with the opposite of `value`; ending `indeterminate` is the app's call, as with Base UI.
The checkbox has no label: on the web the label is the consumer's element, not a part, so the app
places one beside it and names it, as for Material's `Checkbox`. The icon is drawn only while the
box is checked or indeterminate, as Base UI mounts `Checkbox.Indicator`: Material's `Icons.check`
and `Icons.remove`, standing for the Lucide check and minus the stories draw, so the consuming app
needs `uses-material-design: true`. Hover is a mouse over the box (`MouseRegion`), as
`@media (hover: hover)` keeps it to pointers that hover. Its style harness reads the icon from a
checked checkbox pumped beside the one under test when that one draws none. `DsCheckboxChip` draws
its own box and check, from its own contract; the two are not shared.

`DsCheckboxChip`, in `checkbox_chip/`, mirrors `CheckboxChip` (ADR 0019, rule 8), which has no own
prop (rule 4): `value` and `onChanged` stand for Base UI's `checked` and `onCheckedChange`, and a
null `onChanged` disables the chip, as a null `onPressed` disables `DsButton`; `child` is the label,
React's children, as for `DsButton`. The pill is the one control: a tap anywhere on it, or Space or Enter while it has focus,
toggles it, and it is announced as a checkbox with its checked state, named by the label. The pill
draws the focus ring, and the check is drawn only while checked, as Base UI mounts
`Checkbox.Indicator`. The check is Material's `Icons.check`, standing for the Lucide check the web
draws, so the consuming app needs `uses-material-design: true`. Its style harness reads the check
from a checked chip pumped beside the one under test when that one is unchecked.

`DsCard`, in `card/`, mirrors `Card` (ADR 0020, rule 9): a generic surface with no behaviour and no
state, so it takes no gesture and no focus. Its own props are `variant` (`outlined`, `elevated`) and
`tone` (`neutral`, `success`), with React's defaults. React's parts are named parameters, all
optional (rule 18): `leading`, `title`, `description` and `trailing` make `Card.Header`, `child` is
the content between the header and the footer, and `footer` is `Card.Footer`. The widget lays them
out as the CSS does: `spacing.12` padding, `spacing.8` between the header, the child and the footer,
`spacing.16` between the header's items, the texts taking the remaining width and the footer
aligned to the end (rule 19); the title in `typography.title.sm` and the description in
`typography.body.md`, applied with `DsTextStyleScope` as in `DsDrawer` (rule 20). The title is not a
heading, as `Card.Title` is a `<div>`. With parts, the card fills the width its parent gives it, as
the CSS block card does, so it needs a bounded width, like a `Column` with an `Expanded` child; a
card with only a `child` is that child plus the padding, as before. The header needs a `title` or a
`description`: `leading` and `trailing` are placed on their sides, and with neither text React does
not place them as sides. `tone` colours only the outlined border, so it is ignored with `elevated`
(rule 12), and it adds no semantics: the content must carry any meaning (WCAG 1.4.1). As an unsized
CSS `border-box`, the card is its content plus the padding plus the border, so an outlined card is
two border widths larger than an elevated one around the same content. The elevated card draws no
border at all, as the Toast card, because a Flutter side of width 0 draws a hairline where CSS
`border: 0` draws nothing. The content inherits the ambient text style, as on the web, with no
decoration.

`DsBadge`, in `badge/`, mirrors `Badge` (ADR 0022, rule 9): a short piece of data in a pill, with
one appearance, no axis, no behaviour and no state, so it takes no gesture and no focus. Its own
prop is `icon`, drawn before the text, sized `size.16` and coloured `text.default` by the badge, and
hidden from assistive technology, as `aria-hidden` on the web; `child` is the text, React's
children, and must carry the meaning on its own (rule 5). The badge adds no semantics and no live
region (rule 6). The text is `typography.label.md`, `DsTypography.labelMd`, which the CSS writes as
its four primitives. As an inline-flex box with `white-space: nowrap`, the badge is its content plus
the padding, on one line; given less width than that, the text is clipped, where the web would let
it overflow, because truncation is not decided. React's `data-ds-icon` has no Flutter equivalent:
the icon part is simply present or not. The style harness always pumps a badge with an icon, so the
icon cells and the gap can be read.

`DsDrawer`, in `drawer/`, mirrors `Drawer.Popup` and the parts inside it: `Drawer.Title` and
`Drawer.Description`, with the content where `Drawer.Content` sits, and the two parts of our own,
`Drawer.Grabber` (ADR 0023) and `Drawer.Header` (ADR 0024). `Drawer.Popup` has no own prop; `side` stands for Base
UI's `data-swipe-direction`, which the web sets from `Drawer.Root`'s `swipeDirection`: `right` is
`'right'` and `bottom` is `'down'`, Base UI's default and so the widget's. `'left'` and `'up'` are
not drawn by the design, so they are not offered. `title` and `description` are widgets, as React's
children of `Drawer.Title` and `Drawer.Description`, and take their text styles; `child` is the
content. With a `title` or a `description`, the widget lays them out as `Drawer.Header`: the title
above the description, `spacing.4` apart on both sides, in a column that takes the remaining width,
and `trailing` after them, `spacing.16` away and centred on them. `trailing` is a widget, as
React's content after the texts in `Drawer.Header`, with the name `DsCard` uses; the drawer gives it
no text style, so the app sets one, and without a `title` or a `description` it is ignored, as in
`DsCard`. `showGrabber` (false by default) stands for placing `Drawer.Grabber` as the popup's first
child: on the bottom side the widget draws the bar centred above the header, `size.40` by `size.4`,
`radius.full`, in `color.border.strong`, excluded from semantics and taking no gesture; on the
right side it is ignored, as the CSS draws nothing there. The right drawer is `panel-width.xs` wide, never wider than its parent (`max-width: 100%`),
and as tall as its parent; the bottom drawer is as wide as its parent. Against a parent with no
bound on that axis, the percentage is `auto`, as in CSS, and the drawer takes its content's size; it
does not scroll, as the web's popup does not. The surface scopes a route for assistive technology
(`Semantics(scopesRoute: true, explicitChildNodes: true)`) and the title is a heading that names it
(`namesRoute`), as Material's own dialogs and drawers do; the web's popup is a dialog labelled by
its title.

`DsDrawer` is only the surface. It has no backdrop, no viewport, no swipe, no stacking order and no
open state: the app presents it with Material (`showModalBottomSheet`, `Scaffold.endDrawer`), whose
route draws the barrier and the motion, so the contract's `backdrop` and `viewport` cells are
`notApplicable`. The grabber shows that the bottom drawer can be dragged, but the drag is the app's
too (Material's sheet); the widget's grabber is only the bar. A close button is the app's: put it
in `trailing`. The grabber's cell is conditioned on the popup's `swipe-direction=down`
(`withinState`), which the generated test drives as a state of the widget, through `side`. Every
child the widget draws but the grabber stretches, as the CSS stretches every child of the bottom
drawer but the first. `Drawer.Content`'s gap is `notApplicable` too: it spaces the content's own children, and the widget
takes the content as one `child`, so content with several children lays them out itself.

`DsMeter`, in `meter/`, mirrors `Meter.Root` and the parts inside it: `Meter.Label`, `Meter.Value`,
`Meter.Track` and `Meter.Indicator`. Like `Meter.Root`, it has no own prop: the indicator is always
`color.brand.default`, whatever the value (the owner removed `level` on 2026-12-27). `value`, `min` and `max` are Base UI's, with its defaults (0 and 100): the indicator
fills the share of the track the value takes, clamped to the range, from the inline start. `label`
is `Meter.Label`'s children, and `showValue` (false by default) stands for placing `Meter.Value`, as
`showGrabber` stands for `Drawer.Grabber`; the row above the track is drawn only with one of them, as
the CSS grid places no row for parts that are not there, and the value stays at the end without a
label. `valueText` stands for Base UI's formatted value (`format`, `getAriaValueText`): the text the
value part draws and the meter announces. Without it, the widget writes the clamped share rounded to
a whole percent (`32%`), which is what Base UI's default `Intl` percent format gives in English;
Flutter has no `Intl` here, so other locales are not formatted as the web formats them; the owner
chose this fixed format over adding `intl` as a dependency. The meter is
one semantics node named by the label, with the value and the range (`minValue`, `maxValue`), and
the value part is excluded, as `aria-hidden` on the web. Flutter has no `meter` role, and the widget
sets none, by the owner's choice: `progressBar` is a different ARIA role. The indicator's `height: 100%` is checked by the
hand-written test, not a generated one: a percentage has no Dart literal to compare with. As the CSS
grid, the meter fills the width its parent gives it, so it needs a bounded width.

## Text style: never an inherited decoration

Every widget applies the style of its text with `DsTextStyleScope` (`lib/src/ds_text_style_scope.dart`,
not exported), never with `DefaultTextStyle` or `DefaultTextStyle.merge` directly (ADR 0015, rule 10).
`merge` keeps the ancestor's `decoration` when the widget's style does not set one, and outside a
`Material`, as in a bare `Stack`, that ancestor is MaterialApp's fallback: a double yellow underline.
On the web a React component never shows an ancestor's underline, so `DsTextStyleScope` sets
`decoration` to `none`. When you port the next widget, use it for every text style it applies, and
add the widget's folder to `_cases` in `test/text_decoration_guard_test.dart`, with one case per
look that draws text: the guard fails until that folder has an entry, when any text it renders
outside a `Material` has a decoration, or when a file in `lib/src/` uses `DefaultTextStyle` itself.

## The widgets

| Widget           | Mirrors                                                                     | Own props                                                                                    |
| ---------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `DsBadge`        | [`Badge`](../react/src/badge/Badge.ts) of `@ds/react`                       | `icon`; plus `child`                                                                         |
| `DsButton`       | [`Button`](../react/src/button/Button.ts) of `@ds/react`                    | `variant`, `size`; plus `child`, `onPressed` (null disables it) and `icon`                   |
| `DsCard`         | [`Card`](../react/src/card/Card.ts) of `@ds/react`                          | `variant`, `tone`; plus `leading`, `title`, `description`, `trailing`, `child`, `footer`     |
| `DsCheckbox`     | [`Checkbox.Root`](../react/src/checkbox/Checkbox.ts) of `@ds/react`         | `size`; plus `value`, `indeterminate` and `onChanged` (null disables it)                     |
| `DsCheckboxChip` | [`CheckboxChip`](../react/src/checkbox-chip/CheckboxChip.ts) of `@ds/react` | none; plus `value`, `onChanged` (null disables it) and `child`                               |
| `DsDrawer`       | [`Drawer.Popup`](../react/src/drawer/Drawer.ts) of `@ds/react`              | none; plus `side`, `title`, `description`, `trailing`, `showGrabber` and `child`             |
| `DsInput`        | [`Input`](../react/src/input/Input.ts) of `@ds/react`                       | `leadingIcon`; plus `controller`, `hintText`, `onChanged`, `enabled`, `invalid`, `maxLength` |
| `DsMeter`        | [`Meter.Root`](../react/src/meter/Meter.ts) of `@ds/react`                  | none; plus `value`, `min`, `max`, `label`, `showValue` and `valueText`                       |
| `DsTextArea`     | [`TextArea`](../react/src/text-area/TextArea.ts) of `@ds/react`             | none; plus `controller`, `hintText`, `onChanged`, `enabled`, `invalid`, `maxLength`          |
| `DsToast`        | [`Toast.Root`](../react/src/toast/Toast.ts) of `@ds/react`                  | `appearance`; plus `type`, `icon`, `title`, `description`, `actions`                         |

A widget is added **only when a screen report needs it** (ADR 0015, rule 5), not to match the React
library one for one. A component that exists in React and not here is expected, not a gap to fill
unasked.

## How the style tests are generated

Each widget has a hand-written **manifest** beside it, `<widget>.contract.json`, naming the React
module it mirrors (`module`, `component`) and sorting **every** cell of that module's
`<Name>.style.json` (ADR 0014) into one of two lists:

- `implemented` — the widget draws the cell. An entry may mark single properties
  `notApplicable` with a written reason, when a widget test cannot observe them.
- `notApplicable` — the widget does not draw the cell, with a written reason.

`pnpm dart-style-tests` reads the manifests and writes one test file per widget, with one
`testWidgets` per implemented cell. Each test pumps the widget with the cell's variant and size,
drives its state (hover with a mouse, pressed with a held press, focus with the keyboard, disabled,
invalid, checked, unchecked and indeterminate through the widget's props) through the hand-written harness, and asserts each property
against the token's Dart name; a colour is checked under every theme. A state of a child part
(`childState`, the CSS `:has()`) is driven as a state of the widget, and a cell of a part other
than `root` is read with that part's name. So is a state of an ancestor part (`withinState`, the
CSS `.popup[data-swipe-direction='down'] > .grabber`): the widget draws the ancestor too. Where a later or more specific cell
overrides a property, the test asserts it only where this cell wins, as the CSS cascade does.

A compound module, such as Toast, names in the manifest's `props` the entry of `<Name>.props.json`
the widget mirrors (`Toast.Root`), where its axes are read. A state with a value, such as Base UI's
`type=success`, is passed to the harness as written, and the harness drives it through the widget's
props. A property may be marked `notApplicable` for one axis value only, as
`borderColor[appearance=card]`; it is still asserted for the other values.

`pnpm dart-style-tests:check` fails, locally and in CI, when a committed test differs from what the
script would generate, when a cell of the contract is in neither list, or when the manifest names a
cell that no longer exists. So a CSS change reaches the widget in the same PR: either a generated
test fails, or the manifest has to be updated. The script and its rules are in
[`scripts/dart-style-tests.mjs`](../../scripts/dart-style-tests.mjs).

Never edit a generated test: change the CSS Module (which regenerates the contract) or the manifest,
then run `pnpm dart-style-tests`.

## Consuming it

As the token package, by path while the app is developed next to this repository (ADR 0015, rule 9):

```yaml
dependencies:
  ds_ui:
    path: <path to this repository>/packages/ui_dart
  ds_tokens:
    path: <path to this repository>/packages/tokens_dart
```

Register the colours, then use the widgets:

```dart
import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';

final theme = ThemeData(extensions: const [DsColors.light]);

// In a widget:
DsButton(
  variant: DsButtonVariant.secondary,
  size: DsButtonSize.sm,
  onPressed: save,
  child: const Text('Save'),
);
```

A widget falls back to `DsColors.fallback` when the theme registers no colours.

## Checking it locally

```bash
cd packages/ui_dart
flutter pub get
flutter analyze --fatal-infos --fatal-warnings
flutter test
```

CI runs the same commands in the `dart` job of
[`.github/workflows/verify.yml`](../../.github/workflows/verify.yml).

## What is not decided

- **Versioning** — `version: 0.0.0` means "no release yet", as for the token package.
- **The font files** — the widgets name the token's font family (`DsFontFamily.sans`); bundling the
  font is the consuming app's job, and nothing here checks that it does.
- **Golden tests** — the generated tests read values from the widget tree, not pixels (ADR 0016).
