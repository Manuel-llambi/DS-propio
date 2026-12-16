# Design system MCP server — tool design

- **Date:** 2026-12-15
- **Status:** Agreed in conversation (location, stack, read-only scope, React only); the ten open
  questions were resolved by the owner on 2026-12-16 (see [Decisions](#decisions)). No code exists
  yet.
- **Decision record:** [ADR 0018](../../ADR/0018-a-read-only-mcp-server-in-packages-mcp-serves-the-artifacts-the-repo-already-checks.md)

## Intent

Let an agent that is writing UI, in this repo or in an app that consumes `@ds/react`, ask the design
system what exists and how to use it, instead of guessing. Every answer comes from an artifact this
repo already generates or authors and checks; the server adds no extraction of its own.

### Success criteria

1. An agent can find a component, read its real props and the token each part uses, and get its
   Figma node, without access to this repository.
2. An agent can turn a value it was about to hardcode (`#ff8a2b`, `16px`) into the token and CSS
   custom property that carry it.
3. An agent can check its own output for hardcoded values that have a token, before handing it in.
4. Every field in every answer can be traced to one source artifact; nothing is inferred to fill a
   gap.

### Out of scope

- Flutter: `packages/ui_dart/`, `packages/tokens_dart/`, `apps/widgetbook/`. v1 serves agents using
  `@ds/react` components only.
- Writing anything: no tool edits a file, a token, Figma, or the repo.
- Live Figma reads. The server serves the committed maps, not the Figma API.
- Code generation. The server answers questions; it does not emit components.
- Authentication. The repository is public and the server is public and read-only (OQ3).
- Validating JSX props against the catalogue (OQ7), and reading Tailwind, CSS-in-JS or SCSS (OQ8).

### Possible future scope

Not a commitment. A later phase could serve the Flutter side (`ds_ui`, the Dart tokens) to help
build the app that consumes it today, Ciudad de habitos, the only app registered in
`.claude/skills/ds-connect-app/consumers.json`. That would need its own record.

## Package

The server is the owner's Hono + `mcp-handler` + Zod template, moved into the workspace as
`packages/mcp/` (`@ds/mcp`): Streamable HTTP at `POST /mcp`, deployed on Vercel with Root Directory
`packages/mcp/`. Removed from the template: the Supabase module, the `echo` and `convert-length`
tools, and the whole OAuth path — the `src/auth/` module, the `requireAuth` middleware, the OAuth
discovery routes and every `JWT_SECRET` branch (OQ3). The server has no environment variables.

The template's docs recommend kebab-case tool names; this server uses snake_case (OQ4), so the
package README restates the naming rule and nothing copied from the template keeps the old advice.

Planned layout (nothing below exists yet):

```
packages/mcp/
├── README.md                 entry doc (required by pnpm verify:docs coverage); naming rule, deploy
├── vercel.json               rewrite to the Hono app + ignoreCommand (see "Deploy")
├── src/
│   ├── index.ts              Hono app; Vercel entry; no auth middleware
│   ├── mcp.ts                handler + the server instructions below
│   ├── tools/                one file per tool, registered in tools/index.ts
│   ├── data/                 typed accessors over the bundle; CSS names, Figma URLs
│   └── generated/ds-data.json  the bundle, committed (see "Data bundle")
├── scripts/bundle-data.mjs   writes the bundle; --check fails on drift
└── test/handshake.test.ts    initialize → tools/list → tools/call per tool
```

Two changes outside the package come with it (OQ2, OQ6):

```
packages/tokens/scripts/resolve.mjs   the alias resolver, extracted from build.mjs and exported;
                                      build.mjs and the MCP bundle script both import it
scripts/prop-catalogue.mjs            emits origin: "ds" | "base-ui" per prop; _schema 1.0 → 1.1
```

### Data bundle

One deterministic script reads the source artifacts and writes one JSON bundle inside the package.
The server imports only the bundle, so the deployed function never reads a file outside
`packages/mcp/`.

| Bundle key   | Source artifact                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| `config`     | `ds.config.json` — `scope`, `tokenPrefix`, `dataPrefix`                                                 |
| `catalogue`  | `packages/react/prop-catalogue.json` and every `<Name>.props.json` it lists                             |
| `styles`     | every `packages/react/src/<entry>/<Name>.style.json`                                                    |
| `tokens`     | `packages/tokens/tokens/*.tokens.json`, in the order `packages/tokens/tokens/tokens.resolver.json` sets |
| `figma`      | `.figma/manifest.json` (file key and URL) and `.figma/maps/components.json`, `.figma/maps/tokens.json`  |
| `guidelines` | `docs/design/*.md` and `docs/ADR/*.md`, as raw markdown plus the parsed header lines                    |

- **Committed and checked (OQ1).** Like the prop catalogue, the bundle is in git. The root gets a
  generate script and a `:check` variant that fails when the committed bundle differs from what the
  script would write; the check joins `pnpm verify` and CI, after the prop catalogue and style
  contract checks it depends on. This keeps `typecheck` and the handshake test working on a clean
  checkout, and lets Vercel build the package without reading sibling folders.

  ```
  pnpm mcp-data         # write packages/mcp/src/generated/ds-data.json
  pnpm mcp-data:check   # fail if it drifted
  ```

- **Tokens are resolved at bundle time (OQ2)** with the resolver exported from the tokens package,
  the same code `tokens.css` is built with. The bundle stores, per token, its CSS value and, for
  semantic colour, the alias and value per theme. The server holds no resolver of its own.
- **Record headers are parsed the way the index scripts parse them (OQ10).** Where practical, the
  bundle script imports the record readers of `scripts/adr-index.mjs` and `scripts/design-index.mjs`
  (exporting them) instead of re-implementing the H1 and `Status:` parsing.
- **Deterministic:** sorted reads and code-point ordering, as every generator in this repo.

### Deploy

Vercel project with Root Directory `packages/mcp/`. A push redeploys only when something under
`packages/mcp/` changed (OQ9), through Vercel's Ignored Build Step, versioned in the package's
`vercel.json`:

```json
{ "ignoreCommand": "git diff --quiet ${VERCEL_GIT_PREVIOUS_SHA:-HEAD^} HEAD -- ." }
```

Exit 0 (no change) skips the build; exit 1 builds. The command runs in the Root Directory, so `.` is
the package. This is enough because the bundle is committed: a change to any served artifact changes
the bundle (the `:check` gate makes sure of it), and the bundle lives in the package. Diffing
against `VERCEL_GIT_PREVIOUS_SHA` rather than only `HEAD^` keeps a push of several commits from
skipping a change made in an earlier one.

### Conventions every tool shares

- **Names** are snake_case, verb first (OQ4). Arguments are flat; enums over free strings where the set is
  known; every list is bounded by `limit`.
- **Results** are JSON in one `text` content item (the template's `ok()`). Failures use the
  template's `err()`, with `isError: true` and a message that names the next call to make.
- **CSS custom property** for a token path is `--<tokenPrefix>-<path with "." replaced by "-">`, read
  from the bundled `ds.config.json`: `color.brand.default` → `--ds-color-brand-default`, matching
  `packages/tokens/build/tokens.css`.
- **Figma URL** is `<manifest url>?node-id=<node id with ":" replaced by "-">`, using
  `componentSetId ?? componentId` from the components map.
- **Gaps stay gaps.** A field the artifacts do not record is `null`, with no substitute. A component
  with no Figma entry returns `figma: null`; a module with no CSS Module returns `styleSummary: null`
  and `style: null`.
- Every result carries `source`: the repo paths it was read from, so the agent can cite them.

## Tools

### 1. `list_components`

What the library exports, one entry per module. Call first when you do not know a component's exact
name.

**Input**

| Arg     | Type             | Default | Meaning                                                          |
| ------- | ---------------- | ------- | ---------------------------------------------------------------- |
| `query` | string, optional | —       | Case-insensitive substring over module names and component names |
| `limit` | int 1–100        | 100     | Max modules returned                                             |

**Output** (from `prop-catalogue.json`, the style contracts and the components map)

```json
{
  "count": 2,
  "total": 43,
  "modules": [
    {
      "module": "button",
      "components": ["Button"],
      "import": "import { Button } from '@ds/react';",
      "styled": true,
      "inFigma": true
    },
    {
      "module": "accordion",
      "components": [
        "Accordion.Header",
        "Accordion.Item",
        "Accordion.Panel",
        "Accordion.Root",
        "Accordion.Trigger"
      ],
      "import": "import { Accordion } from '@ds/react';",
      "styled": true,
      "inFigma": true
    }
  ],
  "source": ["packages/react/prop-catalogue.json"]
}
```

`styled` is whether the module has a `<Name>.style.json`; `inFigma` whether
`.figma/maps/components.json` has an entry whose `codePath` is the module's folder.

**Errors:** none for an empty match; it returns `count: 0` and the hint "call `list_components`
without `query` to see all 43 modules".

### 2. `get_component`

Everything recorded about one module: props, a style summary, Figma node, import line. Call before
writing any UI that uses the component.

**Input**

| Arg       | Type                                                | Default                         | Meaning                                                                                                                            |
| --------- | --------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | string                                              | —                               | A module (`button`, `alert-dialog`), its export (`Button`, `AlertDialog`) or one component (`Accordion.Trigger`); case-insensitive |
| `include` | array of `props` \| `summary` \| `style` \| `figma` | `["props", "summary", "figma"]` | Sections to return. `style`, the full contract, is returned only when asked for                                                    |
| `part`    | string, optional                                    | —                               | With `style`: only cells of this part (`root`, `popup`, `item`…)                                                                   |
| `state`   | string, optional                                    | —                               | With `style`: only cells whose `when.state` includes it (`hover`, `disabled`…); `default` selects cells with no state              |

A dotted `name` returns only that component's props; the style and the Figma entry are per module.
`part` or `state` without `style` in `include` is an error.

**Props** come from the per-module props file. Each carries `origin` (OQ6): `"ds"` for a prop this
library declares, `"base-ui"` for one Base UI declares. Own props are listed first, then Base UI's,
each group in code-point order.

**Style summary** (default): the tokens each part uses, across all its variants and states, plus the
CSS custom property of each token once. It answers "which tokens does this component use" in well
under 1 KB. The full contract is opt-in because of its size: the median `<Name>.style.json` is about
2.2 KB (Dialog), the largest are Menu at 10 KB and Combobox at 9.5 KB.

**Output** (abridged; real values from `Button.props.json`, `Button.style.json`, the components map
and the manifest; `origin` is what the 1.1 catalogue will emit)

```json
{
  "module": "button",
  "import": "import { Button } from '@ds/react';",
  "components": {
    "Button": {
      "props": {
        "size": {
          "type": "\"sm\" | \"md\" | \"lg\"",
          "default": "'md'",
          "required": false,
          "origin": "ds"
        },
        "variant": {
          "type": "\"primary\" | \"secondary\" | \"outline\" | \"ghost\" | \"danger\"",
          "default": "'primary'",
          "required": false,
          "origin": "ds"
        },
        "nativeButton": {
          "type": "boolean",
          "default": "true",
          "required": false,
          "origin": "base-ui"
        }
      }
    }
  },
  "styleSummary": {
    "parts": {
      "root": [
        "border-width.1",
        "color.brand.default",
        "color.brand.hover",
        "color.brand.on",
        "font-family.sans",
        "radius.full",
        "size.36",
        "spacing.16"
      ],
      "root > icon": ["size.16", "size.20"]
    },
    "cssVars": {
      "border-width.1": "--ds-border-width-1",
      "color.brand.default": "--ds-color-brand-default",
      "size.16": "--ds-size-16"
    }
  },
  "figma": {
    "name": "Button",
    "nodeId": "6:3994",
    "url": "https://www.figma.com/design/XsHRYuRuzQOj7FaXZ8KbIc/Untitled?node-id=6-3994",
    "assetType": "component_set",
    "axes": {
      "Variant": ["Primary", "Secondary", "Outline", "Ghost", "Danger"],
      "Size": ["md", "sm", "lg"],
      "State": ["Default", "Hover", "Active", "Focus", "Disabled"]
    },
    "note": "Variant and Size are the props `variant` and `size` of @ds/react's Button, lower-cased (ADR 0011); State is pseudo-classes and data-disabled, not a prop."
  },
  "source": [
    "packages/react/src/button/Button.props.json",
    "packages/react/src/button/Button.style.json",
    ".figma/maps/components.json"
  ]
}
```

The real `root` list has 33 tokens (every variant and state); it is shortened here. A slot is keyed
`<part> > <slot>`.

**Output with `include: ["style"], part: "root", state: "hover"`** (abridged):

```json
{
  "module": "button",
  "style": {
    "cells": [
      {
        "part": "root",
        "when": {
          "variant": "primary",
          "state": ["hover"],
          "exceptState": ["disabled"],
          "pointerOnly": true
        },
        "props": {
          "backgroundColor": { "token": "color.brand.hover", "cssVar": "--ds-color-brand-hover" }
        }
      }
    ]
  },
  "source": ["packages/react/src/button/Button.style.json"]
}
```

Style cells are passed through as the contract records them (ADR 0014), with one addition: every
`{ "token": … }` value, including those nested in a `shape`, gains its `cssVar`. `keyword`,
`literal` and `variant` values pass through unchanged. `order` and `specificity` are dropped; they
serve the cascade check, not the reader.

**Errors**

- Unknown name → `isError`, with up to five closest module names and "call `list_components`".
- `Dialog.Nope` (module found, component not) → `isError`, listing that module's components.
- `part` or `state` without `style` in `include` → `isError`, naming the missing `include` value.
- A `part` the module does not have → `isError`, listing its parts.

### 3. `search_tokens`

Find tokens by path or by value and get the CSS custom property to write. Call whenever a style
needs a colour, length, radius, shadow, duration or any other design value.

**Input**

| Arg        | Type                                | Default | Meaning                                                                                                                                                                                                      |
| ---------- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `query`    | string                              | —       | Substring of a path (`brand`, `spacing.1`), or a value: a hex (`#ff8a2b`), a length (`16px`), a number (`700`)                                                                                               |
| `category` | enum, optional                      | —       | The top-level group: `color`, `spacing`, `size`, `radius`, `border-width`, `font-family`, `font-size`, `font-weight`, `line-height`, `opacity`, `shadow`, `duration`, `z-index`, `breakpoint`, `panel-width` |
| `tier`     | `semantic` \| `primitive`, optional | both    | Colour only (ADR 0008). Semantic results are listed first                                                                                                                                                    |
| `theme`    | `light` \| `dark`, optional         | both    | Resolve semantic colour for one theme; without it both are returned                                                                                                                                          |
| `limit`    | int 1–50                            | 20      | Max tokens returned                                                                                                                                                                                          |

**Output** (from the token sources; `query: "brand.default"`)

```json
{
  "count": 1,
  "tokens": [
    {
      "path": "color.brand.default",
      "category": "color",
      "tier": "semantic",
      "cssVar": "--ds-color-brand-default",
      "use": "var(--ds-color-brand-default)",
      "themes": {
        "light": { "aliasOf": "color.primary.500", "value": "#ff8a2b" },
        "dark": { "aliasOf": "color.primary.400", "value": "#fea161" }
      },
      "figmaVariable": "Color semantic/color/brand/default",
      "description": null
    }
  ],
  "source": [
    "packages/tokens/tokens/color-semantic.light.tokens.json",
    "packages/tokens/tokens/color-semantic.dark.tokens.json",
    "packages/tokens/tokens/color-primitives.tokens.json"
  ]
}
```

A token outside the theme modifier has `value` instead of `themes`:

```json
{
  "path": "spacing.16",
  "category": "spacing",
  "tier": null,
  "cssVar": "--ds-spacing-16",
  "use": "var(--ds-spacing-16)",
  "value": "16px",
  "figmaVariable": "Spacing/16",
  "description": null
}
```

Values are printed the way `tokens.css` prints them (hex for colour, `<n><unit>` for dimensions and
durations, the font stack for families, the full `box-shadow` for shadows). A value query matches a
semantic role through the primitive it aliases, so `#ff8a2b` with `theme: "light"` returns
`color.brand.default` before `color.primary.500`. `description` is the token's own `$description`,
or `null` when it has none.

**Errors:** an unknown `category` is rejected by the schema. No match returns `count: 0` and, for a
value query, the nearest tokens in the same category by distance (colour in sRGB, dimensions by
absolute difference), marked `"exact": false` — never presented as a match.

### 4. `get_guideline`

Read the design direction (`docs/design/`) or a decision record (`docs/ADR/`), as committed. Call
before designing or reviewing a screen, and when a question is "why" rather than "what".

Records are served in the language they are written in: the design records in English, most ADRs
in Spanish (OQ10). Every topic carries its `status`, read from the record's `Status:` line the way
`pnpm adr-index` reads it, so an agent can tell an `Accepted` decision from a `Draft`, `Proposed`,
`Superseded by NNNN` or `Deprecated` one, and a `Current` design record from a `Draft`.

**Input**

| Arg     | Type             | Default | Meaning                                                                             |
| ------- | ---------------- | ------- | ----------------------------------------------------------------------------------- |
| `topic` | string, optional | —       | `design/consistency`, `consistency`, `adr/0014` or `0014`. Omit to list every topic |

**Output without `topic`** (from the header lines of each record)

```json
{
  "start": "design/design-priorities",
  "topics": [
    {
      "id": "design/consistency",
      "title": "Consistency",
      "status": "Draft",
      "owns": "what makes the product read as one system — repetition, pattern, similarity, unity, and the variety that keeps it from monotony"
    },
    {
      "id": "adr/0014",
      "title": "El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente",
      "status": "Accepted",
      "owns": null
    }
  ]
}
```

**Output with `topic`**: `{ "id", "title", "status", "markdown", "source" }`, the record's markdown
as committed. Relative links are rewritten to `get_guideline` ids where they point at another
record, and left as repo paths otherwise.

**Errors:** unknown topic → `isError`, with the closest ids and "call `get_guideline` without
`topic`". `README.md`, `_template.md` and `0000-template.md` are not topics.

### 5. `validate_usage`

Scan a snippet of CSS or TSX for hardcoded design values that a token carries, and for token
references that do not exist. Call on every piece of UI code before returning it.

v1 reads plain CSS, CSS Modules (the repo's own styling, ADR 0004) and literal values in TSX
`style={{ … }}` objects, nothing else (OQ8). Tailwind, CSS-in-JS and SCSS wait for a real consumer
that uses them. It does not check JSX props against the catalogue (OQ7).

**Input**

| Arg        | Type                     | Default | Meaning                                           |
| ---------- | ------------------------ | ------- | ------------------------------------------------- |
| `code`     | string, max 50 000 chars | —       | The snippet                                       |
| `language` | `css` \| `tsx` \| `auto` | `auto`  | How to read it                                    |
| `theme`    | `light` \| `dark`        | `light` | Which theme a hardcoded colour is matched against |

What it reads:

- CSS declarations, and literal values in TSX `style={{ … }}` objects (camelCase keys; a bare number
  is `px` where React reads it as such). A value computed from a variable or an expression is not
  evaluated and not flagged.
- **Hardcoded values:** colours (`#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `hsl()`), lengths in `px`
  and `rem` (at a 16px root), durations in `ms` and `s`, unitless `font-weight`, `opacity` and
  `z-index`.
- **Which category** a value is matched against comes from the property, because the same number is
  several tokens (`16px` is `spacing.16`, `size.16`, `font-size.16` and `line-height.16`):
  padding/margin/gap/inset → `spacing`; width/height and their min/max → `size`, then `panel-width`;
  `border-radius` → `radius`; `border-width` → `border-width`; `font-size`, `line-height`,
  `font-weight`, `font-family` → their groups; `color`/`background`/`border-color`/`fill`/`stroke`
  → `color`; `box-shadow` → `shadow` (exact match only); `transition`/`animation` durations →
  `duration`; `opacity`, `z-index` → their groups.
- **Bad references:** `var(--ds-…)` naming no token, and `var(--…)` without the `tokenPrefix`
  (ADR 0009 requires it).
- **Not flagged:** `0`, `auto`, `100%`, `inherit`, `currentColor`, `transparent`, and other keywords;
  the same literals the style contracts already record as non-tokens.

**Output** (`code` is `.card { padding: 16px; background: #ff8a2b; gap: var(--ds-spacing-15); }`)

```json
{
  "ok": false,
  "checked": 3,
  "findings": [
    {
      "line": 1,
      "column": 18,
      "property": "padding",
      "found": "16px",
      "rule": "hardcoded-value",
      "severity": "error",
      "suggest": [{ "token": "spacing.16", "use": "var(--ds-spacing-16)", "exact": true }]
    },
    {
      "line": 1,
      "column": 36,
      "property": "background",
      "found": "#ff8a2b",
      "rule": "hardcoded-value",
      "severity": "error",
      "suggest": [
        { "token": "color.brand.default", "use": "var(--ds-color-brand-default)", "exact": true },
        {
          "token": "color.primary.500",
          "use": "var(--ds-color-primary-500)",
          "exact": true,
          "note": "primitive; prefer the semantic role"
        }
      ]
    },
    {
      "line": 1,
      "column": 50,
      "property": "gap",
      "found": "var(--ds-spacing-15)",
      "rule": "unknown-token",
      "severity": "error",
      "suggest": [
        { "token": "spacing.16", "use": "var(--ds-spacing-16)", "exact": false },
        { "token": "spacing.12", "use": "var(--ds-spacing-12)", "exact": false }
      ]
    }
  ]
}
```

A hardcoded value with no exact token is reported as `off-scale` with severity `warning` and the
nearest tokens marked `"exact": false`. It is a finding, not a fix: the off-scale value may be the
mistake, or the scale may be missing a step.

**Errors:** `code` over the limit → `isError`. Unparseable input is not an error; it returns the
findings from what could be read and `"partial": true`.

## Server instructions

Sent to the client on `initialize`. Draft text:

```text
This server is the source of truth for the @ds design system: its React components (@ds/react),
its design tokens, its design guidelines and its decision records. Everything it returns is read
from artifacts the design system checks in CI. If it does not record something, it says so; do not
fill the gap with a guess.

When writing or changing UI that uses the design system:
1. If you do not know the exact component, call list_components.
2. Before using a component, call get_component. Use only the props it lists, with the types and
   defaults it gives; props with origin "ds" are the design system's own and come first. Import
   from the line it returns. Its style summary names the tokens each part uses; ask for
   include: ["style"] (optionally with part and state) only when you need the exact cell.
3. Never hardcode a colour, length, radius, shadow, font value, duration, opacity or z-index. Call
   search_tokens and write the returned `use` value (a CSS custom property). For colour, prefer a
   semantic token over a primitive.
4. Before returning UI code, call validate_usage on it and fix every error it reports. Report any
   off-scale warning to the user instead of silently picking a token.

When designing or reviewing a screen, call get_guideline without a topic, start with
design/design-priorities, and cite principles as <record>/DRn. When asked why the system works a
certain way, look for the decision with get_guideline (topics prefixed adr/). Check each
record's status: only an Accepted decision is mechanized in code; a Draft can still change, and a
superseded one no longer applies. Most decision records are written in Spanish.

This server covers React and the tokens only. It does not cover the Flutter widgets.
```

## Testing

- **Handshake test** (in `pnpm verify` and CI): start the app in-process, `initialize`, assert the
  server name and instructions, `tools/list` returns exactly these five tools, and one `tools/call`
  per tool returns a non-error result against the committed bundle (`get_component` on `Button`,
  with and without `include: ["style"]`; `search_tokens` on `brand.default`; `validate_usage` on
  the snippet above). It also asserts that `POST /mcp` needs no `Authorization` header.
- **Unit tests** over the server's data layer: CSS variable naming from `tokenPrefix`, Figma URLs,
  the style summary, `part`/`state` filtering, property → category mapping, and each error case
  above.
- **Resolver tests** in the tokens package: alias chains per theme, values printed as `tokens.css`
  prints them, and a failing reference. `tokens.css` and the Dart package must stay byte-identical
  after the extraction (`pnpm tokens-dart:check` and a rebuild of `tokens.css` prove it).
- **Prop catalogue tests**: `origin` is `"ds"` for `Button`'s `variant` and `size` and
  `"base-ui"` for `nativeButton`; `pnpm prop-catalogue:check` passes on the regenerated 1.1 files.
- **Bundle check**: the committed bundle equals what the bundle script would write, in
  `pnpm verify` and CI.
- **Typecheck**: the package is added to the root `typecheck` script.

## Decisions

The owner resolved each open question on 2026-12-16. The ids are kept so earlier references still
trace.

- **OQ1 — Bundle committed and checked.** The bundle is committed, like `prop-catalogue.json`, with
  a generate script and a `:check` script that fails on drift; the check joins `pnpm verify` and
  CI. See "Data bundle".
- **OQ2 — One alias resolver, exported from the tokens package.** The resolver is extracted from
  `packages/tokens/scripts/build.mjs` into its own module with its own tests, exported, and used by
  both the token build and the MCP bundle script. The server never resolves aliases itself.
- **OQ3 — No auth.** The repository is public and personal; the deployed server is public and
  read-only. The template's `src/auth/` module, its middleware and every `JWT_SECRET` / OAuth path
  are removed from the package.
- **OQ4 — snake_case tool names.** The template's kebab-case advice is replaced in the package's
  README.
- **OQ5 — Compact by default.** `get_component` returns the tokens used per part; the full style
  contract only with `include: ["style"]`, optionally filtered by `part` and `state`.
- **OQ6 — `origin` per prop.** `pnpm prop-catalogue` emits `origin: "ds" | "base-ui"` for each prop,
  derived from the source file of the prop's TypeScript declaration; the catalogue's `_schema`
  moves from 1.0 to 1.1. This extends ADR 0006. `get_component` lists own props first.
- **OQ7 — No JSX prop validation in v1.** TypeScript already rejects an invalid union value such as
  `variant="link"`. A possible future enhancement, worth it only if a consumer does not use
  TypeScript.
- **OQ8 — CSS, CSS Modules and TSX style literals only.** Tailwind, CSS-in-JS and SCSS wait for a
  real consumer that uses them. Today the only registered consumer, Ciudad de habitos, uses the
  Flutter package, and this repo styles with CSS Modules (ADR 0004).
- **OQ9 — Redeploy only when `packages/mcp/` changes**, through Vercel's Ignored Build Step. It is
  sufficient because the committed bundle changes exactly when the served data changes. See
  "Deploy".
- **OQ10 — Serve the ADRs as written.** `get_guideline` serves `docs/design/` and the ADRs as they
  are, Spanish included, and every listed record shows its status. The header parsing reuses the
  index scripts' readers where practical.
