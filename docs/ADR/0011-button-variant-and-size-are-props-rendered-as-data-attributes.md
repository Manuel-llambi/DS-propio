# ADR 0011 — `Button` recibe sus primeras props propias, `variant` y `size`, y las expresa como atributos `data-<dataPrefix>-*`

- **Status:** Draft
- **Fecha:** 2026-12-03
- **Responsables:** Manuel Aguilar
- **Etiquetas:** components, figma
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0004 — Los estilos de los componentes se escriben como CSS Modules](./0004-component-styles-are-written-as-css-modules.md), [ADR 0006 — La superficie de props de `@ds/react` es un catálogo generado, versionado y verificado en CI](./0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md), [ADR 0009 — Los tokens se compilan en una sola stylesheet de custom properties, y el tema es un atributo en el elemento raíz](./0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md), [ADR 0019 — La casilla dentro de un pill es un módulo propio que compone `Checkbox` de Base UI bajo una etiqueta envolvente, no un `Badge`](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md), [ADR 0020 — `Card` es una superficie genérica propia, con los ejes `variant` y `tone`](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md)

## Contexto

Hasta hoy `Button` era la parte de Base UI con nuestra clase aplicada y ninguna prop propia
([ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)). Por eso solo se
estilizó la combinación Primary / md, y `packages/react/README.md` registraba los ejes de Figma como
un hueco: cualquiera de ellos sería una prop propia, y eso no se había pedido.

El 2026-12-03 el responsable pidió explícitamente agregar `variant` y `size` a `Button`, y fijó la
API y su forma de llegar a la stylesheet.

Medido el 2026-12-03 en el componente `Button` del archivo de diseño (component set `6:3994`), a
través del puente figma-console, en modo de solo lectura:

- Dos ejes de diseño además de `State`: `Variant` (`Primary`, `Secondary`, `Outline`, `Ghost`,
  `Danger`) y `Size` (`sm`, `md`, `lg`). Están registrados en
  [`.figma/maps/components.json`](../../.figma/maps/components.json).
- Las 35 variantes son 7 por valor de `Variant`: los cinco estados en `md`, y solo `Default` en
  `sm` y en `lg`. Los estados de `sm` y `lg` no están dibujados.
- Todas las propiedades están ligadas a variables, y cada variable tiene su token en
  [`.figma/maps/tokens.json`](../../.figma/maps/tokens.json). La tabla de tokens por variante y por
  tamaño vive en la stylesheet, que es su contrato.
- Para `Danger` / `Active` Figma reutiliza `color/danger/hover`. No existe `color.danger.active` en
  el conjunto de tokens, a diferencia de `brand` y `brand-secondary`, que sí tienen `active`.
- La altura de `md` es `size.36` y la de `sm` es `size.32`. La directriz DR5 de
  [`form-and-layering`](../design/form-and-layering.md) pide un área táctil de al menos 44 × 44
  puntos; solo `lg` (`size.44`) la alcanza.

La tensión: es la primera vez que la biblioteca tiene API propia. Lo que se elija aquí (nombres,
valores, cómo llega una prop a la stylesheet) se convierte en el patrón que copiará el siguiente
componente con ejes.

## Decisión

1. `Button` acepta todas las props de Base UI más dos propias: `variant`, con los valores
   `'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'` y valor por defecto `'primary'`, y
   `size`, con los valores `'sm' | 'md' | 'lg'` y valor por defecto `'md'`.
2. Los valores son los del eje de Figma del mismo nombre, en minúsculas. Un valor nuevo en Figma no
   llega al código sin un cambio en este módulo.
3. El componente renderiza las dos props como atributos `data-<dataPrefix>-variant` y
   `data-<dataPrefix>-size` (hoy `data-ds-variant` y `data-ds-size`), siempre presentes, incluidos
   los valores por defecto. No las reenvía como atributos `variant` ni `size`.
4. La stylesheet selecciona por esos atributos (`.root[data-ds-variant='secondary']`). No hay una
   clase por variante ni por tamaño.
5. Cada valor de la stylesheet es el token ligado en Figma. Donde Figma reutiliza un token para otro
   estado, el código hace lo mismo y no se crea un token para cerrar el hueco: `Danger` / `Active`
   usa `color.danger.hover`.
6. Los tipos de la unión se exportan (`ButtonVariant`, `ButtonSize`), y `Button.Props` / `ButtonProps`
   incluyen las dos props.

## Contrato

| Aspecto                                        | Dónde                                                                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Las props y los atributos (reglas 1, 3 y 6)    | [`packages/react/src/button/Button.ts`](../../packages/react/src/button/Button.ts)                                              |
| Los tokens por variante, tamaño y estado       | [`packages/react/src/button/Button.module.css`](../../packages/react/src/button/Button.module.css)                              |
| La superficie de props registrada              | [`packages/react/src/button/Button.props.json`](../../packages/react/src/button/Button.props.json), `pnpm prop-catalogue:check` |
| Que los atributos se rendericen                | [`packages/react/src/button/Button.test.tsx`](../../packages/react/src/button/Button.test.tsx), `pnpm test`                     |
| Los ejes de Figma de los que salen los valores | [`.figma/maps/components.json`](../../.figma/maps/components.json) → `Button`                                                   |
| El prefijo del atributo                        | `/ds.config.json` → `dataPrefix`; `pnpm init-ds` reescribe los literales `data-ds-`                                             |
| Aplicación de las reglas 2 y 5                 | Ninguna. Nada compara los valores de la unión con los ejes de Figma ni los tokens de la stylesheet con las variables ligadas.   |

## Consecuencias

**Positivas**

- Las 15 combinaciones de variante y tamaño se pueden usar desde `@ds/react`, con los tokens que
  liga Figma y sin ningún valor literal.
- El estado visual está en el DOM: el inspector del navegador muestra `data-ds-variant="outline"`,
  y un test o una regla de CSS de un consumidor lo pueden leer sin conocer nombres de clase con
  ámbito.
- Las props y sus valores por defecto quedan en el catálogo, así que cambiarlas es un diff
  revisable.

**Negativas / compromisos**

- `Button` ya no es un _pass-through_: tiene API propia, y quitar o renombrar un valor es un
  _breaking change_ para quien lo use. Base UI no tiene props llamadas `variant` ni `size` en
  `Button`; si las añadiera, la nuestra la ocultaría.
- Los atributos `data-ds-*` son visibles para cualquier consumidor, así que de hecho son una API de
  estilos: alguien puede escribir `[data-ds-variant='danger']` en su CSS y depender de ello, cosa que
  no ocurre con una clase con ámbito.
- `md` mide 36px y `sm` 32px, por debajo del área táctil de 44 × 44 puntos de DR5. Es un hallazgo,
  no una decisión: este registro no lo resuelve, y la pregunta OQ2 de `form-and-layering` sigue
  abierta.
- `Danger` no tiene un estado `Active` distinto de `Hover`. Si el diseño lo quiere, hace falta un
  token nuevo, y añadirlo es decisión del responsable de los tokens.
- Los estados de `sm` y `lg` no están dibujados en Figma; el código les aplica los colores de los
  estados de `md`, que es una inferencia, no una medición.
- En Figma, `Outline` / `Focus` sustituye el trazo interior de 1px por el de foco, y la celda mide
  2px menos de ancho. El código conserva el borde durante el foco para que el botón no cambie de
  ancho al recibirlo.
- **Fallo silencioso:** un valor que no está en la unión (por ejemplo desde JavaScript sin tipos)
  se renderiza en el atributo, ningún selector lo encuentra, y el botón aparece sin color ni
  tamaño, sin ningún error.
- **Fallo silencioso:** si Figma cambia un eje o un token ligado, nada en este repositorio lo nota.

## Alternativas consideradas

**Una clase por variante y por tamaño** (`styles.secondary`, `styles.lg`), elegida por el componente
según la prop. Es lo habitual con CSS Modules. No se eligió: el estado queda oculto tras un nombre
con ámbito, hace falta un mapa de prop a clase en el componente, y no sigue la convención que ya
usan Base UI (`data-disabled`) y los tokens (`data-ds-theme`), donde el estado se expresa como
atributo.

**Omitir los atributos cuando la prop tiene su valor por defecto**: un DOM más corto. No se eligió:
la stylesheet tendría que tratar la ausencia del atributo como `primary` / `md`, lo que duplica el
valor por defecto entre el componente y el CSS.
