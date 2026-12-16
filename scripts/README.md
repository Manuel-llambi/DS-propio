# `scripts/`

Repo-wide scripts — the ones that operate on the whole repository rather than on one package.

Every script here is plain Node with no build step, run through a `pnpm` alias. Each one carries a
header comment saying **what it catches that nothing else would** — that is the test for whether it
earns a place in `pnpm verify`.

## What is here

| Script                                             | Command                                                  | Kind      | What it is for                                                                                                                                             |
| -------------------------------------------------- | -------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`init-ds.mjs`](./init-ds.mjs)                     | `pnpm init-ds <name> [--dry]`                            | codemod   | Brand the repo **once**: package scope, token prefix and data-attribute prefix together                                                                    |
| [`verify-docs.mjs`](./verify-docs.mjs)             | `pnpm verify:docs`                                       | **gate**  | Every link, path and `pnpm` command named in the docs resolves, and every directory is covered by a doc                                                    |
| [`adr-index.mjs`](./adr-index.mjs)                 | `pnpm adr-index` / `pnpm adr-index:check`                | generator | The ADR index, derived from the records themselves                                                                                                         |
| [`design-index.mjs`](./design-index.mjs)           | `pnpm design-index` / `pnpm design-index:check`          | generator | The design-record index, derived from the records; the check also fails a record missing a required section                                                |
| [`prop-catalogue.mjs`](./prop-catalogue.mjs)       | `pnpm prop-catalogue` / `pnpm prop-catalogue:check`      | generator | The prop surface of the React library, read from its types; the check is a **gate** on any change to it                                                    |
| [`style-contract.mjs`](./style-contract.mjs)       | `pnpm style-contract` / `pnpm style-contract:check`      | generator | Each component's style, read from its CSS Module (ADR 0014); the check is a **gate** on any style change                                                   |
| [`dart-style-tests.mjs`](./dart-style-tests.mjs)   | `pnpm dart-style-tests` / `pnpm dart-style-tests:check`  | generator | Each Flutter widget's style tests, from its manifest and its React module's style contract (ADR 0015); the check is a **gate** on a cell no manifest sorts |
| [`verify-figma.mjs`](./verify-figma.mjs)           | `pnpm verify:figma`                                      | **gate**  | `.figma/maps/*.json` validate against their schemas, and claim no code path they lack                                                                      |
| [`pre-commit.mjs`](./pre-commit.mjs)               | run by [`.githooks/pre-commit`](../.githooks/pre-commit) | hook      | When a commit touches the token sources, their build or the Dart package and that package is stale: regenerates it and stops the commit (ADR 0017)         |
| [`install-git-hooks.mjs`](./install-git-hooks.mjs) | `prepare`, on every `pnpm install`                       | installer | Points `core.hooksPath` at `.githooks/`; does nothing outside a git work tree and never fails the install (ADR 0017)                                       |
| [`watch-tokens.mjs`](./watch-tokens.mjs)           | `pnpm dev:tokens`                                        | dev       | Rebuilds `tokens.css` and the Dart package whenever a token source or `ds.config.json` changes                                                             |

`style-contract.mjs` has its file shape beside it, [`style-contract.schema.json`](./style-contract.schema.json),
which the tests validate every generated contract against.

`dart-style-tests.mjs` reads a manifest per widget; its format — including the optional `props`
entry of a compound module, valued states such as `type=success`, per-axis `notApplicable` such as
`borderColor[appearance=card]`, and the axis-name suffix on an enum value that is a Dart reserved
word — is documented in [`packages/ui_dart/README.md`](../packages/ui_dart/README.md), under
`DsToast` and "How the style tests are generated".

A script that belongs to one package lives in that package. The token build, for one, is
[`packages/tokens/scripts/build.mjs`](../packages/tokens/scripts/build.mjs), run by `pnpm build`;
with `--check` it is also the **gate** `pnpm tokens-dart:check`, which fails when the committed Dart
package differs from what the build would generate.

So is the MCP server's data bundle,
[`packages/mcp/scripts/bundle-data.mjs`](../packages/mcp/scripts/bundle-data.mjs): `pnpm mcp-data`
writes it, and `pnpm mcp-data:check` is the **gate** that fails when the committed bundle differs from
what the props, style contracts, tokens, Figma maps and records would produce (ADR 0018).

## The rule these follow

A gate belongs here when its breach **produces no error anywhere else**. A malformed `.figma` map
breaks no build. A link pointing at a deleted file renders fine. A missing ADR row leaves every tool
green. That invisibility is the entire justification — a check for something the compiler already
catches is noise.

The corollary: **a gate must run in CI, not only in `pnpm verify`.** A rule enforced only by
`verify` is enforced on whichever machine happens to run it. See
[`.github/workflows/`](../.github/workflows/README.md).

## `init-ds` is different, and runs once

It is a codemod, not a check. It rewrites the package scope (`@ds/*`), the CSS custom-property
prefix (`--ds-*`) and the data-attribute prefix (`data-ds-*`) **together**, because they are one
decision in three syntaxes. It also renames the Dart packages (`ds_tokens`, `ds_ui`) with every snake-case
name and file name that carries the brand (`ds_button.dart`), and the Dart class prefix (`DsColors`, `DsButton`, in
`.dart` and `.md` files only). Renaming one by hand leaves a repo that builds green and is wrong.

`/ds.config.json` is the source of truth for that identity; `init-ds` rewrites it and every
reference to it. Run `--dry` first. CI runs the whole codemod on a matrix of names and asserts the
renamed repo is still green, so the rename cannot rot.

After branding, `pnpm init-ds --check` looks for stragglers using the same rename rules and the same
file traversal as the codemod. It does not mutate files.

Skill names under `.claude/skills/` (`ds-decide`) are agent tooling, not the brand, and are not
renamed.
