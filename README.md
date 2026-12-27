# Design system monorepo

A design-system monorepo with two consumers: a **React library** built on Base UI and **Flutter
widgets** for the mobile apps. Both read the same **design tokens**, authored once as DTCG JSON.
Code is canonical; the Figma file is synced from `main` after each merge.

- **React** (`@ds/react`) re-exports every Base UI component; 42 modules are styled from their Figma
  component sets, each through a CSS Module that reads only tokens.
- **Tokens** (`@ds/tokens`) build to one stylesheet of CSS custom properties and to a committed Dart
  package, `ds_tokens`.
- **Flutter** (`ds_ui`) mirrors React components one by one, only when a screen needs them:
  `DsBadge`, `DsButton`, `DsCard`, `DsCheckbox`, `DsCheckboxChip`, `DsDrawer`, `DsInput`, `DsMeter`, `DsTextArea` and `DsToast` so far. Their style tests are generated from the
  React style contracts, so a CSS change reaches the widget in the same PR.

Scaffolded from [`weave-ds-template`](https://github.com/cris-achiardi/weave-ds-template), without
its contract engine and multi-framework backends.

## Quick start

```bash
pnpm install               # also points git at .githooks (the pre-commit token check)
pnpm verify                # every gate
pnpm dev:storybook         # http://localhost:6006 — the React components
pnpm dev:widgetbook        # the Flutter widgets, in Chrome (needs the Flutter SDK)
pnpm dev:tokens            # rebuild tokens.css and the Dart package on every token change
```

The repo is generic for now (`@ds/*`, `--ds-*`). Brand it once with `pnpm init-ds <name> --dry`,
then `pnpm init-ds <name>` and `pnpm install`.

## What is in the box

|                        |                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `packages/react`       | `@ds/react` — every Base UI component re-exported, plus `TextArea`, `CheckboxChip`, `Card` and `Badge`; 42 modules styled |
| `packages/tokens`      | `@ds/tokens` — DTCG JSON, one file per collection, built to tokens.css                                                    |
| `packages/tokens_dart` | `ds_tokens` — the same tokens for Flutter; generated and committed                                                        |
| `packages/ui_dart`     | `ds_ui` — Flutter widgets mirroring `@ds/react`, styled from `ds_tokens`                                                  |
| `apps/storybook`       | `storybook-web` — stories beside each React component                                                                     |
| `apps/widgetbook`      | Widgetbook app reviewing the Flutter widgets, one folder of use cases each                                                |
| `docs/ADR`             | Decision records, with a generated index                                                                                  |
| `docs/research`        | Pre-decision space: what is measurably true, ending in open questions                                                     |
| `docs/design`          | Design direction: one record per concern — principles, checks, open questions                                             |
| `docs/documentation`   | Plain-language pages for designers                                                                                        |
| `.figma`               | The linked design file and what has been reconciled: components, variables, icons                                         |
| `.claude/skills`       | Agent skills for the Figma ⇄ code cycle (below)                                                                           |
| `scripts`              | Gates, generators and the branding codemod                                                                                |

## The working cycle

Anything structural goes **explore → report → decide (ADR) → build**. Day to day, the agent skills
in `.claude/skills` carry it:

| Skill              | What it does                                                             |
| ------------------ | ------------------------------------------------------------------------ |
| `ds-screen-report` | Mocks an app screen with DS components in Figma and marks every gap      |
| `ds-change`        | Changes a token or a component in code, then syncs Figma after the merge |
| `ds-style-to-css`  | Translates a Figma style into a component's CSS Module                   |
| `ds-connect-app`   | Wires a merged Flutter widget into the consumer apps that need it        |
| `ds-decide`        | Turns a research report's open questions into ADRs                       |
| `ds-figma-*`       | Generate, document and explain components on the Figma canvas            |

Tokens and components ship in separate PRs, tokens first. A new prop or token needs the owner's
approval.

## Gates

```bash
pnpm verify              # the full local gate — run this before pushing
pnpm verify:docs         # every link, path and command named in the docs resolves
pnpm verify:figma        # .figma maps validate against their schemas
pnpm tokens-dart:check   # the committed Dart token package matches the token source
pnpm dart-style-tests    # regenerate the Flutter style tests from their manifests
```

Generated files (ADR and design indexes, prop catalogue, style contracts, Dart tokens and style
tests) are never edited by hand; each has a `:check` that fails when it drifts. CI runs the same set,
plus `flutter analyze`, `flutter test` and `flutter build web` — see
[`.github/workflows/`](./.github/workflows/README.md).

## Working in it

- **[`AGENTS.md`](./AGENTS.md)** — the entry map for agents. ([`CLAUDE.md`](./CLAUDE.md) imports it.)
- **[`packages/react/README.md`](./packages/react/README.md)**,
  **[`packages/tokens/README.md`](./packages/tokens/README.md)** and
  **[`packages/ui_dart/README.md`](./packages/ui_dart/README.md)** — what is decided and what is not.
- **[`docs/ADR/README.md`](./docs/ADR/README.md)** — how decisions are recorded.

Everything is documented next to the thing it governs. Each README is an index for its own
territory; follow the pointer rather than reading everything at once.

## Requirements

Node ≥ 20 (`.nvmrc` pins 24), pnpm 10. The Flutter SDK for the Dart packages and Widgetbook.
