# `.github/workflows/`

Continuous integration. The place a gate becomes enforcement rather than a suggestion.

The scripts themselves live in [`scripts/`](../../scripts/README.md); this directory only decides
**when they run and on what**.

## What is here

| Workflow                     | Jobs                        | What it protects                                                                         |
| ---------------------------- | --------------------------- | ---------------------------------------------------------------------------------------- |
| [`verify.yml`](./verify.yml) | `verify`, `dart`, `init-ds` | Repository checks, the Dart packages and the Widgetbook app, and branding codemod health |

### `verify`

Runs the same set of gates as `pnpm verify`, one step per gate, each with a comment stating what
that gate catches that nothing else would — then builds Storybook, which `pnpm verify` does not.

Steps are separate rather than one `pnpm verify` call on purpose: a failure names itself in the
GitHub UI without anyone reading a log.

**A gate must not depend on anything produced later in its own chain.** The `init-ds` job below runs
the real `pnpm verify` on a clean checkout, which is what catches a gate that accidentally needs
build output.

### `dart`

Installs Flutter (stable), then, in order:

- [`packages/tokens_dart/`](../../packages/tokens_dart/README.md): `flutter pub get` and
  `flutter analyze`, failing on any issue, infos included (ADR 0013, rule 8). Node cannot tell
  whether the generated Dart compiles; this is the only step that does.
- [`packages/ui_dart/`](../../packages/ui_dart/README.md): `flutter analyze` the same way, and
  `flutter test` (ADR 0015, rule 7), which runs the style tests generated from each widget's
  contract: the step that fails when a widget draws another token than its React counterpart.
- [`apps/widgetbook/`](../../apps/widgetbook/README.md): `flutter analyze` and `flutter build web`
  (ADR 0016, rule 6), so a use case that no longer compiles fails before the merge.

It is its own job because it needs the Flutter SDK and nothing from Node. Whether the committed Dart
is up to date is a pair of separate gates in `verify`: `pnpm tokens-dart:check` for the token
package and `pnpm dart-style-tests:check` for the generated widget tests. A local pre-commit hook
catches a stale token package earlier (ADR 0017), but it can be skipped; `tokens-dart:check` here is
the final barrier.

### `init-ds`

A matrix that runs `pnpm init-ds <name>` on a clean checkout, then asserts the **renamed** repo is
still green and that no stragglers of the old prefix survive.

The codemod runs once per project, so in normal use it is never exercised again. This job is the
only reason it stays correct. **Delete the job once the repo has been branded** — `init-ds` refuses
to run twice, so the job would fail from then on.

## Why gates live here and not only in `pnpm verify`

**A rule whose breach produces no build error has to be gated in CI, or it is enforced on whichever
machine happens to run `verify`.**

That is why the two lists must stay in step: a gate added to `package.json` and not to `verify.yml`
protects the author and nobody else. When you add one, add it in both places, with a comment here
saying what it catches.

## What is deliberately absent

No deploy, no release, no publish workflow. Nothing is released yet — `@ds/react` has no build step for publishing — and an unused
publish pipeline is a thing that breaks quietly and is discovered on the day it is first needed.
