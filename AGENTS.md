# AGENTS.md

Guidance for coding agents working in this repository. This is the single source; the root
[`CLAUDE.md`](./CLAUDE.md) only imports it, so Claude Code and every other agent read the same file.

## First rule: modular context, loaded on demand

Pull the right context at the right time — not everything up front. Every piece of this system's
documentation is a **module**: each ADR, each README beside the thing it governs, each skill. Load a
module only when the task actually needs the decision or detail it holds.

In particular, **do not read all the ADRs at startup** — read the one that governs the surface you
are about to touch, when you are about to touch it.

This is deliberate **progressive disclosure**
([ADR 0001](./docs/ADR/0001-every-layer-is-self-describing.md)): the entry map stays small and you
descend into a module only when you are in its territory.

## What this is

A **design-system monorepo at an early state**: governance, documentation layers, Figma wiring, CI
and tooling are in place. The component library **re-exports every Base UI component** and adds four of its own, `TextArea`
(ADR 0012), `CheckboxChip` (ADR 0019), `Card` (ADR 0020) and `Badge` (ADR 0022); every component module is styled with a CSS Module (42 so far), and a few have props of
our own (`Button`'s `variant` and `size`, ADR 0011; the rest, such as `Input`'s `leadingIcon` and
`Toast.Root`'s `appearance`, recorded in `packages/react/README.md`). The tokens are **DTCG source files built to one stylesheet of CSS custom
properties**, and to a committed Dart package for Flutter UI components (ADR 0013). Flutter widgets
that mirror the React components live in their own Dart package, added one by one as screens need
them (`DsBadge`, `DsButton`, `DsCard`, `DsCheckbox`, `DsCheckboxChip`, `DsDrawer`, `DsInput`, `DsMeter`, `DsTextArea` and `DsToast` so far, ADR 0015), and are reviewed in a Widgetbook app (ADR 0016).

```
packages/react/    @ds/react  — React component library. Base UI re-exported, one folder each; 42 styled
packages/tokens/   @ds/tokens — design tokens as DTCG JSON, one file per collection, built to tokens.css
packages/tokens_dart/ ds_tokens — the same tokens as a Flutter package; lib/ is generated and committed
packages/ui_dart/  ds_ui — Flutter widgets mirroring @ds/react, styled from ds_tokens; style tests generated
packages/mcp/      @ds/mcp — read-only MCP server serving the props, tokens and records to agents (ADR 0018)
apps/storybook/    storybook-web — preview app, globs the stories beside each component in packages/react
apps/widgetbook/   Widgetbook app reviewing the widgets of packages/ui_dart, one folder of use cases each
docs/research/     pre-decision: what is measurably true
docs/ADR/          post-decision: what we decided and why
docs/design/       design direction: how a screen should look, one record per concern
docs/documentation/ plain-language explanations for designers
.figma/            which design file we read, and what has been reconciled
.claude/skills/    agent skills for this repo
scripts/           repo-wide gates, generators and the branding codemod
.githooks/         versioned git hooks; `pnpm install` points core.hooksPath here (ADR 0017)
```

`@ds/react` keeps Base UI's API except for the props of our own it lists **on purpose**, and `@ds/tokens` builds one stylesheet and one Dart
package and nothing more **on purpose**; their READMEs list what is undecided: [`packages/react/README.md`](./packages/react/README.md) and
[`packages/tokens/README.md`](./packages/tokens/README.md). Two constraints bind work there:

- **Base UI is the behaviour layer for `@ds/react`, and each component is a pass-through until it is
  deliberately styled** ([ADR 0003](./docs/ADR/0003-the-library-re-exports-base-ui-entry-points-unchanged.md)).
  Do not add another runtime dependency, placeholder styles, or props of our own without being
  asked.
- **Do not invent tokens, token tiers, naming rules or a build pipeline.** The token set in
  `packages/tokens/tokens/` was authored with its owner
  ([ADR 0007](./docs/ADR/0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md),
  [ADR 0008](./docs/ADR/0008-two-token-tiers-semantic-colour-references-primitives.md)); adding to
  it, renaming in it or building from it is the owner's call, because an invented token looks
  authoritative and nobody re-checks it.

The working arc for anything structural is:

> **explore → report → decide (ADR) → build**

Exploring the design source and writing up what is there are done by hand. `ds-decide` turns a
report's open questions into a record.

## Origin

Scaffolded on 2026-11-14 from
[`weave-ds-template`](https://github.com/cris-achiardi/weave-ds-template), keeping its governance,
documentation layers and gates. Its contract engine — agnostic component contracts, the framework
emitters, the Vue / Angular / web-component backends, the sandboxes and the prop glossary — was
**deliberately left out**. Do not reintroduce any of it by default; that would be a decision, and it
belongs in an ADR.

## Branding

The repo is generic for now (`@ds/*`, `--ds-*`, `data-ds-*`). It gets branded **once**, before
anything is styled:

```bash
pnpm init-ds <name> --dry   # inspect
pnpm init-ds <name>         # apply, then pnpm install
```

The scope, the token prefix and the data-attribute prefix are one decision in three syntaxes and
must move together. `/ds.config.json` is the single source of truth; never hard-code a prefix
anywhere else.

## Commands

```bash
pnpm dev:storybook       # Storybook; STORYBOOK_PORT overrides the default 6006
pnpm dev:widgetbook      # Widgetbook in Chrome via flutter run; WIDGETBOOK_DEVICE picks another device
pnpm dev:tokens          # rebuild tokens.css and the Dart package on every token source change
pnpm build               # runs `build` in every package that defines one: tokens.css and the Dart package
pnpm verify              # the full local gate — run this before pushing

pnpm adr-index           # regenerate the ADR index from the records — never edit it by hand
pnpm design-index        # regenerate the design-record index — never edit it by hand
pnpm prop-catalogue      # regenerate the prop catalogue from the library's types — never edit it by hand
pnpm style-contract      # regenerate each component's style contract from its CSS Module — never edit it by hand
pnpm dart-style-tests    # regenerate each Flutter widget's style tests from its manifest — never edit them by hand
pnpm tokens-dart:check   # the committed Dart token package matches what `pnpm build` would generate
pnpm mcp-data           # regenerate the MCP server's data bundle from the artifacts — never edit it by hand
pnpm verify:docs         # every link, path and command in the docs resolves
pnpm verify:figma        # .figma/maps validate against their schemas
```

`pnpm install` also installs a pre-commit hook that stops a commit whose generated Dart token package
is stale, regenerates it and asks you to review and add it
([ADR 0017](./docs/ADR/0017-a-pre-commit-hook-stops-a-commit-whose-generated-token-package-is-stale.md)).

`pnpm verify` chains: `format:check → lint → typecheck → prop-catalogue:check → style-contract:check →
dart-style-tests:check → adr-index:check → design-index:check → tokens-dart:check → mcp-data:check →
verify:docs → verify:figma → build → test`. Flutter's own checks (`flutter analyze`, `flutter test`, `flutter build web`)
need the Flutter SDK and run in CI's `dart` job; see each Dart package's README to run them locally.

## Governance lives in the ADRs — consult the one your task touches

[`docs/ADR/README.md`](./docs/ADR/README.md) is the index that routes you there.

- **Decision vs contract.** An ADR records the _decision_ and stays agnostic; the schemas, scripts
  and generated files that realize it are its **contracts**, they live with the code they govern,
  and the ADR _links_ them in a `## Contract` table.
- **Pre-v0 status policy.** Before the first release, records are edited in place and most stay
  **Draft**. Only decisions **already mechanized in code** are Accepted. At v0 the
  supersede-don't-edit discipline switches on.

Working against an accepted ADR without updating it is a defect, not a shortcut.

## When to read what

| Read it when                                           | File                                                                                               |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Explaining any of this to a designer                   | `docs/documentation/` — plain language. Explanation, not spec: where they disagree, the spec wins. |
| Authoring or changing a component                      | `packages/react/README.md`                                                                         |
| Working on tokens                                      | `packages/tokens/README.md`                                                                        |
| Working on the MCP server or its data bundle           | `packages/mcp/README.md`                                                                           |
| Mapping an app screen image to the DS and its gaps     | the `ds-screen-report` skill — mockup with DS instances, gaps marked, writes only the report page  |
| Changing or creating a token or a component            | the `ds-change` skill — the Figma ⇄ code cycle, Figma synced only after the merge                  |
| Connecting a merged `ds_ui` widget to an app           | the `ds-connect-app` skill — the app's adoption table says where it goes                           |
| Adding or changing a story, or the preview app         | `apps/storybook/README.md`                                                                         |
| Authoring or changing a Flutter widget                 | `packages/ui_dart/README.md`, and `apps/widgetbook/README.md` for its use cases                    |
| Translating a style JSON into a component's CSS        | the `ds-style-to-css` skill                                                                        |
| Reading the design source                              | `.figma/README.md`                                                                                 |
| Designing or reviewing a screen, or a component's look | `docs/design/README.md` — start at `design-priorities`                                             |
| Writing up what you found                              | `docs/research/README.md`                                                                          |
| Recording a decision                                   | `docs/ADR/README.md`, and the `ds-decide` skill                                                    |
| Adding a gate or a CI step                             | `scripts/README.md` and `.github/workflows/README.md`                                              |

## Two rules about enforcement

- **A rule whose breach produces no build error has to be gated in CI, not only in `pnpm verify`** —
  otherwise it is enforced on whichever machine happens to run verify. Equally: a build step that
  throws must reach a non-zero exit, or CI stays green on a failed build.
- **A gate that fails on everything on day one gets switched off, and a switched-off gate protects
  nothing.** A new check starts as a report; promoting it to a gate is deliberate work, done against
  a clean baseline.

## Honesty rules for generated and authored artifacts

- **Never hand-edit a generated region.** The ADR and design indexes, the prop catalogue and the
  style contracts are regenerated by their scripts, and the `:check` variants fail the build when
  they drift.
- **Generated output must be deterministic.** Fixed code-point comparators, never `localeCompare`;
  sorted directory reads, never filesystem order; nothing machine-specific in any output.
- **A gap is a finding, not a blank to fill.** `code: null`, `key: null`, "nothing yet" — these
  record _not measured yet_, which is more useful than a confident guess, because a guess never gets
  revisited.
- **Never invent a part, a state, an accessibility claim or a token to fill a field.** An empty
  field is an honest "not decided". A plausible wrong one passes every check in this repo and
  misleads every reader after you.
