---
name: ds-style-to-css
description: 'Trigger: translate style JSON to CSS, JSON a .css, estilo JSON, CSS module from Figma JSON. Flag axes needing a new prop beyond Base UI and report them in Figma in Spanish.'
license: Apache-2.0
metadata:
  author: 'Manuel Aguilar'
  version: '1.0'
---

# ds-style-to-css

## Activation Contract

Load when a style JSON (a Figma export, a component spec, a variant/state table) is about to become a
component's `*.module.css` in `packages/react/src/<entry>/`. Run the prop check BEFORE writing CSS.

## Hard Rules

- Never add a prop of our own without the owner's explicit approval (ADR 0003, ADR 0011). A needed prop is a **finding to report**, not code to write, until approved.
- An approved prop needs **no ADR** when it follows the ADR 0011 pattern (rendered as `data-ds-<prop>`, union type exported, listed in the catalogue); ADR 0003 rule 5 covers it. Record it in `packages/react/README.md` instead. Only a prop that breaks the ADR 0011 pattern or ADR 0003 rules 1–4 goes through `ds-decide`.
- Never invent a token: every CSS value is `var(--ds-*)` mapped through `.figma/maps/tokens.json`. An unmapped value is a gap; report it.
- Read the Figma file key from `.figma/manifest.json` → `sources.main.key`; never hard-code it.
- The Figma report is written in neutral, professional Spanish. Code, CSS and comments stay in English.
- If the Figma write bridge is not connected, stop the Figma step and say so. Never fake the report.

## Decision Gates

Classify every axis/key in the JSON (details: `references/classification.md`):

| The axis value is…                                               | Class      | Action                             |
| ---------------------------------------------------------------- | ---------- | ---------------------------------- |
| An interaction state (`hover`, `focus`, `active`)                | `pseudo`   | CSS pseudo-class, no prop          |
| A Base UI state attribute (`data-disabled`, `data-checked`, …)   | `base-ui`  | Select on the attribute, no prop   |
| An existing Base UI prop (in `<Name>.props.json`)                | `base-ui`  | Select on its rendered attribute   |
| One of our props already shipped (e.g. Button `variant`, `size`) | `own`      | Select on `data-ds-*`, no new prop |
| None of the above                                                | `new-prop` | STOP: warn + Figma report          |

## Execution Steps

1. Identify the component and its folder in `packages/react/src/`.
2. Read its `<Name>.props.json` and Base UI's `<Name>DataAttributes.d.ts` (in `@base-ui/react/<entry>/`).
3. Classify each axis with the table above. Collect token gaps too.
4. If any `new-prop` exists: warn the user in chat (prop name, values, why Base UI does not cover it) and do NOT write CSS for those axes.
5. Write the Spanish report on page `0:1` of the design file following `assets/figma-report.md`; use figma-console (`figma_get_status`, `figma_navigate` with `lock: true`, `figma_execute`, `figma_capture_screenshot`).
6. Write CSS only for `pseudo`, `base-ui` and `own` axes, then run `pnpm prop-catalogue:check`.

## Output Contract

Return in chat:

- Table: axis → class → selector or "prop nueva".
- Proposed new props (name, type union, default) awaiting approval; point to `ds-decide` only if the prop breaks the ADR 0011 pattern.
- Figma report node ID and screenshot, or the reason it was not written.
- Token gaps found.

## References

- `references/classification.md` — how to sort an axis, with examples.
- `assets/figma-report.md` — layout and Spanish copy of the report.
- `../../../docs/ADR/0011-button-variant-and-size-are-props-rendered-as-data-attributes.md` — the pattern a new prop must follow.
- `../../../.figma/README.md` — reading and writing the design file.
