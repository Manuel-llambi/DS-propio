# The change cycle

English rendering of the Figma page `Foundations / ↳ Workflow` (frame `Workflow — Figma ⇄ código`).
Where the two disagree, the Figma page wins; update this file when it changes.

Code is the source of truth. Figma is where we explore, the repository decides, and Figma is
realigned after the merge. Every change — a colour, a token, a component's style — follows the same
cycle.

## 1. The cycle

| Step | Where         | Owner           | What happens                                                                                                                                                              | Result                   |
| ---- | ------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 01   | Figma         | Design          | Duplicate the master next to the original, name it `<Component> / exploración`, change the copy using variables only.                                                     | An exploration copy      |
| 02   | Claude + code | Claude          | Read the variables bound on the master and the copy, build a token-by-token diff, apply it to the CSS Module with `ds-style-to-css`. A new axis is classified first (§4). | A branch with the change |
| 03   | GitHub        | Design + CI     | Open a PR, always against `main`. `pnpm verify` passes in CI. Review the diff and the Storybook preview, then merge.                                                      | The change on `main`     |
| 04   | Figma         | Claude + design | Update the master from the merged code, update `.figma/maps`, delete the exploration copy so there is one master.                                                         | Figma equals code        |

## 2. Rules that keep Figma and code in sync

- **Variables only while exploring.** A loose hex or number has no token to map to, so step 02 would
  have to guess or invent one. If a value is missing, add the token first.
- **New token? Token first.** Add it in `packages/tokens` and as a Figma variable in the same change,
  then use it. Adding or renaming tokens is the owner's call (ADR 0007, ADR 0008).
- **Tokens and components ship apart.** A semantic colour change affects every component that uses it;
  tokens get their own PR, merged before the component that needs them.
- **A new prop is a decision.** A prop Base UI does not provide is recorded like Button's `variant` and
  `size` (ADR 0011), and `pnpm prop-catalogue` keeps the Prop map true.

## 3. Which path a change takes

| Change                           | Starts at                                 | Notes                                                           |
| -------------------------------- | ----------------------------------------- | --------------------------------------------------------------- |
| Restyle a component              | A copy of its master in Figma             | The full cycle, 01–04                                           |
| New or changed token value       | `packages/tokens` + Figma variable        | Its own PR, merged before any component that uses it            |
| Change sizes or add props        | A copy of the master with the new variant | Classify each new axis before code (§4)                         |
| New component that Base UI has   | Its pass-through in `@ds/react`           | Every Base UI component is re-exported; styling it is the cycle |
| New component that Base UI lacks | An ADR                                    | Behaviour outside Base UI is a decision first (ADR 0003)        |

## 4. Sizes and props

A Figma axis is not automatically a prop.

- **A — style only:** a new value for something that exists (e.g. a taller `lg`). The API does not
  change. A missing value becomes a token first.
- **B — widens the API:** a new value of an existing prop (`size="xl"`, `variant="success"`). Touches
  the type, the `data-ds-*` selector, tests, story, prop catalogue and the Figma axis. Recorded in the
  decision's record (ADR 0011 for Button).
- **C — maybe a decision:** a new axis. A moment (hover, pressed, focus) is a state → CSS. Something
  Base UI already provides (`data-disabled`, `data-checked`) → style its attribute. A setting the
  consumer chooses → a new prop, decided in an ADR or the README, expressed as `data-ds-*`, with tests,
  story and a regenerated catalogue.

**Public API** is everything a consumer of `@ds/react` can depend on: exported components, props and
their allowed values (prop catalogue, ADR 0006), `data-ds-*` attributes (ADR 0011), and token custom
properties (`tokens.css`). Internals (CSS Module code, which token a hover uses, JSX structure) are
not API. Before v0 breaking the API is cheap; after v0 every break is a major version.

## 5. Definition of done

A change is done when every row holds, not when the PR merges.

| Check                                        | Where                                         |
| -------------------------------------------- | --------------------------------------------- |
| `pnpm verify` passes                         | Local and CI                                  |
| Prop catalogue regenerated, if props changed | `pnpm prop-catalogue`                         |
| Decision recorded, if structural             | `docs/ADR/`                                   |
| Master updated from the merged code          | Its component page in Figma                   |
| Maps updated                                 | `.figma/maps/components.json` · `tokens.json` |
| Exploration copy deleted                     | Figma                                         |

## Lessons already paid for

- **Figma before the merge.** Rebinding masters while the change was still a branch left Figma ahead
  of `main`. Sync only after the merge, against `main`.
- **Stacked PRs.** The repository does not delete merged heads, so GitHub never retargets a stacked PR;
  each one merged into its base instead of `main`. Open every PR against `main`.
- **Hand-written labels.** A documentation text such as `font-family/sans: Inter` is not bound to the
  variable and stays wrong after the token changes. Search the documentation pages for the old value
  during step 04.
- **Instances follow their master.** When rebinding, change only nodes that are not inside an instance.
- **Font swaps need every font loaded.** Before changing a font-family variable, load every font used
  by the bound texts, including fallback glyph fonts, or `setValueForMode` fails.
