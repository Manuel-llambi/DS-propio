# @ds/tokens

The design token package. It holds the **token source files** and the build that turns them into one
stylesheet of CSS custom properties, `build/tokens.css` (see [The build](#the-build)), and into a
Dart package for Flutter UI components, [`packages/tokens_dart/`](../tokens_dart/README.md) (see
[The Dart package](#the-dart-package)).

## What is decided

| Fact                                                          | Where it is recorded                                                                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Tokens are DTCG 2025.10 JSON, one file per collection         | [ADR 0007](../../docs/ADR/0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md)                           |
| Two tiers; semantic colour references primitives; path naming | [ADR 0008](../../docs/ADR/0008-two-token-tiers-semantic-colour-references-primitives.md)                              |
| These files are canonical for values; Figma is downstream     | [`.figma/README.md`](../../.figma/README.md)                                                                          |
| The custom-property prefix comes from `/ds.config.json`       | `tokenPrefix` — never hard-code it                                                                                    |
| The build also emits a Dart package, committed to git         | [ADR 0013](../../docs/ADR/0013-tokens-also-build-to-a-dart-package-for-ui-components.md)                              |
| Typography roles are composite tokens aliasing the primitives | [ADR 0021](../../docs/ADR/0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md) |

Both records are **Draft**. The values and the names were proposed during one working session and
have not been reviewed as a set.

## What is here

The sources are in `tokens/`; the build script is in `scripts/`; the generated stylesheet lands in
`build/`, which is git-ignored.

| File                               | Tokens | Type         | Notes                                                                        |
| ---------------------------------- | ------ | ------------ | ---------------------------------------------------------------------------- |
| `color-primitives.tokens.json`     | 158    | `color`      | Thirteen 12-step ramps (50–1100), plus white and black                       |
| `color-semantic.light.tokens.json` | 51     | `color`      | Roles, as references to primitives                                           |
| `color-semantic.dark.tokens.json`  | 51     | `color`      | The same 51 paths, pointed at other steps                                    |
| `spacing.tokens.json`              | 18     | `dimension`  |                                                                              |
| `size.tokens.json`                 | 18     | `dimension`  |                                                                              |
| `border-width.tokens.json`         | 4      | `dimension`  |                                                                              |
| `radius.tokens.json`               | 9      | `dimension`  | `full` is 9999px                                                             |
| `opacity.tokens.json`              | 8      | `number`     | 0–1. The Figma variable holds the same value as 0–100                        |
| `font-family.tokens.json`          | 2      | `fontFamily` | Nunito and Roboto Mono, each with a generic fallback                         |
| `font-size.tokens.json`            | 10     | `dimension`  |                                                                              |
| `line-height.tokens.json`          | 9      | `dimension`  | Absolute, in px                                                              |
| `font-weight.tokens.json`          | 4      | `fontWeight` |                                                                              |
| `duration.tokens.json`             | 6      | `duration`   |                                                                              |
| `z-index.tokens.json`              | 8      | `number`     | Named by role, not by value                                                  |
| `breakpoint.tokens.json`           | 5      | `dimension`  | Named by role, not by value                                                  |
| `panel-width.tokens.json`          | 3      | `dimension`  | Named by role, not by value. Drawer's and Dialog's widths, measured in Figma |
| `shadow.tokens.json`               | 6      | `shadow`     | Effect styles in Figma; no variable can hold a shadow                        |
| `typography.tokens.json`           | 8      | `typography` | Roles `title.lg`–`xs`, `body.md`/`sm`, `label.md`/`sm`; every field an alias |
| `tokens.resolver.json`             | —      | resolver     | Combines the files; `theme` (light, dark) is the one modifier                |

A reference is written `{color.primary.700}`. The correspondence to Figma variables is in
[`.figma/maps/tokens.json`](../../.figma/maps/tokens.json).

## Editing

- Edit the JSON directly. It is the source, not generated output.
- A new semantic colour goes in **both** mode files, at the same path.
- A theme changes which primitive a role points at. Do not change a primitive to fix one theme.
- A typography role holds no value of its own: each of `fontFamily`, `fontSize`, `lineHeight` and
  `fontWeight` is an alias of an existing primitive, and a role carries no colour. A role that needs
  a value that does not exist waits for that primitive
  ([ADR 0021](../../docs/ADR/0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)).
- Adding, renaming or removing a token is the owner's decision. Do not add one to fill a gap in a
  component.

## What is not decided

- **How the Dart package is versioned** — it is built and committed
  ([ADR 0013](../../docs/ADR/0013-tokens-also-build-to-a-dart-package-for-ui-components.md)), but
  `version: 0.0.0` is a placeholder and no tagging scheme exists. Other platforms (TypeScript
  constants, native) are not decided
- **Validation against the DTCG schema** — the build fails on a broken reference, a reference cycle,
  mode files that declare different paths, a token with no type and a value shape it cannot print,
  but nothing checks the files against the DTCG JSON schema itself
- **Easing** — no cubicBezier token exists yet
- **Whether a numeric token keeps its value as its name**

## The build

```bash
pnpm build                          # at the repo root: runs this package's build, among others
pnpm --filter @ds/tokens build      # this package only
pnpm dev:tokens                     # at the repo root: rebuild on every source change
```

[`scripts/build.mjs`](./scripts/build.mjs) is a hand-written Node script with no dependencies. It
reads `tokens/tokens.resolver.json`, loads every source of every set and every modifier context, and
writes `build/tokens.css`, exported under the package's `tokens.css` subpath. The output is generated and
git-ignored; never edit it. What it emits, and why, is decided in
[ADR 0009](../../docs/ADR/0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md):

- `color.bg.default` becomes `--ds-color-bg-default`; the prefix comes from `/ds.config.json`.
- A reference stays a reference: `{color.primary.700}` is emitted as `var(--ds-color-primary-700)`.
- Values as authored: `px`, `ms`, unitless numbers, hex; a colour with alpha is `rgb(r g b / a)`.
- Set tokens are on `:root`. Each theme is on `[data-ds-theme='<theme>']`, and the default theme is
  also on `:root`; its block comes first, so an explicit attribute on the root element wins. Set the
  attribute on the root element, or portaled popups keep the default.

Shapes ADR 0009 does not spell out are printed in their standard CSS form:

| `$type`      | Emitted as                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `fontFamily` | A comma-separated list; family names double-quoted, generic families (`sans-serif`) bare        |
| `fontWeight` | The number                                                                                      |
| `number`     | The number, unitless (opacity stays 0–1, z-index an integer)                                    |
| `shadow`     | `box-shadow` syntax, `[inset] x y blur spread colour`; several layers comma-separated, in order |
| `typography` | Four properties, not one: `<name>-font-family`, `-font-size`, `-line-height`, `-font-weight`    |

A typography role (ADR 0021, rule 6) has no single CSS value except the `font` shorthand, which
also resets `font-style`, `font-variant` and other properties the role does not name, so it is not
emitted. `typography.title.md` becomes `--ds-typography-title-md-font-family:
var(--ds-font-family-sans);` and three more properties, each a `var()` of the primitive its field
aliases. There is no `--ds-typography-title-md`. Nothing stops a consumer from mixing the properties
of two roles.

The build exits non-zero, listing every problem, on: a reference to a path that does not exist (in
any theme), a reference cycle, a token with no resolvable `$type`, a reference to a token of another
type, a value shape it cannot print, a path declared twice, theme files that declare different
paths, two paths that would print the same property name, and a typography role that is missing a
field, has a field other than the four, has a field that is not an alias, has a field that aliases a
token of the wrong type (`fontSize` and `lineHeight` a `dimension`, `fontWeight` a `fontWeight`,
`fontFamily` a `fontFamily`), or is itself an alias of another role. It never skips a token. Output is
deterministic: names in code-point order, LF endings, no timestamps or paths.

Loading the resolver, the reference checks and the CSS value printing are in
[`scripts/resolve.mjs`](./scripts/resolve.mjs), which `build.mjs` imports. It is exported as
`@ds/tokens/resolve` so another workspace package resolves tokens with the same code instead of its
own: `resolveTokens(resolverPath)` returns the merged sets and one namespace per theme, and
`cssSerializers`, `typeOf` and `printAll` print a value the way `tokens.css` does.

The tests are in [`tests/tokens-build.test.mjs`](../../tests/tokens-build.test.mjs) and
[`tests/tokens-resolve.test.mjs`](../../tests/tokens-resolve.test.mjs).

## The Dart package

The same `pnpm build` writes `lib/` of [`packages/tokens_dart/`](../tokens_dart/README.md), from the
same resolved token set, and writes neither output if either fails. The generated Dart is committed;
`pnpm tokens-dart:check` regenerates it in memory and fails if the committed files differ, or if
`pubspec.yaml` names another package. Before that, a pre-commit hook installed by `pnpm install` stops
a commit that touches the tokens while the Dart package is stale, regenerates it and asks you to
review and add it
([ADR 0017](../../docs/ADR/0017-a-pre-commit-hook-stops-a-commit-whose-generated-token-package-is-stale.md));
the check in CI stays the final barrier. What it emits, and why, is decided in
[ADR 0013](../../docs/ADR/0013-tokens-also-build-to-a-dart-package-for-ui-components.md):

- The package is `<name>_tokens` and every class carries the prefix `<Name>`, both from `name` in
  `/ds.config.json` (today `ds_tokens`, `DsColors`).
- Set tokens of `$type` `color` are the **primitives**: members of `_DsPrimitives`, a class private
  to the generated library, so no consumer can import one. Only the primitives some public value
  reaches are emitted; an unreachable private constant is dead code.
- The `theme` modifier is `DsColors extends ThemeExtension<DsColors>`: one `final Color` field per
  role, one `static const` instance per context (`light`, `dark`), and `fallback`, the resolver's
  default context. A role that references a primitive is emitted as `_DsPrimitives.<member>`, never
  as the literal; a raw role (`color.bg.backdrop`) is emitted as its literal.
- Every other collection is a public `abstract final class` named `Ds` + the collection key in
  PascalCase (`z-index` → `DsZIndex`), with one `static const` per token.

**Member names.** A member is the camelCase of the token's path **below the collection**, splitting
on `-` and `_`: `color.bg.default` → `bgDefault`, `z-index.popover` → `popover`. A name that would
start with a digit takes the **first letter of the collection key** as a prefix: `spacing.16` →
`DsSpacing.s16`, `radius.12` → `DsRadius.r12`, `opacity.50` → `DsOpacity.o50`, `breakpoint.2xl` →
`DsBreakpoint.b2xl`.

| `$type`      | Dart type         | Emitted as                                                                               |
| ------------ | ----------------- | ---------------------------------------------------------------------------------------- |
| `color`      | `Color`           | `Color(0xAARRGGBB)`; alpha 0–1 is rounded to the nearest of 256 steps                    |
| `dimension`  | `double`          | Logical pixels, 1 px = 1 logical px; any unit other than `px` fails                      |
| `number`     | `double`          | The number (`z-index` too)                                                               |
| `fontWeight` | `FontWeight`      | `FontWeight.w100` to `w900`; any other weight fails                                      |
| `fontFamily` | `String`          | The first family only; the fallbacks are the platform's business                         |
| `duration`   | `Duration`        | `Duration(milliseconds: n)`; `s` is converted; a fraction of a millisecond fails         |
| `shadow`     | `List<BoxShadow>` | One `BoxShadow` per layer, in order; an `inset` layer fails, Flutter has no inset shadow |
| `typography` | `TextStyle`       | A `TextStyle` of the primitives' constants, in `DsTypography`; see below                 |

A typography role is a member of `DsTypography` (`typography.title.md` → `DsTypography.titleMd`),
built from the primitives' constants:

```dart
static const TextStyle titleMd = TextStyle(
  fontFamily: DsFontFamily.sans,
  fontSize: DsFontSize.f20,
  height: DsLineHeight.l28 / DsFontSize.f20,
  fontWeight: DsFontWeight.f700,
);
```

`TextStyle.height` is a multiple of the font size, not a length, so it is the line-height primitive
divided by the font-size primitive: the expression stays a constant, `fontSize * height` gives back
the line height in logical pixels, and it is how the widgets of `ds_ui` already write it. A role is
exactly as expressible as its primitives: a `rem` font size fails here as it does for the primitive.

The Dart build fails on everything the CSS build fails on, and also on: two paths that would produce
the same identifier in one class, two collections that would produce the same class, an identifier
that is a Dart reserved word or an `Object` member, a set token that references a theme role (a
constant cannot depend on the theme), a theme token that is not a colour, more than one modifier, and
every value in the table above that Flutter cannot express.

The Storybook preview imports `tokens.css`, and `Button`'s stylesheet in `@ds/react` reads it. A
consumer of `@ds/react` has to import it too; nothing tells them so yet.
