# ADR 0020 — `Card` es una superficie genérica propia, con los ejes `variant` y `tone` y las partes `Header`, `Title`, `Description` y `Footer`, sin Base UI debajo; no una `HabitCard`

- **Status:** Draft
- **Fecha:** 2026-12-22 (revisado el 2026-12-23: partes de composición)
- **Responsables:** Manuel Aguilar
- **Etiquetas:** componentes
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0011 — `Button` recibe sus primeras props propias, `variant` y `size`, y las expresa como atributos `data-<dataPrefix>-*`](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md), [ADR 0015 — Los widgets Flutter viven en este repositorio](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0019 — La casilla dentro de un pill es un módulo propio](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md), [ADR 0022 — `Badge` es un módulo propio no interactivo](./0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md), [ADR 0023 — El asa del cajón inferior es una parte propia y decorativa, `Drawer.Grabber`](./0023-the-drawer-grabber-is-a-decorative-part-of-our-own-for-the-bottom-side.md), [ADR 0024 — El encabezado del `Drawer` es una parte propia, `Drawer.Header`](./0024-the-drawer-header-is-a-part-of-our-own-with-a-trailing-slot.md)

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

**Revisión del 2026-12-23.** La primera versión decidió una sola superficie sin partes. Lo que la
reabre:

- La app armó su tarjeta de hábito como componente propio en Figma, `Tarjeta de hábito` (página
  `App · Ciudad de hábitos`, nodo `138:3452`), sobre una instancia de `Card` como fondo. Para
  hacerlo tuvo que fijar a mano los espacios entre bloques, que es el compromiso «Lo que cierra:
  espaciados consistentes» de la primera versión.
- El diseño de referencia de esa tarjeta, `Card exploracion (Version final)` (nodo `143:603`), se
  ordena en tres bloques: una fila de encabezado (casilla, título y descripción apilados, badge al
  final), un bloque intermedio (barra de progreso y texto del día) y un pie con un botón alineado al
  final. Medido en Figma: padding 12, espacio entre bloques 8, entre la casilla y los textos 16; el
  master de `Card` en código usa padding `spacing.16`.
- El responsable pidió que el master de `Card` en Figma tenga booleanos para título, descripción,
  badge, barra de progreso y botón. Una `Card` sin partes no tiene dónde atar esos booleanos sin
  convertirse en la `HabitCard` que esta decisión descarta.
- `Badge` ya existe en el sistema
  ([ADR 0022](./0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md)),
  así que el badge de la tarjeta puede ser contenido del sistema y no una prop de `Card`.

El 2026-12-23 el responsable eligió partes genéricas de composición frente a props de contenido
(`title`, `badge`, `progress`, …).

## Decisión

1. La tarjeta es un módulo propio de `@ds/react` llamado `Card`, en `packages/react/src/card/`. Es
   genérica: no conoce hábitos, pisos ni días. Lo que va dentro lo compone el consumidor.
2. `Card` no compone ningún componente de Base UI y no tiene comportamiento: no es interactiva, no
   recibe foco y no tiene estados de hover, presionado ni deshabilitado. Lo interactivo es el
   contenido. No se añade ninguna dependencia en tiempo de ejecución. Usar una utilidad de Base UI
   que no es un componente, como `useRender` (regla 14), no contradice esta regla.
3. `Card` es la superficie: dibuja el fondo, el borde o la sombra, el radio y el padding, y apila
   a sus hijos en vertical con un espacio fijo entre ellos. Sigue siendo el componente raíz: se
   escribe `<Card>`, no `<Card.Root>`, y una `Card` sin partes se comporta como antes, salvo el
   padding (regla 19). Las partes están en las reglas 15 a 20.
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
15. `Card` ofrece cuatro partes de composición, todas opcionales y sin props propias:
    - `Card.Header`: una fila. Coloca `Card.Title` y `Card.Description` apilados y acepta otro
      contenido antes de ellos (por ejemplo una casilla) y después (por ejemplo un `Badge`).
    - `Card.Title`: el texto principal de la tarjeta.
    - `Card.Description`: el texto secundario, debajo del título.
    - `Card.Footer`: una fila al final de la tarjeta, con su contenido alineado al final.

    Cada parte renderiza un `<div>` por defecto y acepta `render`, como `Card` (regla 14). También
    `Card.Title`: el nivel de encabezado depende de la página donde vive la tarjeta, que `Card` no
    conoce, así que la parte no elige uno. Quien quiera que el título sea un encabezado lo pide con
    `render` (por ejemplo `render={<h3 />}`). Lo decidió el responsable el 2026-12-23, frente a un
    `<h3>` por defecto.

16. No hay `Card.Body`. Lo que va entre el encabezado y el pie son hijos directos de `Card`.
17. Las partes no conocen su contenido: `Card` no tiene props de título, badge, progreso ni acción.
    El badge, la barra de progreso y el botón son componentes del sistema (`Badge`, `Progress`,
    `Button`) que el consumidor pone dentro de las partes. Una tarjeta de dominio, como la de
    hábito, sigue siendo un componente de la app que compone `Card`.
18. `DsCard` ofrece las mismas partes (regla 9) como parámetros con nombre, todos opcionales:
    `leading`, `title`, `description` y `trailing` forman el encabezado; `child`, el contenido; y
    `footer`, el pie. El widget arma el layout y los espacios. Sigue la convención de `ds_ui`
    (`DsDrawer` recibe `title`, `description` y `child`), no widgets hijos como `DsCardHeader`.
    Lo decidió el responsable el 2026-12-23. En Figma, el master de `Card` tiene un booleano por
    parte y por cada hueco del encabezado (antes y después de los textos), y se actualiza solo
    después del merge del código.
19. Los espacios son los de la referencia (nodo `143:603`), aprobados por el responsable el
    2026-12-23, todos con tokens existentes:
    - el padding de `Card` es `spacing.12`. Reemplaza al `spacing.16` de la tabla de la regla 10 y
      cambia todas las tarjetas, también las que no usan partes;
    - el espacio entre los hijos de `Card` (encabezado, contenido y pie) es `spacing.8`;
    - el espacio entre los elementos de `Card.Header` (lo de antes, los textos y lo de después) es
      `spacing.16`.

    Como no hay tokens nuevos, no hace falta un PR de tokens previo (regla 8).

20. Las partes imponen su tipografía, con los roles del
    [ADR 0021](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md):
    `Card.Title` usa `typography.title.sm` con `color.text.default`, y `Card.Description` usa
    `typography.body.md` con `color.text.muted`, como en la referencia (nodo `143:603`). Es el mismo
    criterio que `Drawer`, que impone el estilo de su título y su descripción; en Flutter, `DsCard`
    lo aplica con `DsTextStyleScope`, como `DsDrawer`. Un consumidor que quiera otro tamaño lo
    sobrescribe con `className`. Lo decidió el responsable el 2026-12-23.

**No decidido** (preguntas abiertas, para el responsable):

- Modo oscuro: la captura no lo muestra.

## Contrato

| Aspecto                          | Dónde                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------- |
| La evidencia                     | [`docs/research/0004-generic-card.md`](../research/0004-generic-card.md)          |
| La propuesta visual y de tokens  | Figma, página `↳ Card`, sección `Card / exploración`                              |
| La referencia de las partes      | Figma, página `App · Ciudad de hábitos`, `Card exploracion (Version final)`       |
| El módulo, su stylesheet y tests | `packages/react/src/card/`                                                        |
| El widget Flutter (regla 9)      | `packages/ui_dart/lib/src/card/`                                                  |
| La superficie de props (regla 4) | El `<Name>.props.json` generado del módulo, `pnpm prop-catalogue:check`           |
| Las props propias listadas       | [`packages/react/README.md`](../../packages/react/README.md) → «Props of our own» |

## Consecuencias

**Positivas**

- Una sola `Card` cubre las tres tarjetas de la pantalla (filas 1, 11 y 19 del informe) y cualquier
  pantalla futura que necesite una superficie, sin conocer el dominio.
- Las partes fijan los espacios entre encabezado, contenido y pie: dos tarjetas armadas con las
  mismas partes se ven igual sin que cada consumidor elija valores.
- El master de Figma puede ofrecer booleanos por parte sin conocer el dominio, y el diseñador
  apaga el título o el pie igual que el desarrollador omite `Card.Title` o `Card.Footer`.
- Las partes son opcionales y `<Card>` sigue siendo la raíz: el uso actual no se rompe.
- `Toast` no cambia; nada de lo que ya funciona se toca.

**Negativas / compromisos**

- **Coste:** es el primer módulo sin un componente de Base UI debajo. No hay upstream que aporte
  accesibilidad: el componente y sus tests son enteramente nuestros; de Base UI solo llega
  `useRender`, y un cambio en su API rompe `render` (regla 14).
- **Coste:** la app tiene que armar la tarjeta de hábito sobre `Card` y sus partes; su componente
  de Figma `Tarjeta de hábito` se rehace sobre el master nuevo después del merge.
- **Coste:** cuatro partes más para tipar, probar, documentar en Storybook y replicar en `DsCard`,
  en dos lenguajes. Una parte de más cuesta quitarla después: es API pública.
- **Lo que cierra:** layouts de encabezado distintos de «textos apilados con contenido antes y
  después». Una tarjeta con el título debajo de una imagen, por ejemplo, no usa `Card.Header`.
- **Lo que cierra:** una `HabitCard` en el sistema. Si la app la quiere reutilizable, vive en la app.
- **Fallo silencioso:** `Card.Title` o `Card.Description` fuera de `Card.Header` se renderizan sin
  error, pero sin el apilado ni los espacios del encabezado. Nada avisa.
- **Fallo silencioso:** `Card.Title` es un `<div>` por defecto. Si el consumidor no pide un
  encabezado con `render`, la tarjeta no aparece en la navegación por encabezados de un lector de
  pantalla. Pasa todos los checks del repositorio.
- **Coste:** React y Flutter exponen las partes de forma distinta (componentes que compone el
  consumidor frente a parámetros de `DsCard`, regla 18). Quien conozca una API no puede copiar la
  otra, y una parte nueva se añade en dos formas.
- **Fallo silencioso:** `Card.Title` sigue a `typography.title.sm` (regla 20). Si alguien cambia ese
  rol para otra pantalla, el título de todas las tarjetas cambia con él y nada avisa.
- **Fallo silencioso:** `Card.Footer` alinea al final. Un consumidor que necesite otro orden lo
  sobrescribe con `className`, y esa tarjeta deja de coincidir con el master de Figma.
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

**`Card` sin partes** (la primera versión de este registro, 2026-12-22). Una sola superficie y dos
props. Se dejó el 2026-12-23: la tarjeta de hábito ya tiene un encabezado y un pie claros (nodo
`143:603`), cada consumidor fijaba los espacios a mano y el master de Figma no tenía dónde atar los
booleanos que pidió el responsable.

**Props de contenido** (`<Card title description badge progress action>`). Menos código hoy. El
responsable la descartó el 2026-12-23: `badge` y `progress` son del dominio de hábitos, y cada
pantalla nueva pediría otra prop hasta llegar a la `HabitCard`.

**`Card.Body` como parte.** Simétrica con `Header` y `Footer`. No se eligió: no aporta estilo propio
que los hijos directos de `Card` no tengan ya (regla 16), y una parte de más cuesta quitarla.

**`Card.Root` en vez de `<Card>` como raíz**, como las partes de Base UI. Más coherente con
`Toast.Root` y el resto. No se eligió: rompe todo uso actual de `<Card>` para un beneficio de
nombre.

**Componer `Toast` sobre `Card`, o renombrar `appearance="card"`.** Eliminaría la ambigüedad del
nombre. El responsable decidió el 2026-12-22 dejar `Toast` como está: no se toca lo que funciona
dentro de este trabajo.
