# ADR 0019 — La casilla dentro de un pill es un módulo propio que compone `Checkbox` de Base UI bajo una etiqueta envolvente, no un `Badge`

- **Status:** Draft
- **Fecha:** 2026-12-17
- **Responsables:** Manuel Aguilar
- **Etiquetas:** componentes, a11y
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0011 — `Button` recibe sus primeras props propias, `variant` y `size`, y las expresa como atributos `data-<dataPrefix>-*`](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md), [ADR 0012 — `TextArea` es un módulo propio sobre un `<textarea>` nativo, no un eje de `Input`](./0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md), [ADR 0020 — `Card` es una superficie genérica propia, con los ejes `variant` y `tone`](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md), [ADR 0022 — `Badge` es un módulo propio no interactivo, con una sola apariencia y una prop `icon`](./0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md)

## Contexto

La pantalla de inicio de la app de hábitos muestra pills sobre un mapa, cada uno con una casilla y
una etiqueta, en tres estados: sin marcar, marcado (verde) y «por vencer» (rojo, con un triángulo
de advertencia). La evidencia está en el informe
[0003 — Casilla dentro de un pill](../research/0003-checkbox-inside-a-pill.md); lo que obliga a
decidir es esto:

- El responsable lo llamó primero «Badge de identificación», pero confirmó el 2026-12-17 que el
  usuario marca la casilla. Un badge no es interactivo; esto es un control de formulario.
- `@base-ui/react@1.9.0` no exporta badge ni chip. Sí exporta `Checkbox`, cuyo `Root` renderiza un
  `<span>` con un `<input>` oculto para admitir una etiqueta envolvente, el patrón que su
  documentación llama el más simple.
- El [ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md) cubre módulos que
  reexportan un punto de entrada; un contenedor propio alrededor de uno queda fuera de sus reglas 1
  a 5, como `TextArea` ([ADR 0012](./0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md)).
- El responsable decidió el 2026-12-17 que el estado «por vencer» no forma parte del componente:
  `CheckboxChip` solo tiene marcado y sin marcar.
- Los tokens del `Checkbox` existente (relleno `brand.default`, caja `size.16`) no coinciden con lo
  que se ve en la captura. La propuesta de tokens está en la exploración de Figma
  `CheckboxChip / exploración` (página `↳ Checkbox Chip`), construida solo con variables existentes.

El responsable decidió el 2026-12-17 el nombre (`CheckboxChip`), que no haya estado «por vencer» y
que haya un espejo en Flutter, y aprobó los tokens de la exploración. Hover y modo oscuro siguen
abiertos (ver más abajo).

## Decisión

1. La casilla dentro de un pill es un módulo propio de `@ds/react` llamado `CheckboxChip`, en
   `packages/react/src/checkbox-chip/`, no un `Badge` ni un eje de `Checkbox`. `Checkbox` no gana
   ninguna prop por esta decisión.
2. El módulo compone `Checkbox.Root` y `Checkbox.Indicator` de Base UI dentro de una etiqueta
   envolvente que dibuja el pill, de modo que toda la superficie del pill marca y desmarca. No se
   añade ninguna dependencia en tiempo de ejecución, y el comportamiento (teclado, foco, formulario,
   nombre accesible) es el de Base UI.
3. Marcado y sin marcar son los únicos estados visuales, y son estados de Base UI. La stylesheet los
   lee solo con `data-checked` y `data-unchecked` (y `data-disabled`, pseudo-clases para hover y
   foco). No existe una prop para ellos.
4. `CheckboxChip` no tiene props propias: su API es la de `Checkbox.Root` más el texto de la
   etiqueta como hijo. No hay estado «por vencer», ni prop `appearance`, ni icono de advertencia.
5. `data-invalid` queda reservado para errores de validación reales cuando el componente esté dentro
   de un `Field`; no se usa para comunicar estados del negocio.
6. La posición del pill sobre el mapa es maquetación de la app, no del componente: el módulo no fija
   posición ni coordenadas.
7. Ningún token se crea para este componente dentro de su PR. Un valor que falte se propone en un PR
   de tokens aparte, con aprobación del responsable
   ([ADR 0007](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md),
   [ADR 0008](./0008-two-token-tiers-semantic-colour-references-primitives.md)).
8. `CheckboxChip` tiene un widget espejo en `ds_ui`, `DsCheckboxChip`, en
   `packages/ui_dart/lib/src/checkbox_chip/`, según el
   [ADR 0015](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md):
   los mismos dos estados, con estilos de `ds_tokens`.

9. Los tokens de cada parte y estado son los de la tabla de la exploración de Figma, aprobada por el
   responsable el 2026-12-17. Son todos existentes, así que no hace falta un PR de tokens previo
   (regla 7). Las diferencias con la captura (fondo blanco y no crema, borde marcado más claro,
   borde de 2 y no ~1,5, alto de 44 y no ~36) se aceptan como están.

**No decidido** (preguntas abiertas, para el responsable):

- Hover y modo oscuro: la exploración no los cubre.

## Contrato

| Aspecto                              | Dónde                                                                                        |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| La evidencia                         | [`docs/research/0003-checkbox-inside-a-pill.md`](../research/0003-checkbox-inside-a-pill.md) |
| La propuesta visual y de tokens      | Figma, página `↳ Checkbox Chip`, sección `CheckboxChip / exploración`                        |
| El módulo, su stylesheet y sus tests | `packages/react/src/checkbox-chip/`, cuando exista                                           |
| El widget Flutter (regla 8)          | `packages/ui_dart/lib/src/checkbox_chip/`, cuando exista                                     |
| La superficie de props (regla 4)     | El `<Name>.props.json` generado del módulo, `pnpm prop-catalogue:check`, cuando exista       |
| Las partes de Base UI que compone    | [`packages/react/src/checkbox/Checkbox.ts`](../../packages/react/src/checkbox/Checkbox.ts)   |

## Consecuencias

**Positivas**

- El comportamiento de casilla (teclado, foco, formulario, nombre accesible) llega de Base UI sin
  escribirlo: el módulo solo añade el contenedor.
- Sin props propias, la API no crece: no hay nada que listar en «Props of our own» ni que tipar más
  allá de `Checkbox.Root`.
- `Checkbox` conserva su API y su estilo; los formularios que ya lo usan no cambian.

**Negativas / compromisos**

- **Coste:** es el segundo módulo que no reexporta un punto de entrada de Base UI. El cableado entre
  la etiqueta envolvente y `Checkbox.Root` es nuestro, y un cambio upstream en cómo `Root` encuentra
  su etiqueta puede romperlo.
- **Lo que cierra:** el estado «por vencer» de la pantalla. Si la app lo necesita, lo resuelve fuera
  del componente o se abre otro registro.
- **Lo que cierra:** un `Badge` genérico que «también» sea clicable. Si la app necesita un badge no
  interactivo, es otro componente y otro registro.
- **Fallo silencioso:** si la stylesheet copia tokens de `Checkbox`, el pill queda alineado con
  `Checkbox` hoy y nada avisa cuando uno de los dos cambie.
- **Fallo silencioso:** el pill mide unos 36 pt de alto en la captura; la exploración usa `size/44`
  para cumplir DR5 de [`form-and-layering`](../design/form-and-layering.md), pero nada comprueba la
  altura en código.

## Alternativas consideradas

**Un `Badge` con una casilla dentro**, como lo llamó el diseño. No se eligió: un badge comunica que
el elemento no es interactivo, y aquí la superficie entera es un control.

**Un eje nuevo en `Checkbox`** (por ejemplo una variante «pill»). Habría un solo componente. No se
eligió: `Checkbox` estiliza solo la caja y deja la etiqueta al consumidor; el pill sería una prop que
no tiene sentido para la casilla suelta.

**Un estado «por vencer» como prop propia** (`appearance="warning"` con un texto accesible
obligatorio). Se consideró y el responsable lo descartó el 2026-12-17: el componente queda con dos
estados. Tampoco se habría expresado con `data-invalid`, porque anuncia un error de validación que
no existe.
