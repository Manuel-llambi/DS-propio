---
name: ds-change
description: 'Trigger: modify or create a token, change a component style, add a size/variant/prop, cambiar token, modificar componente. Run the Figma ⇄ code change cycle.'
license: Apache-2.0
metadata:
  author: 'Manuel Aguilar'
  version: '1.0'
---

# ds-change

## Activation Contract

Load before changing a token in `packages/tokens/tokens/`, a component's style or props in `packages/react/src/`, or a Figma variable or master component — whether the request starts in Figma or in chat.

## Hard Rules

- Code is canonical. Update Figma masters and variables ONLY after the PR is merged into `main`, and compare against `main`, never a branch.
- Before the merge, Figma is read-only except an exploration copy named `<Component> / exploración`.
- Every value is a token. A missing value becomes a token first; adding or renaming a token needs the owner's explicit approval (ADR 0007, ADR 0008). Never invent one.
- Tokens and components ship in separate PRs; the token PR merges first. Every PR targets `main`; never stack PRs (merged heads are not retargeted).
- A new prop, or a new value of an existing prop, is public API: get the owner's approval before writing it.
- Commit, push and open PRs only when the owner asks. `pnpm verify` must pass first.
- Opening the PR does not end the turn: start the PR watch (step 5) in the same turn, before replying. The `PostToolUse` hook in `.claude/settings.json` reminds you after every `gh pr create`.

## Decision Gates

| Change                       | Starts at                             | Path                                    |
| ---------------------------- | ------------------------------------- | --------------------------------------- |
| Token value, new or changed  | `packages/tokens/tokens/`             | Its own PR, merged before any component |
| Component style              | Exploration copy, or the owner's spec | Full cycle                              |
| Size, variant or prop        | Exploration copy with the new variant | Classify each axis (below) before code  |
| Component that Base UI has   | Its pass-through in `@ds/react`       | Full cycle                              |
| Component that Base UI lacks | `ds-decide` (ADR 0003)                | STOP until decided                      |

| Case | The change is…                     | Do                                                                                                                      |
| ---- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| A    | A new value for something existing | CSS and tokens only; the API is unchanged                                                                               |
| B    | A new value of an existing prop    | Type, `data-ds-*` selector, tests, story, `pnpm prop-catalogue`, Figma axis; record it (ADR 0011 / README)              |
| C    | A new axis                         | Classify with `ds-style-to-css`: state → CSS, Base UI attribute → style it, consumer setting → new prop (owner decides) |

## Execution Steps

1. Route the change with the tables; read the README of the package you touch.
2. If it starts in Figma, read the master and the exploration copy (read-only) and build a token-by-token diff, e.g. `padding spacing/8 → spacing/12`.
3. Branch from a fresh `main`; edit tokens or the CSS Module. Run `pnpm verify` (and `pnpm prop-catalogue` if props changed).
4. Report the diff and wait for the owner to ask for commit and PR. PR against `main`; the owner reviews in Storybook and merges.
5. Watch the PR: right after opening it, start a background Monitor with an until-loop that polls `gh pr view <number> --json state -q .state` every 60 s and exits on `MERGED` or `CLOSED`. Never merge it yourself; never poll in the foreground. On `CLOSED`, stop and report — no sync. If the session ends before the merge, the owner asks for the sync by hand and the cycle resumes at step 6.
6. On `MERGED`: check the Figma bridge (`figma_get_status`); if it is down, report and wait for the owner instead of syncing partially. Then pull `main` and sync Figma — variables, master bindings, hand-written labels on documentation pages that state a token value — update `.figma/maps/`, delete the exploration copy.
7. Run the parity check against `main` (`references/parity-check.md`).

## Screen-Report Items

When the change comes from a 🟠 row of a `ds-screen-report` page, work the rows one at a time. Once the owner approves that row's change (or its closure with no change), update the report page in Figma right away — this is a report page, not a master, so the merge rule does not apply:

1. Row: mark `🟢 Encaja`, rewrite "Qué falta o qué cambiar" as what was resolved plus `Aprobado <YYYY-MM-DD>`, and set Destino to `—`.
2. Mockup: remove that item's orange border and its note; keep the numbered badge.
3. Header: recount `N elementos · a 🟢 · b 🟠 · c 🔴`.
4. Screenshot the report to confirm, then move to the next 🟠 row.

Never flip a row the owner has not approved.

## Output Contract

- Route and axis classification (case A/B/C).
- Token-by-token diff applied; `pnpm verify` result; branch and PR URL; the PR watch Monitor running (or why not).
- After sync: per-collection parity table (count and hash, Figma vs `main`) and the definition-of-done checklist with each row done or open.

## References

- `references/workflow.md` — the Workflow page in English, with the definition of done.
- `references/parity-check.md` — how to prove Figma equals `main`.
- `scripts/code-fingerprint.mjs` — code-side fingerprint for a git ref.
- `../ds-style-to-css/SKILL.md` — axis classification and CSS writing.
- `../ds-decide/SKILL.md` — when a change is a decision.
- `../../../.figma/README.md` — reading and writing the design file.
