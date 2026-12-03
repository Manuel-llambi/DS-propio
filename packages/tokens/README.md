# @ds/tokens

The design token package. It holds the **token source files**. A build that turns them into one
stylesheet of CSS custom properties is decided but **not implemented yet** (see [The build](#the-build)).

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

Everything is in `tokens/`.

| File                               | Tokens | Type         | Notes                                                         |
| ---------------------------------- | ------ | ------------ | ------------------------------------------------------------- |
| `color-primitives.tokens.json`     | 74     | `color`      | Six 12-step ramps (50–1100), plus white and black             |
| `color-semantic.light.tokens.json` | 51     | `color`      | Roles, as references to primitives                            |
| `color-semantic.dark.tokens.json`  | 51     | `color`      | The same 51 paths, pointed at other steps                     |
| `spacing.tokens.json`              | 18     | `dimension`  |                                                               |
| `size.tokens.json`                 | 15     | `dimension`  |                                                               |
| `border-width.tokens.json`         | 4      | `dimension`  |                                                               |
| `radius.tokens.json`               | 9      | `dimension`  | `full` is 9999px                                              |
| `opacity.tokens.json`              | 8      | `number`     | 0–1. The Figma variable holds the same value as 0–100         |
| `font-family.tokens.json`          | 2      | `fontFamily` | Inter and Roboto Mono, each with a generic fallback           |
| `font-size.tokens.json`            | 10     | `dimension`  |                                                               |
| `line-height.tokens.json`          | 9      | `dimension`  | Absolute, in px                                               |
| `font-weight.tokens.json`          | 4      | `fontWeight` |                                                               |
| `duration.tokens.json`             | 6      | `duration`   |                                                               |
| `z-index.tokens.json`              | 8      | `number`     | Named by role, not by value                                   |
| `breakpoint.tokens.json`           | 5      | `dimension`  | Named by role, not by value                                   |
| `shadow.tokens.json`               | 6      | `shadow`     | Effect styles in Figma; no variable can hold a shadow         |
| `tokens.resolver.json`             | —      | resolver     | Combines the files; `theme` (light, dark) is the one modifier |

A reference is written `{color.primary.700}`. The correspondence to Figma variables is in
[`.figma/maps/tokens.json`](../../.figma/maps/tokens.json).

## Editing

- Edit the JSON directly. It is the source, not generated output.
- A new semantic colour goes in **both** mode files, at the same path.
- A theme changes which primitive a role points at. Do not change a primitive to fix one theme.
- Adding, renaming or removing a token is the owner's decision. Do not add one to fill a gap in a
  component.

## What is not decided

- **How the stylesheet is built** — a hand-written script or a published build tool; nothing is
  implemented yet
- **Outputs beyond the stylesheet** — typed constants, other platforms
- **Validation of shape** — nothing validates the files: a broken reference, mode files that declare
  different paths, or a file that breaks the DTCG schema all pass `pnpm verify`
- **Easing** — no cubicBezier token exists yet
- **Whether a numeric token keeps its value as its name**

## The build

**Not implemented yet.** This package has no build script, so `pnpm build` at the repo root runs
nothing here, no `build/tokens.css` exists, and no component or story can read a token. What the
build must emit, and why, is decided in
[ADR 0009](../../docs/ADR/0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md),
which stays Draft until it is mechanized:

- `color.bg.default` becomes `--ds-color-bg-default`; the prefix comes from `/ds.config.json`.
- A reference stays a reference: `{color.primary.700}` is emitted as `var(--ds-color-primary-700)`.
- Primitives are on `:root`. Each theme is on `[data-ds-theme='<theme>']`, and the default theme is
  also on `:root`. Set the attribute on the root element, or portaled popups keep the default.
- The build fails on a value shape it cannot print; today the files include `shadow` and
  `fontFamily` values as well as the simple ones.

Implementing it is the owner's call; do not add one by default.
