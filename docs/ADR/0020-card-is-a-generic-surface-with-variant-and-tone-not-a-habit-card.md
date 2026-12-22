# ADR 0020 — `Card` es una superficie genérica propia, con los ejes `variant` y `tone`, sin partes y sin Base UI debajo; no una `HabitCard`

- **Status:** Draft
- **Fecha:** 2026-12-22
- **Responsables:** Manuel Aguilar
- **Etiquetas:** componentes
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0011 — `Button` recibe sus primeras props propias, `variant` y `size`, y las expresa como atributos `data-<dataPrefix>-*`](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md), [ADR 0015 — Los widgets Flutter viven en este repositorio](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0019 — La casilla dentro de un pill es un módulo propio](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)

## Contexto

La pantalla de inicio de la app de hábitos muestra tres superficies con forma de tarjeta: la tarjeta
de título que flota sobre el mapa y las tarjetas de hábito completado y pendiente dentro del drawer.
La evidencia está en el informe [0004 — Card genérica](../research/0004-generic-card.md). Lo que
obliga a decidir es esto:

- El informe de pantalla `home / Drawer desplegado` (Figma, nodo `122:2308`) marca las tres como
  🔴 Falta: el sistema no tiene nada parecido.
- `@base-ui/react@1.9.0` no exporta tarjeta. `PreviewCard` es un popup que se abre sobre un enlace,
  no un contenedor estático. Sería el primer módulo de `@ds/react` sin un componente de Base UI
  debajo, fuera de las reglas 1 a 5 del
  [ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md).
- Según el informe, las tres tarjetas difieren en dos cosas independientes: si se separan del fondo
  con un borde o con una sombra, y el color del borde (verde en la completada, neutro en la
  pendiente).
- Lo de adentro de cada tarjeta es distinto (casilla, badge y progreso en una; título y botón de
  icono en otra) y pertenece al dominio de la app.
- «Card» ya es un valor de `Toast.Root` `appearance`, con estilos propios.
- El [ADR 0019](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)
  sacó de `CheckboxChip` un estado del negocio («por vencer»): el sistema ofrece apariencias, la app
  pone el significado.

El responsable decidió el 2026-12-22 una tarjeta genérica y no una `HabitCard`, el nombre (`Card`),
los dos ejes y sus valores, que sea una sola superficie, que `Toast` quede como está y que haya un
espejo en Flutter. Los tokens quedan para la exploración de Figma (ver «No decidido»).

## Decisión

1. La tarjeta es un módulo propio de `@ds/react` llamado `Card`, en `packages/react/src/card/`. Es
   genérica: no conoce hábitos, pisos ni días. Lo que va dentro lo compone el consumidor.
2. `Card` no compone ningún componente de Base UI y no tiene comportamiento: no es interactiva, no
   recibe foco y no tiene estados de hover, presionado ni deshabilitado. Lo interactivo es el
   contenido. No se añade ninguna dependencia en tiempo de ejecución. Usar una utilidad de Base UI
   que no es un componente, como `useRender` (regla 14), no contradice esta regla.
3. `Card` es una sola superficie, sin partes: no hay `Card.Header`, `Card.Body` ni `Card.Footer`.
   Dibuja el fondo, el borde o la sombra, el radio y el padding.
4. `Card` tiene dos props propias, expresadas como atributos `data-ds-*` según el
   [ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md):
   - `variant`: `'outlined' | 'elevated'`. `outlined` se separa del fondo con un borde; `elevated`,
     con una sombra y sin borde.
   - `tone`: `'neutral' | 'success'`. Cambia solo el color del borde.
5. `tone` es una apariencia, no un significado. `success` no anuncia nada a las tecnologías de
   asistencia, y el componente no añade texto ni icono: el consumidor comunica el estado con su
   contenido (WCAG 1.4.1).
6. `danger` y `warning` no son valores de `tone` hasta que una pantalla los pida. Añadirlos es un
   valor nuevo de una prop existente (caso B de `ds-change`) y necesita la aprobación del
   responsable.
7. `Toast.Root` `appearance="card"` no cambia y no compone `Card`. Son dos cosas distintas que
   comparten una palabra; unificarlas es otro registro.
8. Ningún token se crea para este componente dentro de su PR. Los tokens salen de la exploración
   `Card / exploración` en Figma, construida solo con variables existentes; un valor que falte se
   propone en un PR de tokens aparte, con aprobación del responsable
   ([ADR 0007](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md),
   [ADR 0008](./0008-two-token-tiers-semantic-colour-references-primitives.md)).
9. `Card` tiene un widget espejo en `ds_ui`, `DsCard`, en `packages/ui_dart/lib/src/card/`, según
   el [ADR 0015](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md):
   los mismos ejes y valores, con estilos de `ds_tokens`.
10. Los tokens de cada eje son los de la tabla de la exploración de Figma, aprobada por el
    responsable el 2026-12-22. Son todos existentes, así que no hace falta un PR de tokens previo
    (regla 8). Las diferencias con la captura se aceptan como están: el fondo es blanco y no crema,
    y el borde neutro es más claro.
11. El borde de `tone="success"` usa `color.success.default`, un rol de relleno, y no
    `color.success.border`, que es mucho más claro que la captura. Lo decidió el responsable el
    2026-12-22, frente a crear un token `success.border-strong`.
12. Con `variant="elevated"`, `tone` se ignora: no da error ni cambia nada, porque no hay borde que
    colorear. La documentación de la prop lo dice.
13. Los valores por defecto son `variant="outlined"` y `tone="neutral"`. Los dos atributos
    `data-ds-*` están siempre presentes, también con los valores por defecto, como en `Button`
    ([ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)).
14. `Card` renderiza un `<div>` por defecto y acepta `render`, como el resto de la biblioteca, para
    que el consumidor elija la semántica (por ejemplo `render={<article />}` en una lista de
    tarjetas). Se implementa con `useRender`, la utilidad de Base UI que la biblioteca ya reexporta
    en `packages/react/src/use-render/`.

**No decidido** (preguntas abiertas, para el responsable):

- Modo oscuro: la captura no lo muestra.

## Contrato

| Aspecto                          | Dónde                                                                                  |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| La evidencia                     | [`docs/research/0004-generic-card.md`](../research/0004-generic-card.md)               |
| La propuesta visual y de tokens  | Figma, página `↳ Card`, sección `Card / exploración`                                   |
| El módulo, su stylesheet y tests | `packages/react/src/card/`, cuando exista                                              |
| El widget Flutter (regla 9)      | `packages/ui_dart/lib/src/card/`, cuando exista                                        |
| La superficie de props (regla 4) | El `<Name>.props.json` generado del módulo, `pnpm prop-catalogue:check`, cuando exista |
| Las props propias listadas       | [`packages/react/README.md`](../../packages/react/README.md) → «Props of our own»      |

## Consecuencias

**Positivas**

- Una sola `Card` cubre las tres tarjetas de la pantalla (filas 1, 11 y 19 del informe) y cualquier
  pantalla futura que necesite una superficie, sin conocer el dominio.
- Sin partes ni comportamiento, la API son dos props: poco que tipar, documentar y mantener.
- `Toast` no cambia; nada de lo que ya funciona se toca.

**Negativas / compromisos**

- **Coste:** es el primer módulo sin un componente de Base UI debajo. No hay upstream que aporte
  accesibilidad: el componente y sus tests son enteramente nuestros; de Base UI solo llega
  `useRender`, y un cambio en su API rompe `render` (regla 14).
- **Coste:** la app tiene que armar la tarjeta de hábito sobre `Card`, y depende de piezas que aún
  no existen en el sistema (badge, casilla grande, enlace; filas 12, 14 y 18 del informe). Hasta
  entonces, la composición mezcla piezas del sistema con piezas propias de la app.
- **Lo que cierra:** espaciados consistentes entre secciones de una tarjeta. Sin partes, cada
  consumidor elige el espacio entre encabezado y cuerpo, y dos tarjetas pueden divergir.
- **Lo que cierra:** una `HabitCard` en el sistema. Si la app la quiere reutilizable, vive en la app.
- **Fallo silencioso:** la palabra «card» nombra dos cosas (`Card` y `Toast` `appearance="card"`)
  con estilos distintos. Nada avisa cuando una cambie de radio o padding y la otra no.
- **Fallo silencioso:** el borde de `tone="success"` sigue a `color.success.default` (regla 11). Si
  alguien cambia ese relleno para botones o casillas, el borde de la `Card` cambia con él y nada
  avisa.
- **Fallo silencioso:** `variant="elevated" tone="success"` se acepta y no se ve (regla 12). Quien lo
  escriba esperando un borde verde no recibe ningún error.
- **Fallo silencioso:** un consumidor puede usar `tone="success"` como única señal de «completado».
  Pasa todos los checks del repositorio y falla WCAG 1.4.1 para quien no distingue el verde.

## Alternativas consideradas

**Una `HabitCard` en el sistema**, con la casilla, el badge, el progreso y el enlace adentro. Más
rápida para esta app. El responsable la descartó el 2026-12-22: mete el dominio de la app en una
biblioteca que debe ser agnóstica, y depende de tres componentes que todavía no existen.

**Un solo eje con un valor por tarjeta** (`habit-done`, `habit-pending`, `title`). No se eligió: son
nombres del dominio, y mezclan dos variaciones independientes (borde o sombra, y color del borde).

**`Card` con partes** (`Card.Header`, `Card.Body`, `Card.Footer`). Daría espaciados consistentes. El
responsable lo descartó el 2026-12-22: las tarjetas de la pantalla no tienen todavía un encabezado y
un pie claros, y una parte de más cuesta quitarla después.

**Componer `Toast` sobre `Card`, o renombrar `appearance="card"`.** Eliminaría la ambigüedad del
nombre. El responsable decidió el 2026-12-22 dejar `Toast` como está: no se toca lo que funciona
dentro de este trabajo.
