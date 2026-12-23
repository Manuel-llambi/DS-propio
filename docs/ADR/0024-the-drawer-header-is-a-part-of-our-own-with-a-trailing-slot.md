# ADR 0024 — El encabezado del `Drawer` es una parte propia, `Drawer.Header`: el título y la descripción apilados y un hueco libre a su derecha

- **Status:** Draft
- **Fecha:** 2026-12-23
- **Responsables:** Manuel Aguilar
- **Etiquetas:** componentes
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0015 — Los widgets de Flutter viven en este repositorio](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0020 — `Card` es una superficie genérica propia, con las partes `Header`, `Title`, `Description` y `Footer`](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md), [ADR 0021 — Los roles tipográficos son tokens compuestos](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md), [ADR 0023 — El asa del cajón inferior es una parte propia y decorativa, `Drawer.Grabber`](./0023-the-drawer-grabber-is-a-decorative-part-of-our-own-for-the-bottom-side.md)

## Contexto

El 2026-12-23 el responsable pidió un lugar a la derecha del título del cajón «Ver mis edificios»
para poner «1 edificio» en la misma fila. La evidencia está en el informe
[0007 — Drawer: el asa y el encabezado](../research/0007-drawer-grabber-and-header.md). Lo que
obliga a decidir:

- Base UI 1.9.0 no tiene encabezado en `Drawer`; el comentario del CSS lo dice («The header … not
  Base UI parts»). `Drawer.Title` y `Drawer.Description` sí son partes de Base UI, con estilo nuestro.
- La story arma la fila a mano dos veces: en `Right`, el título y la descripción a la izquierda y un
  `Drawer.Close` a la derecha (`display: flex`, `space-between`); en `Bottom`, solo los textos. Entre
  título y descripción usa `spacing.4`. Nada de eso está en el CSS del módulo.
- `DsDrawer` no tiene fila de encabezado («the widget invents none»): el título y la descripción
  son hijos sueltos de la columna del popup, separados por `spacing.16` abajo y `spacing.24` a la
  derecha. React y Flutter ya no coinciden en esa separación.
- `Card.Header` ([ADR 0020](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md),
  reglas 15, 18 y 19) resolvió el mismo layout: textos apilados que ocupan el ancho que queda, lo de
  después al final, `align-items: center` y `spacing.16` entre columnas. `DsCard` lo expone con un
  parámetro `trailing`.
- La app pide el cajón plegado con «grab handle, título y conteo ("1 edificio")». En la captura el
  conteo es texto más chico y más claro que el título; no se midió.

La tensión: el mismo layout ya existe en `Card`, y copiarlo en `Drawer` crea dos encabezados que
pueden separarse; compartirlo ataría dos módulos que hoy no se conocen.

## Decisión

1. El encabezado es una parte propia del módulo `Drawer` en `@ds/react`, llamada `Drawer.Header`. Es
   opcional y no tiene props propias. Renderiza un `<div>` y acepta `className` y `render`, como las
   partes de `Card` ([ADR 0020](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md),
   regla 15).
2. `Drawer.Header` es una fila. Coloca `Drawer.Title` encima de `Drawer.Description` en una columna
   que ocupa el ancho que queda, y todo lo que va **después** de esos textos en un hueco a la derecha,
   alineado al final.
3. El hueco de la derecha es libre: son hijos del encabezado, no una prop ni una parte con nombre.
   Puede ser texto («1 edificio»), un `Badge`, un `Drawer.Close` o lo que la pantalla necesite. El
   encabezado no le da tipografía ni color: el consumidor los pone con los roles del
   [ADR 0021](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)
   (decidido 2026-12-23).
4. El encabezado no tiene hueco antes del título. Ninguna pantalla lo pide; añadirlo es otro cambio,
   con aprobación del responsable.
5. Sin nada a la derecha, la columna de textos ocupa todo el ancho y el encabezado se ve como los
   textos solos.
6. Lo de la derecha se centra en vertical respecto de la columna de textos (decidido 2026-12-23), y la separación entre la
   columna y el hueco es `spacing.16`, como en `Card.Header`. Dentro de la columna, `Drawer.Title` y
   `Drawer.Description` se separan con `spacing.4`, como en la story de React, en los dos lados y en
   las dos plataformas: `DsDrawer` deja de separarlos con el hueco de la columna del popup (decidido
   2026-12-23). Son tokens existentes.
7. El hueco de la derecha no forma parte del nombre accesible del cajón. El popup sigue nombrado por
   `Drawer.Title`; «1 edificio» se lee como contenido.
8. `Drawer.Header` va dentro de `Drawer.Popup`, en el lado inferior y en el derecho. En el inferior,
   después de `Drawer.Grabber` si lo hay
   ([ADR 0023](./0023-the-drawer-grabber-is-a-decorative-part-of-our-own-for-the-bottom-side.md)).
9. `Drawer.Header` no comparte código con `Card.Header`. Son dos partes con el mismo criterio de
   layout; si uno cambia, el otro se revisa en el mismo PR.
10. En Flutter, `DsDrawer` recibe un parámetro `trailing` (`Widget?`), el equivalente de lo que va
    después de los textos en `Drawer.Header`, con el nombre que ya usa `DsCard`. Cuando hay `title` o
    `description`, el widget los agrupa en una fila de encabezado con `trailing` a la derecha. No le
    aplica estilo de texto a `trailing`. Sin `title` ni `description`, `trailing` se ignora, como en
    `DsCard`.
11. Ningún token se crea para el encabezado.
12. El encabezado no tiene comportamiento: no es un botón, no tiene estado desplegado ni plegado y no
    responde a un toque. Si una pantalla despliega el cajón tocando el título (la app lo pide), ese
    toque y su accesibilidad son de la app, por ejemplo cambiando entre `snapPoints` de
    `Drawer.Root`. Llevarlo al sistema es otra decisión, cuando más de una pantalla lo pida (decidido
    2026-12-23).

## Contrato

| Aspecto                      | Dónde                                                                                                                                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La evidencia                 | [`docs/research/0007-drawer-grabber-and-header.md`](../research/0007-drawer-grabber-and-header.md)                                                                                                               |
| La parte (reglas 1 a 4)      | [`packages/react/src/drawer/Drawer.parts.ts`](../../packages/react/src/drawer/Drawer.parts.ts) → `Header`                                                                                                        |
| Sus tests                    | [`packages/react/src/drawer/Drawer.test.tsx`](../../packages/react/src/drawer/Drawer.test.tsx)                                                                                                                   |
| El layout (reglas 2, 5 y 6)  | [`packages/react/src/drawer/Drawer.module.css`](../../packages/react/src/drawer/Drawer.module.css) → `.header`                                                                                                   |
| Sus celdas                   | [`Drawer.style.json`](../../packages/react/src/drawer/Drawer.style.json), generado; `pnpm style-contract:check`                                                                                                  |
| La parte en el catálogo      | [`Drawer.props.json`](../../packages/react/src/drawer/Drawer.props.json), generado; `pnpm prop-catalogue:check`                                                                                                  |
| Las stories                  | [`Drawer.stories.tsx`](../../packages/react/src/drawer/Drawer.stories.tsx) → `Right`, `Bottom`, `BottomWithTrailing`                                                                                             |
| El widget Flutter (regla 10) | [`ds_drawer.dart`](../../packages/ui_dart/lib/src/drawer/ds_drawer.dart) (`trailing`), [`ds_drawer.contract.json`](../../packages/ui_dart/lib/src/drawer/ds_drawer.contract.json); `pnpm dart-style-tests:check` |
| Sus tests en Flutter         | [`packages/ui_dart/test/drawer/`](../../packages/ui_dart/test/drawer/)                                                                                                                                           |
| La descripción del widget    | [`packages/ui_dart/README.md`](../../packages/ui_dart/README.md) → `DsDrawer`                                                                                                                                    |
| El caso de uso en Widgetbook | [`apps/widgetbook/lib/drawer/drawer_use_cases.dart`](../../apps/widgetbook/lib/drawer/drawer_use_cases.dart)                                                                                                     |
| El precedente que sigue      | [`packages/react/src/card/`](../../packages/react/src/card/) (`Card.Header`)                                                                                                                                     |

Nada comprueba la regla 9.

## Consecuencias

**Positivas**

- «Ver mis edificios» con «1 edificio» a la derecha, y el título con un botón de cerrar del cajón
  lateral, salen de la misma parte, sin filas armadas a mano.
- El layout coincide con `Card.Header`: quien conoce uno conoce el otro, y `trailing` se llama igual
  en `DsCard` y en `DsDrawer`.
- La parte es opcional: los cajones que no la usan no cambian en React.
- Agrupar título y descripción obliga a decidir la separación entre ellos, que hoy difiere entre
  plataformas sin que nadie lo haya elegido.

**Negativas / compromisos**

- **Coste:** otra parte propia dentro de un módulo de Base UI, con tipos, story, celdas, tests y su
  espejo en Flutter. Es API pública.
- **Coste:** en Flutter cambia el layout de todo `DsDrawer` con título: el título y la descripción
  pasan de ser hijos sueltos de la columna a una fila de encabezado. El formulario de la app, ya
  conectado, se ve distinto en cuanto se fije la separación entre ellos.
- **Coste:** React y Flutter la exponen distinto (una parte que se compone frente a un parámetro).
- **Lo que cierra:** encabezados con otro orden (algo antes del título, o el título debajo de otra
  cosa). Esos no usan `Drawer.Header`.
- **Fallo silencioso:** `Drawer.Header` y `Card.Header` copian el mismo criterio sin compartir
  código. Si uno cambia su separación o su alineación y el otro no, nada avisa (regla 9).
- **Fallo silencioso:** lo de la derecha no tiene estilo propio (regla 3). Si el consumidor pone
  texto sin un rol tipográfico, hereda el del popup y no coincide con el diseño; pasa todos los
  checks.
- **Fallo silencioso:** algo puesto **antes** de `Drawer.Title` dentro del encabezado no tiene lugar
  en el layout (regla 4) y se dibuja donde caiga. Nada avisa.
- **Fallo silencioso:** `trailing` sin `title` ni `description` se ignora en `DsDrawer` (regla 10).
  Quien lo escriba esperando verlo no recibe ningún error.
- **Fallo silencioso:** el conteo de la derecha no está en el nombre accesible (regla 7). Si la
  pantalla depende de él para entenderse al abrir el cajón, un lector de pantalla no lo anuncia con el
  título.

## Alternativas consideradas

**Una prop `trailing` en `Drawer.Title`** o en `Drawer.Popup`. Menos partes. No se eligió: son partes
de Base UI con su API intacta
([ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)), y `Drawer.Title` es el
`<h2>` que nombra el popup; meter el conteo adentro lo haría parte del nombre accesible.

**Una parte con nombre para el hueco** (`Drawer.HeaderTrailing`). Haría explícito qué va a la
derecha y permitiría darle estilo. No se eligió: `Card.Header` resuelve lo mismo por posición y sin
parte, y dos criterios distintos para el mismo layout confunden más que una parte de menos.

**Reutilizar `Card.Header` dentro del cajón.** Un solo layout. No se eligió: `Card.Header` coloca
`Card.Title` y `Card.Description`, no los de `Drawer`, que son partes de Base UI y nombran el popup.
Hacerlo genérico ataría dos módulos que hoy no se conocen.

**Dejar la fila en la app**, como en la story. No se eligió: el responsable la pidió en el sistema, y
la story ya la arma a mano dos veces con valores que no están en el CSS.
