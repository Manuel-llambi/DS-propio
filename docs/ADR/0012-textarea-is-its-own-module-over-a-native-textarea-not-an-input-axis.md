# ADR 0012 — `TextArea` es un módulo propio sobre un `<textarea>` nativo, no un eje de `Input`

- **Status:** Draft
- **Fecha:** 2026-12-09
- **Responsables:** Manuel Aguilar
- **Etiquetas:** componentes, figma
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0005 — Una carpeta por componente, nombrada según su punto de entrada de Base UI](./0005-one-folder-per-component-named-after-its-base-ui-entry-point.md), [ADR 0019 — La casilla dentro de un pill es un módulo propio que compone `Checkbox` de Base UI bajo una etiqueta envolvente, no un `Badge`](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)

## Contexto

El reporte de pantalla del formulario de hábito marca como faltante un campo multilínea de unas tres
líneas (fila 8 del frame `57:2351`). La evidencia está en el informe
[0001 — Campo de texto multilínea](../research/0001-textarea-multiline-field.md); lo que obliga a
decidir es esto:

- `@base-ui/react@1.9.0` no exporta ningún componente multilínea. `Input` y `Field.Control` están
  tipados sobre `<input>`: aceptan `render` con cualquier elemento, pero sus props no incluyen
  `rows`, y nada en los tipos garantiza que el cableado de `Field` funcione sobre un `<textarea>`.
- El [ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md) solo cubre módulos
  que reexportan un punto de entrada de Base UI; su regla 5 cubre que dejen de ser un
  _pass-through_. Un componente que Base UI no tiene queda fuera de las reglas 1 a 5, y el skill
  `ds-change` exige un registro antes de construirlo.
- El [ADR 0005](./0005-one-folder-per-component-named-after-its-base-ui-entry-point.md) nombra cada
  carpeta según su punto de entrada de Base UI, y este componente no tiene ninguno.
- La exploración en Figma, aprobada por el responsable (component set `Text Area`, `65:3134`), tiene
  los mismos seis estados que `Input` (`6:4494`) y las mismas variables ligadas, salvo el padding
  vertical (`spacing.8`) y la altura (`size.80`, el paso más cercano a tres líneas: 3 × 20 + 2 × 8 =
  76).

El 2026-12-09 el responsable consideró dos opciones: un módulo `TextArea` independiente, o un eje
`multiline` en `Input`, y eligió la primera.

## Decisión

1. El campo multilínea es un módulo propio, `TextArea`, que renderiza un `<textarea>` nativo. No es
   una prop ni un eje de `Input`, e `Input` no gana ninguna prop por esta decisión.
2. El módulo vive en `packages/react/src/text-area/`, y el archivo del módulo es `TextArea.ts`.
   **Regla de nombre aplicada:** a falta de punto de entrada de Base UI, la carpeta es el nombre de
   la exportación principal en kebab-case. Esto extiende el ADR 0005, que no prevé el caso; si se
   repite, la regla pertenece a ese registro.
3. No se añade ninguna dependencia en tiempo de ejecución. El comportamiento es el del `<textarea>`
   nativo más el cableado de `Field` de Base UI; si ese cableado no puede probarse con un test, el
   módulo no se publica y este registro se revisa.
4. Los estados (disabled, invalid, focus, filled) llegan de `Field` y de los atributos nativos,
   igual que en `Input`. No existe una prop para ningún estado.
5. La stylesheet usa los mismos tokens que `Input` para cada estado. Las únicas diferencias son las
   que liga Figma: padding vertical `spacing.8` y una altura mínima `size.80`. La altura es un
   mínimo, no un valor fijo.
6. `TextArea` no tiene props propias. Las que acepta son las del `<textarea>` nativo y las que
   necesite el cableado de `Field`. Una prop propia futura sigue el patrón del
   [ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md) y se registra
   en `packages/react/README.md`.
7. El control nativo de redimensionado no se muestra: el usuario no puede cambiar el tamaño de la
   caja arrastrando (`resize: none`). Decidido por el owner el 2026-12-09.
8. La caja no crece con el contenido. Cuando el texto supera su altura, la caja muestra scroll
   vertical (`overflow-y: auto`). Sin JavaScript de auto-crecimiento ni `field-sizing`. Decidido por
   el owner el 2026-12-09.
9. La caja ocupa todo el ancho de su contenedor (`width: 100%`). El 240 de Figma es el ancho del
   ejemplo, no un valor del componente. Decidido por el owner el 2026-12-09.

## Contrato

| Aspecto                                  | Dónde                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| El módulo y su cableado a `Field`        | [`TextArea.ts`](../../packages/react/src/text-area/TextArea.ts)                                              |
| Los tokens por estado (regla 5)          | [`TextArea.module.css`](../../packages/react/src/text-area/TextArea.module.css)                              |
| Que el cableado de `Field` funcione      | [`TextArea.test.tsx`](../../packages/react/src/text-area/TextArea.test.tsx), `pnpm test`                     |
| La superficie de props (regla 6)         | [`TextArea.props.json`](../../packages/react/src/text-area/TextArea.props.json), `pnpm prop-catalogue:check` |
| La entrada en la documentación de la lib | [`packages/react/README.md`](../../packages/react/README.md) → «The TextArea»                                |
| El diseño de origen                      | Figma, component set `Text Area` (`65:3134`); sin entrada en `.figma/maps/components.json`                   |
| Aplicación de las reglas 4 y 5           | Ninguna. Nada compara los tokens de `TextArea` con los de `Input` ni con Figma.                              |

## Consecuencias

**Positivas**

- La API de `TextArea` es la de un `<textarea>`: `rows` existe y `type` no, sin uniones de props de
  dos elementos distintos.
- `Input` conserva su API: `leadingIcon` no tiene que convivir con un modo multilínea en el que no
  tiene sentido.
- Reutilizar los tokens de `Input` hace que los dos campos se vean como una familia sin crear tokens
  nuevos.

**Negativas / compromisos**

- **Coste:** es el primer módulo de `@ds/react` que no reexporta Base UI. El seam del ADR 0003 no
  aplica, y el mantenimiento del cableado con `Field` es nuestro, no de upstream.
- **Coste:** los tipos de Base UI para `Field.Control` son de `<input>`. Si el módulo se apoya en él,
  hay que adaptar los tipos de valor, eventos y ref a mano, y esa adaptación puede romperse en una
  versión menor de Base UI sin error visible.
- **Lo que cierra:** un `Input` que cambia a multilínea según una prop. Un formulario que alterne
  entre una y varias líneas tiene que cambiar de componente.
- **Lo que cierra:** si Base UI añade un componente multilínea, este módulo no lo reexporta. Pasar a
  él es un cambio de API y un registro nuevo.
- **Fallo silencioso:** la paridad visual con `Input` es una copia. Si cambia un token de
  `Input.module.css`, nada avisa de que `TextArea.module.css` quedó desalineado.
- **Fallo silencioso:** que `Field` etiquete, valide y marque `data-invalid` / `data-disabled` sobre
  un `<textarea>` es una suposición sacada del código compilado, no de los tipos. Sin el test de la
  regla 3, un fallo de cableado se ve como un campo sin estado de error, sin ningún error.
- **Fallo silencioso:** la regla de nombre de la carpeta (regla 2) no la comprueba nada, igual que
  el resto del ADR 0005.

## Alternativas consideradas

**Un eje `multiline` en `Input`**, que renderiza un `<textarea>` cuando está activo. Habría un solo
componente para los dos casos. No se eligió: `Input` tendría que aceptar las props de dos elementos
distintos (`rows` no existe en `<input>`, `type` no existe en `<textarea>`), y su prop propia
`leadingIcon` no tiene sentido en varias líneas.
