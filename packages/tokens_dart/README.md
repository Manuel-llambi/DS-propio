# ds_tokens (Dart)

The design tokens as a Flutter package, for **UI components** in a Flutter app. It is the second
output of the token build, decided in
[ADR 0013](../../docs/ADR/0013-tokens-also-build-to-a-dart-package-for-ui-components.md); the first
is the stylesheet in [`packages/tokens/`](../tokens/README.md). Both come from the same sources and
the same resolver, so a token changes in both at once.

## What is here

| Path           | Written by                   | What it is                                                        |
| -------------- | ---------------------------- | ----------------------------------------------------------------- |
| `lib/`         | `pnpm build` — **generated** | The entry library, named after the package; it exports `lib/src/` |
| `lib/src/`     | `pnpm build` — **generated** | `tokens.g.dart`: every class below                                |
| `pubspec.yaml` | hand                         | Package name, SDK constraint, dependencies                        |
| `.gitignore`   | hand                         | What `flutter pub get` writes: `.dart_tool/`, `pubspec.lock`      |

Everything under `lib/` is generated and **committed**, because pub installs a `git:` dependency by
copying the repository and never runs Node. Never edit it: change the token sources in
`packages/tokens/tokens/` and run `pnpm build`. `pnpm tokens-dart:check` fails, locally and in CI,
when what is committed differs from what the build would generate.

## The surface

| Class                                  | Holds                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| `DsColors`                             | The semantic colour roles, a `ThemeExtension`; `light`, `dark` and `fallback` |
| `DsSpacing`, `DsRadius`, `DsShadow`, … | One `abstract final class` per collection that is not colour                  |

The colour **primitives** are not public: they live in a class private to the generated library,
and the roles point at them. A Flutter UI reads a role, never a ramp step. How names and types are
derived from the token paths is in [`packages/tokens/README.md`](../tokens/README.md#the-dart-package).

## Consuming it

While the app is developed next to this repository, depend on it by path:

```yaml
dependencies:
  ds_tokens:
    path: <path to this repository>/packages/tokens_dart
```

Later, by git, pinned to a tag or a commit:

```yaml
dependencies:
  ds_tokens:
    git:
      url: <repository url>
      path: packages/tokens_dart
      ref: <tag or commit>
```

Then register the colours and read them:

```dart
import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

final theme = ThemeData(extensions: const [DsColors.light]);
final dark = ThemeData(extensions: const [DsColors.dark]);

// In a widget:
final colors = Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
final padding = EdgeInsets.all(DsSpacing.s16);
```

`DsColors` extends the `ThemeExtension` of the `material_ui` package, which is where Material lives
since Flutter 3.47; the SDK's own `package:flutter/material.dart` is deprecated, and its
`ThemeExtension` is a different class that `material_ui`'s `ThemeData` does not accept.

## Checking it locally

```bash
cd packages/tokens_dart
flutter pub get
flutter analyze
```

CI runs the same two commands in the `dart` job of
[`.github/workflows/verify.yml`](../../.github/workflows/verify.yml).

## What is not decided

- **Versioning** — `version: 0.0.0` in `pubspec.yaml` means "no release yet", not a scheme. How the
  package is versioned and tagged is open (ADR 0013).
- **Which collections a Flutter UI should use** — `breakpoint`, `z-index` and `panel-width` are
  published because every non-colour collection is, but nothing says how they map to Flutter.
