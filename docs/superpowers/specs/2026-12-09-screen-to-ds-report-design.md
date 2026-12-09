# Screen image → DS gap report — design

- **Date:** 2026-12-09
- **Status:** Approved in conversation, section by section; awaiting review of this written spec.
- **Repos:** Ciudad de hábitos (Flutter + Flame app) and this design system.

## Intent

While a feature is specified in Ciudad de hábitos, its screens are defined by an **image** the owner
provides. The app has no settled design system yet, so **the approved image is the design** the app
implements. Separately, the design system measures what it lacks to build that image: a mockup of the
screen made from DS components, with every gap marked. When the DS closes its gaps, the owner will
connect the DS to the app and synchronize them; that connection is out of scope here.

Direction of dependency:

```
app: idea → image (owner approves) → design.md → agent implements
                     │
                     └──▶ DS: ds-screen-report → mockup + gaps → ds-change / ds-decide
```

### Success criteria

1. Each defined screen ends with its approved image saved in the app's feature spec and a `## Pantallas`
   subsection in that feature's `design.md`.
2. Each defined screen has a report frame in the DS Figma file whose numbered elements match its table
   one to one, with zero values unbound from variables.
3. Every gap in the report names what to add or change and where it goes (`ds-change` or `ds-decide`).
4. Nothing in this workflow edits a Figma master, a Figma variable, or DS code.

### Out of scope

- Building Flutter widgets that mirror DS components, and where they would live (deferred by the owner).
- Generating tokens as Dart.
- Closing the gaps: they are routed to `ds-change` / `ds-decide`, which run their own cycle.

## Pieces

Two skills, each owned by the repo whose knowledge it needs.

### `screen-design` — app repo, `.claude/skills/screen-design/`

Triggered when `specify` (or the agent in general) needs to define how a screen looks, or by hand with
`/screen-design`. Artifacts it writes follow the app's conventions: Spanish documents, English file names.

1. Ask the owner for the screen image and one line of context: which screen, which feature.
2. **Reading gate.** Present the numbered list of UI elements read from the image (e.g. "text field
   'Hábito'", "date selector", "primary button 'Guardar'"). Ask about ambiguous elements instead of
   guessing. The owner approves or corrects the list; the image counts as approved with it.
3. Save the image to `docs/specs/<feature>/screens/<screen-slug>.png`. Never to `sources/`, which is
   raw, read-only material.
4. Read the DS repo path from `<app>/context/design-system.md`, then run the DS repo's
   `ds-screen-report` skill with the image and the approved list.
5. Write the `## Pantallas` subsection in the feature's `design.md` (format below).

### `ds-screen-report` — DS repo, `.claude/skills/ds-screen-report/`

Input: an image and an approved, numbered list of elements, plus the feature, screen name and the app's
`design.md` path. Can also be run alone (`/ds-screen-report`) to fill a pending report.

1. Inventory the DS: component sets in the Figma file (variants and properties) and the entries exported
   by `@ds/react` (`packages/react/src/index.ts`, `prop-catalogue.json`).
2. Classify each element (below).
3. Build or replace the report frame in Figma.
4. Return the frame link and the gap summary.

It only writes on the report page. It never edits masters or variables, so the rule that Figma follows
`main` after the merge is untouched.

## Classification — two axes

**Axis 1: fit in the DS** — drawn on the mockup.

| Mark         | Meaning                                                                                                         | Drawn as                                                                      | Routed to                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------- |
| 🟢 Fits      | A component and variant cover it as is, **and** it exists in both Figma and `@ds/react`                         | The instance, unmarked                                                        | —                                                 |
| 🟠 Adaptable | It exists but lacks a value, variant or prop (`ds-change` cases A/B), or exists in Figma but not in `@ds/react` | The closest instance, a warning border and a short note ("missing `size=xl`") | `ds-change`                                       |
| 🔴 Missing   | Nothing close exists                                                                                            | A hatched placeholder at the element's size, named ("DatePicker")             | `ds-change`, or `ds-decide` when Base UI lacks it |

When two components could serve, pick one, state why, and list the other as an alternative.

**Axis 2: available in Flutter** — a column in the table only, never drawn. Until the widget question is
settled it reads "no" for almost everything.

## The Figma report

- **Page:** `Reportes de pantallas`, one frame per screen, named `<feature> / <screen>`. Re-running a
  screen replaces its frame; the report always shows the DS as it is now.
- **Frame, top to bottom:**
  1. Header: feature, screen, date, the app's `design.md` path, and a counter
     "N elementos · a 🟢 · b 🟠 · c 🔴".
  2. Side by side: the input image unchanged; the mockup at the same size, built from **instances** of DS
     components. Every element carries the number of its table row.
  3. Text report: `#` · element · mark · DS component and variant · what is missing or to change ·
     in Flutter? · routed to.
- **Rules:** every fill, stroke, spacing, radius and text property bound to DS variables; Spanish copy,
  like the rest of the file's documentation; when a variant needed for a 🟠 does not exist, use the
  closest and note the difference.

## The `design.md` section (app)

Added as `## Pantallas` after `## Interfaz (UI)`, one subsection per screen:

```markdown
## Pantallas

### Crear hábito

![Crear hábito](screens/<screen-slug>.png)

- **Imagen aprobada:** 2026-12-09. Es el diseño de referencia para implementar.
- **Elementos:**
  1. Campo de texto "Hábito"
  2. Selector de fecha "Empieza el" — nuevo para la app
  3. Botón principal "Guardar"
- **Reporte del DS:** <Figma frame link>. Al 2026-12-09: 3 elementos · 1 🟢 · 1 🟠 · 1 🔴.
```

- The image and the element list are what the agent implements; the DS report is traceability only.
- In `## Interfaz (UI)`, "Links de diseño" points to this section instead of repeating image paths.
- An element absent from the inventory in `<app>/context/design-system.md` is marked **"nuevo para la app"**.
  The app's existing rule then applies (add it to `design-system.md` and log it in `decisions.md`); this
  skill does not add it.
- Re-doing a screen replaces its subsection with the new date.

## Errors and edge cases

| Situation                          | Behaviour                                                                                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Figma bridge not connected         | Save the image and the `design.md` subsection anyway; "Reporte del DS" reads "pendiente: Figma sin conexión". Never fake a report. Fill it later with `/ds-screen-report`. |
| DS repo path missing or unreadable | Same as above, naming the missing entry in `<app>/context/design-system.md`.                                                                                               |
| Ambiguous element                  | Resolved at the reading gate, before any report.                                                                                                                           |
| Two candidate components           | Choose one with a reason; the other goes in the table as an alternative.                                                                                                   |
| In Figma, not in `@ds/react`       | 🟠 with the note "existe en Figma, falta en código".                                                                                                                       |
| DS changed after the report        | The `design.md` summary carries its date; re-running replaces the frame and updates the line.                                                                              |

## Validation

- End-to-end run on a real screen: the plot card in `sources/screenshots/` (`Parcela válida@2x.png`).
  Expected, for example: the buttons map to `Button` (🟢 or 🟠 on size), the icon circle is 🔴.
- Report checks, run by the skill before returning: every mockup number has a table row and vice versa;
  zero unbound values in the frame (same audit used on the Workflow page); a screenshot reviewed.
- DS repo: `pnpm verify:docs` passes with the new skill. App repo: the skill follows its skill
  conventions.

## Prerequisites to build

- An entry in the app's `<app>/context/design-system.md` with the DS repo path.
- The app session must be able to read the DS repo (added directory or permission).
- The Figma bridge (figma-console Desktop Bridge) connected to the DS file during a report.
