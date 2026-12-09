---
name: ds-screen-report
description: 'Trigger: screen report, reporte de pantalla, qué le falta al DS, map a screen image to the DS. Mock a screen with DS components in Figma and mark every gap.'
license: Apache-2.0
metadata:
  author: 'Manuel Aguilar'
  version: '1.0'
---

# ds-screen-report

## Activation Contract

Load when given a screen image plus an approved, numbered list of its UI elements (usually from an app's
`screen-design` skill), or with `/ds-screen-report` to fill a report marked pending. Input also names the
feature, the screen and the app's `design.md` path.

## Hard Rules

- Write ONLY on the Figma page `Reportes de pantallas`. Never edit a master, a variable or DS code.
- Build the mockup from **instances** of DS component sets, never copies or hand-drawn lookalikes.
- Bind every fill, stroke, spacing, radius and text property to a DS variable. A missing role is a gap to report, not a value to type.
- Figma copy is neutral, professional Spanish; this skill's chat output follows the user's language.
- Classify the elements exactly as listed: no new elements, no merged ones. An unclear element goes back to the caller as a question.
- If the Figma bridge is not connected, stop and return `pendiente: Figma sin conexión`. Never fake a report.
- Read the file key from `.figma/manifest.json` → `sources.main.key`.

## Decision Gates

| The element…                                                                   | Mark         | Drawn as                                                  | Routed to                                       |
| ------------------------------------------------------------------------------ | ------------ | --------------------------------------------------------- | ----------------------------------------------- |
| Is covered as is by a component + variant that exists in Figma AND `@ds/react` | 🟢 Encaja    | The instance, unmarked                                    | —                                               |
| Exists but lacks a value, variant or prop, or exists in Figma but not in code  | 🟠 Adaptable | Closest instance + `warning` border + short note          | `ds-change`                                     |
| Has nothing close in the DS                                                    | 🔴 Falta     | Hatched `danger` placeholder at the element's size, named | `ds-change`, or `ds-decide` if Base UI lacks it |

Two candidates: pick one, say why, list the other as an alternative. "Available in Flutter" is a table column only, never drawn.

## Execution Steps

1. `figma_get_status`, then `figma_navigate` with `lock: true`; stop as pending if not connected.
2. Inventory the DS (`references/inventory.md`): Figma component sets joined with `@ds/react` exports.
3. Classify each numbered element with the table above.
4. Build or replace the frame `<feature> / <screen>` (`references/report-layout.md`): header and counter, input image beside the mockup, numbered badges, marks, text table.
5. Run the end-of-run checks: every badge has a row and vice versa; zero unbound values; screenshot reviewed. Fix and repeat at most 3 times.

## Output Contract

Return to the caller:

- Frame link (`https://www.figma.com/design/<key>/?node-id=<id>`) and the counter `N elementos · a 🟢 · b 🟠 · c 🔴`.
- The table: `#` · element · mark · DS component and variant · what is missing or to change · in Flutter? · routed to.
- Gaps grouped by destination (`ds-change`, `ds-decide`), or `pendiente: <reason>` when it could not run.

## References

- `references/inventory.md` — listing and joining what the DS offers.
- `references/report-layout.md` — the frame, its variables and the checks.
- `../ds-change/references/workflow.md` — cases A/B/C that 🟠 and 🔴 feed.
- `../../../docs/superpowers/specs/2026-12-09-screen-to-ds-report-design.md` — the approved design.
- `../../../.figma/README.md` — reading and writing the design file.
