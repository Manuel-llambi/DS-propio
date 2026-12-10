# @ds/tokens

The design token package. It holds the **token source files** and the build that turns them into one
stylesheet of CSS custom properties, `build/tokens.css` (see [The build](#the-build)).

## What is decided

| Fact                                                          | Where it is recorded                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Tokens are DTCG 2025.10 JSON, one file per collection         | [ADR 0007](../../docs/ADR/0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md) |
| Two tiers; semantic colour references primitives; path naming | [ADR 0008](../../docs/ADR/0008-two-token-tiers-semantic-colour-references-primitives.md)    |
| These files are canonical for values; Figma is downstream     | [`.figma/README.md`](../../.figma/README.md)                                                |
| The custom-property prefix comes from `/ds.config.json`       | `tokenPrefix` — never hard-code it                                                          |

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
| `tokens.resolver.json`             | —      | resolver     | Combines the files; `theme` (light, dark) is the one modifier                |

A reference is written `{color.primary.700}`. The correspondence to Figma variables is in
[`.figma/maps/tokens.json`](../../.figma/maps/tokens.json).

## Editing

- Edit the JSON directly. It is the source, not generated output.
- A new semantic colour goes in **both** mode files, at the same path.
- A theme changes which primitive a role points at. Do not change a primitive to fix one theme.
- Adding, renaming or removing a token is the owner's decision. Do not add one to fill a gap in a
  component.

## What is not decided

- **Outputs beyond the stylesheet** — a Dart package for UI components is decided in
  [ADR 0013](../../docs/ADR/0013-tokens-also-build-to-a-dart-package-for-ui-components.md) (Draft, not
  built yet); its versioning is not decided. Other typed constants and platforms are not decided
- **Validation against the DTCG schema** — the build fails on a broken reference, a reference cycle,
  mode files that declare different paths, a token with no type and a value shape it cannot print,
  but nothing checks the files against the DTCG JSON schema itself
- **Easing** — no cubicBezier token exists yet
- **Whether a numeric token keeps its value as its name**

## The build

```bash
pnpm build                          # at the repo root: runs this package's build, among others
pnpm --filter @ds/tokens build      # this package only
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

The build exits non-zero, listing every problem, on: a reference to a path that does not exist (in
any theme), a reference cycle, a token with no resolvable `$type`, a reference to a token of another
type, a value shape it cannot print, a path declared twice, theme files that declare different
paths, and two paths that would print the same property name. It never skips a token. Output is
deterministic: names in code-point order, LF endings, no timestamps or paths.

The tests are in [`tests/tokens-build.test.mjs`](../../tests/tokens-build.test.mjs).

The Storybook preview imports `tokens.css`, and `Button`'s stylesheet in `@ds/react` reads it. A
consumer of `@ds/react` has to import it too; nothing tells them so yet.
