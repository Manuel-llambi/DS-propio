# `tests/`

Repo-level tests, run by `pnpm test` (Vitest). They cover the repository's own tooling, not
components — component tests will live beside the components in `packages/react`.

| Test                                                       | What it protects                                                                                                                                                                                                  |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`init-ds.test.mjs`](./init-ds.test.mjs)                   | `pnpm init-ds --check` flags every old-prefix syntax, the Dart packages, snake-case file names and class prefix included, and leaves skill names be                                                               |
| [`tokens-build.test.mjs`](./tokens-build.test.mjs)         | The token build emits references as `var()`, alpha colours as `rgb()`, theme blocks in order, and exits non-zero on a broken token set; the Dart output's types, private primitives, theme instances and failures |
| [`tokens-resolve.test.mjs`](./tokens-resolve.test.mjs)     | The exported token resolver follows a semantic alias chain to a different primitive per theme, prints values as `tokens.css` does, and fails on a missing reference or a cycle                                    |
| [`prop-catalogue.test.mjs`](./prop-catalogue.test.mjs)     | The committed prop catalogue is schema 1.1 and every prop has an `origin`; `Button`'s `variant` and `size` are `ds`, the props Base UI declares are `base-ui`                                                     |
| [`style-contract.test.mjs`](./style-contract.test.mjs)     | Every selector form of the style-contract vocabulary, every failure form, shorthand expansion, tagged values, determinism, and that every committed contract validates against its schema                         |
| [`dart-style-tests.test.mjs`](./dart-style-tests.test.mjs) | Every cell of a contract must be sorted by the widget's manifest, and nothing else; the generated Flutter tests are deterministic, follow the cascade, read colours per theme and check `exceptState`             |
