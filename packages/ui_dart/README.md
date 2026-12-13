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

| Path                                        | Written by                              | What it is                                                                     |
| ------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------ |
| `lib/ds_ui.dart`                            | hand                                    | The entry library, named after the package; it exports every widget            |
| `lib/src/<module>/`                         | hand                                    | One widget, such as `DsButton`, and its manifest `<widget>.contract.json`      |
| `test/<module>/<widget>_test.dart`          | hand                                    | The API and behaviour: props and defaults, input, keyboard, semantics, focus   |
| `test/<module>/<widget>_style_harness.dart` | hand                                    | How the style tests drive a state and read a CSS property from the widget tree |
| `test/<module>/*_style_generated_test.dart` | `pnpm dart-style-tests` — **generated** | One test per implemented cell of the module's `<Name>.style.json`              |
| `pubspec.yaml`                              | hand                                    | Package name, SDK constraint, dependencies                                     |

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

## The widgets

| Widget       | Mirrors                                                         | Own props                                                                                    |
| ------------ | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `DsButton`   | [`Button`](../react/src/button/Button.ts) of `@ds/react`        | `variant`, `size`; plus `child`, `onPressed` (null disables it) and `icon`                   |
| `DsInput`    | [`Input`](../react/src/input/Input.ts) of `@ds/react`           | `leadingIcon`; plus `controller`, `hintText`, `onChanged`, `enabled`, `invalid`, `maxLength` |
| `DsTextArea` | [`TextArea`](../react/src/text-area/TextArea.ts) of `@ds/react` | none; plus `controller`, `hintText`, `onChanged`, `enabled`, `invalid`, `maxLength`          |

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
drives its state (hover with a mouse, pressed with a held press, focus with the keyboard, disabled
and invalid through the widget's props) through the hand-written harness, and asserts each property
against the token's Dart name; a colour is checked under every theme. A state of a child part
(`childState`, the CSS `:has()`) is driven as a state of the widget, and a cell of a part other
than `root` is read with that part's name. Where a later or more specific cell
overrides a property, the test asserts it only where this cell wins, as the CSS cascade does.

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
