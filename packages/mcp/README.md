# `@ds/mcp`

A read-only MCP server that serves the design system's checked artifacts to agents
([ADR 0018](../../docs/ADR/0018-a-read-only-mcp-server-in-packages-mcp-serves-the-artifacts-the-repo-already-checks.md)).
The tool contract is the
[MCP server design spec](../../docs/superpowers/specs/2026-12-15-ds-mcp-design.md).

## Layout

```
src/index.ts         the Hono app and Vercel entry: POST /mcp, a landing page at /, /health; no auth
src/mcp.ts           the MCP handler and the server instructions sent on initialize
src/tools/           one file per tool, registered in tools/index.ts
src/data/            typed accessors over the bundle: names, props, style, tokens, records, validation
src/lib/             the ok() / err() result helpers
src/generated/       ds-data.json, the bundle (see below)
scripts/             bundle-data.mjs; dev.ts and check.ts, the local server and the handshake checker
```

## The data bundle

The server answers only from one generated file, `src/generated/ds-data.json`, so the deployed
function never reads a file outside this package. It is committed and never edited by hand:

```bash
pnpm mcp-data         # write src/generated/ds-data.json from the repo's artifacts
pnpm mcp-data:check   # fail if the committed bundle differs from what the script would write
```

[`scripts/bundle-data.mjs`](./scripts/bundle-data.mjs) writes it. Its header lists every source
artifact per bundle key; it resolves the tokens with `@ds/tokens/resolve`, the code `tokens.css` is
built with, and reads the record headers with the readers of `pnpm adr-index` and
`pnpm design-index`. `pnpm mcp-data:check` is part of `pnpm verify` and CI.
