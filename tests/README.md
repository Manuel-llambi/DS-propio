# `tests/`

Repo-level tests, run by `pnpm test` (Vitest). They cover the repository's own tooling, not
components — component tests will live beside the components in `packages/react`.

| Test                                                   | What it protects                                                                                                                                                                                                  |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`init-ds.test.mjs`](./init-ds.test.mjs)               | `pnpm init-ds --check` flags every old-prefix syntax, the Dart package and class prefix included, and leaves skill names be                                                                                       |
| [`tokens-build.test.mjs`](./tokens-build.test.mjs)     | The token build emits references as `var()`, alpha colours as `rgb()`, theme blocks in order, and exits non-zero on a broken token set; the Dart output's types, private primitives, theme instances and failures |
| [`style-contract.test.mjs`](./style-contract.test.mjs) | Every selector form of the style-contract vocabulary, every failure form, shorthand expansion, tagged values, determinism, and that every committed contract validates against its schema                         |
