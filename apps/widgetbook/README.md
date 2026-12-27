# `apps/widgetbook`

The Widgetbook app where the Flutter widgets of [`packages/ui_dart/`](../../packages/ui_dart/README.md)
are reviewed, decided in
[ADR 0016](../../docs/ADR/0016-flutter-widgets-are-reviewed-in-a-widgetbook-app.md). It is the
Flutter counterpart of [`apps/storybook/`](../storybook/README.md): every variant and size of a
widget, with knobs for its props and a choice of theme, without opening an app that uses it.

## Running it

```bash
pnpm dev:widgetbook
```

That runs `flutter run -d chrome` here, through [`dev.mjs`](./dev.mjs); `WIDGETBOOK_DEVICE` picks
another Flutter device (`flutter devices` lists them). Flutter must be on `PATH`; pnpm does not
install it. By hand, the same thing:

```bash
cd apps/widgetbook
flutter pub get
flutter run -d chrome
```

The app is never published (ADR 0016, rule 7); it runs locally.

## What lives where

| Path                 | What it is                                                                              |
| -------------------- | --------------------------------------------------------------------------------------- |
| `lib/main.dart`      | The Widgetbook: the directory of widgets, the theme addon and the alignment addon       |
| `lib/badge/`         | The use cases of `DsBadge`                                                              |
| `lib/button/`        | The use cases of `DsButton`                                                             |
| `lib/card/`          | The use cases of `DsCard`                                                               |
| `lib/checkbox/`      | The use cases of `DsCheckbox`                                                           |
| `lib/checkbox_chip/` | The use cases of `DsCheckboxChip`                                                       |
| `lib/drawer/`        | The use cases of `DsDrawer`                                                             |
| `lib/input/`         | The use cases of `DsInput`                                                              |
| `lib/meter/`         | The use cases of `DsMeter`                                                              |
| `lib/text_area/`     | The use cases of `DsTextArea`                                                           |
| `lib/toast/`         | The use cases of `DsToast`                                                              |
| `web/`               | The web entry `flutter create --platforms=web` wrote; the only platform the app targets |
| `pubspec.yaml`       | `ds_ui` and `ds_tokens` by path, and `widgetbook`                                       |
| `dev.mjs`            | The `pnpm dev:widgetbook` launcher                                                      |

Use cases live **here**, one folder per widget, never beside the widget: `packages/ui_dart/` must not
depend on Widgetbook, because the app that consumes the widgets would inherit it (ADR 0016, rule 2).
A new widget arrives with its use cases in the same PR (rule 5).

## What a widget gets

- **One use case per value of each axis** of its React props (rule 3). `DsButton` has
  `variant: primary` … `variant: danger` and `size: sm` … `size: lg`. `DsBadge` has no axis: it has
  `default` and `icon`, the one prop that changes its look. `DsCard` has
  `variant: outlined`, `variant: elevated`, `tone: neutral` and `tone: success`, and
  `parts`, a card with every part: a chip before the title and the description, a line of text
  after them, a line of content and a ghost button in the footer. `DsInput` has no axis: it
  has `default`, and one use case for each prop or state that changes its look, `leading icon`,
  `disabled` and `invalid`. `DsTextArea` has no axis and no own prop: `default`, `disabled` and
  `invalid`. `DsCheckbox` has `size: md` and `size: lg`, and one use case for each state that changes its
  look, `checked`, `indeterminate` and `disabled`. `DsCheckboxChip` has no axis and no own prop: `unchecked`, `checked` and `disabled`.
  `DsDrawer` has no axis of its own: one use case per value of `side`, which stands for Base UI's
  `data-swipe-direction`, `side: right` and `side: bottom`, each placed against the edge of its side,
  and `trailing`, a bottom drawer with the grabber and a count after the title (ADR 0024).
  `DsMeter` has no axis and no own prop: `default`, starting at 32.
  `DsToast` has `appearance: default` and `appearance: card`, and `plot selection`, the
  neutral card with two buttons that the app's plot screen shows.
- **Knobs for every prop.** Each use case starts at its own value and the widget's defaults for the
  rest; the knobs change any of them. `DsButton` has `variant`, `size`, `label`, `disabled` (which
  sets `onPressed` to null) and `leading icon`; `DsCard` has `variant`, `tone` (which changes
  nothing with `elevated`), `leading`, `title`, `description`, `trailing`, `content`, `footer`
  (empty or unchecked for none) and `width`; `DsInput` has `placeholder`, `leading icon`,
  `disabled`, `invalid`, `max length` and `width`, because it fills the width it is given; `DsTextArea`
  has the same without `leading icon`. `DsCheckbox` has `checked`, `indeterminate`,
  `disabled` and `size`; a tap toggles it and ends `indeterminate`, as an app would, until a knob sets
  the value again. `DsCheckboxChip` has `checked`, `disabled` and `label`; a tap
  toggles it as in an app, until the `checked` knob sets the value again. `DsDrawer` has `side`,
  `title`, `description` and `trailing` (empty for none), `grabber` (`showGrabber`, which changes
  nothing on the right side) and `content` (an input and a button, or none). `DsMeter` has `value`,
  `label` and `valueText` (empty for none), `showValue` and `width`, because it fills the
  width it is given.
  `DsToast` has
  `appearance`, `type`, `title`, `description` (empty for none), `icon`, `actions` (one button in
  the default appearance, two in the card) and `width`.
- **The theme addon** switches between the instances of `DsColors`, `light` and `dark` (rule 4). It
  registers the chosen one in `ThemeData.extensions`, as an app does, and paints the page in that
  theme's `bgDefault`.

The use cases run under `material_ui`'s `MaterialApp`, the Material the widgets are built on; the
Widgetbook shell itself uses the SDK's.

## What it does not show

- **States.** Hover, pressed and focus are seen only by provoking them with the mouse and keyboard
  (ADR 0016, the quiet failure). Their values are checked by the generated style tests in
  `packages/ui_dart/test/`, not here.
- **The token font.** The widgets name `DsFontFamily.sans` (Nunito), but the app bundles no font
  files: adding one means committing the font or fetching it over the network, which nothing has
  decided. Text falls back to Flutter's default font, so type size and weight are right and the face
  is not.

## Checks

CI runs `flutter analyze` and `flutter build web` here, in the `dart` job of
[`.github/workflows/verify.yml`](../../.github/workflows/verify.yml), so a use case that stops
compiling fails before the merge (rule 6).
