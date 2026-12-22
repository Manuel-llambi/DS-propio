# `@ds/mcp`

A read-only MCP server that serves the design system's checked artifacts to agents
([ADR 0018](../../docs/ADR/0018-a-read-only-mcp-server-in-packages-mcp-serves-the-artifacts-the-repo-already-checks.md)):
the React components of `@ds/react`, the tokens, the design records and the decision records. Every
answer is read from an artifact this repo already generates or authors and checks; the server adds
no extraction of its own, and a field the artifacts do not record is `null`, never a guess.

The tool contract — names, inputs, outputs, defaults and errors — is the
[MCP server design spec](../../docs/superpowers/specs/2026-12-15-ds-mcp-design.md). Adding, removing
or renaming a tool changes that contract and is reviewed as an API change.

Flutter (`ds_ui`, `ds_tokens`) is out of scope; serving it needs its own record.

## Tools

| Tool              | Answers                                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `list_components` | What the library exports, one entry per module, with its import line, `styled` and `inFigma`                                       |
| `get_component`   | One module's props (own props first), the tokens each part uses, its Figma node; the full style contract with `include: ["style"]` |
| `search_tokens`   | Tokens by path or by value, with the CSS custom property to write and, for semantic colour, the alias per theme                    |
| `get_guideline`   | A design record or an ADR as committed, with its status; without `topic`, the list of topics                                       |
| `validate_usage`  | Hardcoded values a token carries and unknown token references, in CSS, CSS Modules and TSX `style={{ … }}` literals                |

**Tool names are snake_case, verb first** (`get_component`, not `get-component`). The template this
package started from recommends kebab-case; this server does not follow it (spec, OQ4). A new tool
follows snake_case too.

The text sent to clients on `initialize` is `INSTRUCTIONS` in [`src/mcp.ts`](./src/mcp.ts), the text
agreed in the spec.

## Layout

```
src/index.ts         the Hono app and Vercel entry: POST /mcp, a landing page at /, /health; no auth
src/mcp.ts           the MCP handler and the server instructions sent on initialize
src/tools/           one file per tool, registered in tools/index.ts
src/data/            typed accessors over the bundle: names, props, style, tokens, records, validation
src/lib/             the ok() / err() result helpers
src/generated/       ds-data.json, the bundle (see below)
scripts/             bundle-data.mjs; dev.ts and check.ts, the local server and the handshake checker
test/                one test file per data area, and the handshake test
vercel.json          the Ignored Build Step (Vercel routes every path to the Hono app itself)
```

There is no auth and no environment variable: the repository is public, and so is the server (OQ3).
The template's OAuth module, its database tools and its example tools were not carried over.

## The data bundle

The server answers only from one generated file, `src/generated/ds-data.json`, imported at build
time, so the deployed function never reads a file outside this package. It is committed and never
edited by hand:

```bash
pnpm mcp-data         # write src/generated/ds-data.json from the repo's artifacts
pnpm mcp-data:check   # fail if the committed bundle differs from what the script would write
```

[`scripts/bundle-data.mjs`](./scripts/bundle-data.mjs) writes it. Its header lists every source
artifact per bundle key; it resolves the tokens with `@ds/tokens/resolve`, the code `tokens.css` is
built with, and reads the record headers with the readers of `pnpm adr-index` and
`pnpm design-index`. `pnpm mcp-data:check` is part of `pnpm verify` and CI.

The typography roles (`typography.*`, ADR 0021) are not in the bundle, so `search_tokens` does not
serve them: a role prints as four custom properties, and the tool serves one value and one `use` per
token. Serving them is a change to `scripts/bundle-data.mjs` and `src/data/tokens.ts`, not yet made.

**After changing a prop, a CSS Module, a token, a Figma map or a record, run `pnpm mcp-data`** and
commit the bundle with the change.

## Run it locally

```bash
pnpm --filter @ds/mcp dev     # the same Hono app Vercel runs, on http://localhost:3000; PORT overrides it
pnpm --filter @ds/mcp check   # initialize, tools/list and one tools/call per tool, against localhost:3000
pnpm --filter @ds/mcp check -- https://<deployment>   # the same against a deployment
```

`check` speaks the real protocol and sends no `Authorization` header.

## Tests

`pnpm test` runs [`test/`](./test/) with the rest of the repo, against the committed bundle:

| Test                                              | What it protects                                                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [`handshake.test.ts`](./test/handshake.test.ts)   | The app in-process: the server name and instructions, exactly five tools, one call per tool, no `Authorization` needed |
| [`components.test.ts`](./test/components.test.ts) | CSS names from `tokenPrefix`, Figma URLs, own props first, the style summary, `part`/`state` filtering, each error     |
| [`tokens.test.ts`](./test/tokens.test.ts)         | Semantic colour per theme, values by hex and rem, semantic first, nearest tokens never presented as a match            |
| [`guidelines.test.ts`](./test/guidelines.test.ts) | Every record with its status, topic forms, links rewritten to topic ids, unknown topics                                |
| [`validate.test.ts`](./test/validate.test.ts)     | The spec example finding by finding, property to category, off-scale warnings, TSX literals, partial input             |

`pnpm typecheck` checks this package with the others.

## Deploy

A Vercel project with Root Directory `packages/mcp`. Vercel finds the default-exported Hono app in
`src/index.ts`, and [`vercel.json`](./vercel.json) sends every path to it. Its `ignoreCommand` is the
Ignored Build Step (OQ9):

```bash
git diff --quiet ${VERCEL_GIT_PREVIOUS_SHA:-HEAD^} HEAD -- .
```

It runs in the Root Directory, so a push redeploys only when something under `packages/mcp/`
changed. That is enough because the bundle is committed and checked: a change to any served
artifact changes the bundle. The deployed server is a snapshot of the last deploy.

Connect a client with the URL `https://<deployment>/mcp`, for example
`claude mcp add --transport http ds https://<deployment>/mcp`.
