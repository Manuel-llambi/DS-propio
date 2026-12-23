# Architecture Decision Records (ADRs)

Each ADR captures one architecturally significant decision: its context, the decision, and its
consequences. ADRs are immutable once **Accepted** — to change a decision, supersede it with a new
ADR rather than editing the old one.

**An ADR records the decision and stays agnostic; it does not restate the specifics that realize
it.** Those specifics — schemas, scripts, generated files, code snippets, or reference docs — are
the decision's **contracts**, and they live with the code they govern. An ADR _links_ its
contracts in a `## Contract` table; it does not inline them. The shape is in
[`0000-template.md`](./0000-template.md). This is deliberate: contracts evolve with the
implementation, so keeping them out of the record is what lets an Accepted ADR stay stable instead
of being rewritten every time the details move.

**Statuses:** `Draft` → `Proposed` → `Accepted` → (`Superseded by NNNN` | `Deprecated`)

**Pre-v0 status policy.** Until the first release there is nothing downstream to protect, so the
immutability rule above is not yet in force — ADRs are edited in place and most stay **Draft**,
because decisions can still move. Only foundational decisions **already mechanized in code** are
**Accepted**. At v0 the Accepted-is-immutable / supersede-don't-edit discipline switches on for
good.

That bar is worth stating plainly, because it is the one that keeps this folder honest: _a
decision nobody has implemented is a Draft, however confident it sounds._

## The records

Two records were carried over from the template this repository was scaffolded from, because both
describe how **this repository** is organised and both are still mechanized here:

- **0001** — every layer describes itself, and pointers are verified (`pnpm verify:docs`).
- **0002** — design guidance lives in `docs/design/` as checkable principles
  (`pnpm design-index:check`).

The template's other records governed its contract engine, which was not carried over, so they
were left behind. Decisions about the React library start at **0003**. Decisions about the token
system start at **0007**.

> **The table below is generated** by `pnpm adr-index` from the records themselves — the number from
> the filename, the title from the H1, the status from each record's `Status:` line. Do not edit it
> by hand; `pnpm adr-index:check` fails the build when it drifts. That is also why a record's status
> is only ever changed **in the record**.

<!-- adr-index:start -->

| #                                                                                                       | Title                                                                                                                                                                      | Status   |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| [0001](./0001-every-layer-is-self-describing.md)                                                        | Cada capa se describe a sí misma, y el contexto se obtiene bajo demanda en lugar de imponerse                                                                              | Accepted |
| [0002](./0002-design-guidelines-live-in-docs-design-as-principles-agents-can-check.md)                  | Las directrices de diseño viven en `docs/design` como principios que un agente puede verificar, no como recetas que copia                                                  | Draft    |
| [0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)                                 | `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente                                                                        | Draft    |
| [0004](./0004-component-styles-are-written-as-css-modules.md)                                           | Los estilos de los componentes se escriben como CSS Modules                                                                                                                | Draft    |
| [0005](./0005-one-folder-per-component-named-after-its-base-ui-entry-point.md)                          | Una carpeta por componente, nombrada según su punto de entrada de Base UI                                                                                                  | Draft    |
| [0006](./0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md)                               | La superficie de props de `@ds/react` es un catálogo generado, versionado y verificado en CI                                                                               | Draft    |
| [0007](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md)                              | Los tokens se escriben como JSON DTCG 2025.10, un archivo por colección                                                                                                    | Draft    |
| [0008](./0008-two-token-tiers-semantic-colour-references-primitives.md)                                 | Dos niveles de tokens: el color semántico referencia primitivos, y las rutas reflejan los nombres de Figma                                                                 | Draft    |
| [0009](./0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md) | Los tokens se compilan en una sola stylesheet de custom properties, y el tema es un atributo en el elemento raíz                                                           | Accepted |
| [0010](./0010-icons-come-from-lucide.md)                                                                | Los iconos provienen de Lucide, a través de `lucide-react`                                                                                                                 | Draft    |
| [0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)                         | `Button` recibe sus primeras props propias, `variant` y `size`, y las expresa como atributos `data-<dataPrefix>-*`                                                         | Draft    |
| [0012](./0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md)                   | `TextArea` es un módulo propio sobre un `<textarea>` nativo, no un eje de `Input`                                                                                          | Draft    |
| [0013](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md)                                 | Los tokens también se compilan en un paquete Dart, generado y versionado, que solo alimenta componentes de UI                                                              | Accepted |
| [0014](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)         | El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente                                                                         | Accepted |
| [0015](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md)                 | Los widgets de Flutter viven en este repositorio, como un paquete Dart junto al de tokens                                                                                  | Draft    |
| [0016](./0016-flutter-widgets-are-reviewed-in-a-widgetbook-app.md)                                      | Los widgets de Flutter se revisan en una app de Widgetbook                                                                                                                 | Draft    |
| [0017](./0017-a-pre-commit-hook-stops-a-commit-whose-generated-token-package-is-stale.md)               | Un hook pre-commit frena el commit cuyo paquete de tokens generado quedó desactualizado                                                                                    | Accepted |
| [0018](./0018-a-read-only-mcp-server-in-packages-mcp-serves-the-artifacts-the-repo-already-checks.md)   | Un servidor MCP de solo lectura en `packages/mcp` sirve a los agentes los artefactos que este repositorio ya genera y verifica                                             | Draft    |
| [0019](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)     | La casilla dentro de un pill es un módulo propio que compone `Checkbox` de Base UI bajo una etiqueta envolvente, no un `Badge`                                             | Draft    |
| [0020](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md)                      | `Card` es una superficie genérica propia, con los ejes `variant` y `tone` y las partes `Header`, `Title`, `Description` y `Footer`, sin Base UI debajo; no una `HabitCard` | Draft    |
| [0021](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)    | Los roles tipográficos son tokens compuestos `typography` que nombran combinaciones de primitivos existentes, sin un componente `Text`                                     | Draft    |
| [0022](./0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md)               | `Badge` es un módulo propio no interactivo, con una sola apariencia y una prop `icon`, sin Base UI debajo                                                                  | Draft    |
| [0023](./0023-the-drawer-grabber-is-a-decorative-part-of-our-own-for-the-bottom-side.md)                | El asa del cajón inferior es una parte propia y decorativa, `Drawer.Grabber`, que el consumidor coloca; no se llama `Handle` y no tiene gesto propio                       | Draft    |
| [0024](./0024-the-drawer-header-is-a-part-of-our-own-with-a-trailing-slot.md)                           | El encabezado del `Drawer` es una parte propia, `Drawer.Header`: el título y la descripción apilados y un hueco libre a su derecha                                         | Draft    |

<!-- adr-index:end -->

## Adding an ADR

1. Copy [`0000-template.md`](./0000-template.md); number it sequentially (`NNNN-kebab-title.md`).
2. Start at **Draft**; promote as the decision firms up and lands in code. The status lives in the
   record and nowhere else.
3. Run **`pnpm adr-index`**, and commit the regenerated table. Never edit it by hand.

`pnpm adr-index:check` fails the build if you skip step 3 — an ADR that is not in the index does not
exist, because nobody browses a directory listing.

The `ds-decide` skill does all three, and will refuse to bundle two separable decisions into one
record.

## What belongs here, and what does not

|                                                        | Goes in          | Why                                                                     |
| ------------------------------------------------------ | ---------------- | ----------------------------------------------------------------------- |
| "We will namespace every custom property"              | `docs/ADR/`      | A decision. Changing it later has consequences worth tracing.           |
| "The Figma file has 41 variables across 3 collections" | `docs/research/` | A measurement. It has no consequences; it is evidence _for_ a decision. |
| The JSON Schema that enforces the decision             | next to the code | A contract. It moves with the implementation.                           |

`docs/research/` is the **pre-decision** space and `docs/ADR/` is the **post-decision** space. A
research document ends in open questions; an ADR answers one of them.

## Writing one that is worth reading

- **One decision per record.** If the draft contains two "we will" sentences that could be argued
  separately, it is two ADRs.
- **Context is evidence, not narrative.** Prefer a measured number to an adjective. "The manifest
  is 1.79 MB, so reading it to answer a question about one component is not viable in a context
  window" is context; "the manifest is quite large" is not.
- **Consequences must include real negatives.** An ADR with only positives was not a decision, it
  was an announcement. Name what this costs, what it forecloses, and what will go wrong quietly.
- **Alternatives considered** are only worth writing where someone would genuinely have chosen
  differently. Do not pad.
