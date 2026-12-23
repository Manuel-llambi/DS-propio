# ADR 0023 — El asa del cajón inferior es una parte propia y decorativa, `Drawer.Grabber`, que el consumidor coloca; no se llama `Handle` y no tiene gesto propio

- **Status:** Draft
- **Fecha:** 2026-12-23
- **Responsables:** Manuel Aguilar
- **Etiquetas:** componentes, a11y
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md), [ADR 0015 — Los widgets de Flutter viven en este repositorio](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0020 — `Card` es una superficie genérica propia](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md), [ADR 0024 — El encabezado del `Drawer` es una parte propia, `Drawer.Header`, con un hueco a la derecha del título](./0024-the-drawer-header-is-a-part-of-our-own-with-a-trailing-slot.md)

## Contexto

El 2026-12-23 el responsable pidió un asa (la barra pequeña arriba del cajón inferior) para el
cajón «Ver mis edificios» y para la ventana inferior del formulario de hábito de la app, que la tiene
pendiente. La evidencia está en el informe
[0007 — Drawer: el asa y el encabezado](../research/0007-drawer-grabber-and-header.md). Lo que
obliga a decidir:

- Base UI 1.9.0 no tiene un asa visual. `Drawer.Handle`, que `@ds/react` ya reexporta, es otra cosa:
  el controlador imperativo que asocia disparadores separados con un `Drawer.Root`. El nombre está
  ocupado.
- El CSS del módulo ya reserva el lugar: en el popup inferior el primer hijo queda centrado y el resto
  se estira, y el comentario dice que el asa «no es una parte de Base UI».
- La única definición del asa es la story `Bottom`: 40 × 4 en números literales, `radius.full` y
  `color.border.strong`, con `aria-hidden`. `size.40` y `size.4` existen, así que no hace falta un
  token nuevo. El README de `ds_ui` dice lo contrario («no token names it»), y por eso `DsDrawer`
  no la dibuja.
- Base UI arrastra el popup entero (`useSwipeDismiss` sobre el popup). Con ratón, un arrastre que
  empieza dentro de `Drawer.Content` se ignora; uno que empieza en un hijo del popup fuera de
  `Drawer.Content` sí arrastra.
- La app ya conectó `DsDrawer` en el formulario sin asa, y lo anotó como pendiente del sistema.

La tensión: el [ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md) mantiene
la API de Base UI y deja fuera lo que Base UI no tiene salvo que se decida. Una parte propia dentro
de un módulo de Base UI es justamente esa decisión. Y la forma de exponerla (parte que se coloca o
algo que el popup dibuja solo) tiene que coincidir lo más posible entre React y Flutter.

## Decisión

1. El asa es una parte propia del módulo `Drawer` en `@ds/react`, llamada `Drawer.Grabber`. No se
   llama `Handle`: ese nombre es el de Base UI y sigue reexportado sin cambios.
2. `Drawer.Grabber` es una parte que el consumidor coloca, no algo que el popup dibuja solo. Se pone
   como **primer hijo de `Drawer.Popup`**, fuera de `Drawer.Content`. `Drawer.Popup` no cambia: sigue
   siendo la parte de Base UI con nuestra clase.
3. Es decorativa: renderiza un `<div>` con `aria-hidden`, sin rol, sin foco y sin manejadores de
   eventos. No es un botón ni un área de arrastre propia: el gesto es el de Base UI sobre el popup
   entero. Acepta `className` y `render`, como el resto de partes, y no tiene props propias.
4. Solo se dibuja en el lado inferior (`data-swipe-direction='down'`). En el lado derecho no recibe
   estilos y no ocupa lugar; no es un error ponerla, pero no se ve.
5. Sus valores son tokens existentes: ancho `size.40`, alto `size.4`, radio `radius.full` y fondo
   `color.border.strong`. No se crea ningún token
   ([ADR 0007](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md),
   [ADR 0008](./0008-two-token-tiers-semantic-colour-references-primitives.md)).
6. Su espacio es el del popup: el padding superior (`spacing.12`) por encima y el `gap` del popup
   (`spacing.16`) por debajo. La parte no añade márgenes.
7. Sus estilos se escriben en `Drawer.module.css` y salen como celdas de una parte `grabber` en el
   contrato generado `Drawer.style.json`
   ([ADR 0014](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)).
8. En Flutter, `DsDrawer` recibe un parámetro `showGrabber` (`bool`, `false` por defecto), el
   equivalente de colocar la parte. Con `side: bottom` dibuja el asa centrada como primer elemento de
   la columna, excluida de la semántica (`ExcludeSemantics`), con los mismos tokens; con
   `side: right` se ignora. Sus celdas del contrato pasan a `implemented` en
   `ds_drawer.contract.json` y tienen tests generados
   ([ADR 0015](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md),
   reglas 4 y 6).
9. Tocar el asa no abre ni pliega el cajón. Si una pantalla quiere desplegar con un toque (la app lo
   pide sobre el título), ese toque es de la app
   ([ADR 0024](./0024-the-drawer-header-is-a-part-of-our-own-with-a-trailing-slot.md), regla 12).

**Contraste (decidido 2026-12-23).** El asa se queda en `border.strong`, aunque en claro no llega a
3:1. Medido sobre `packages/tokens/build/tokens.css`: `border.strong` (`neutral.500`, `#b5aa9c`) da
2,17:1 sobre `surface.overlay` en claro (`neutral.50`, `#fff8ee`) y 6,62:1 en oscuro
(`neutral.1000`, `#2b2520`). Es decorativa, así que WCAG 1.4.11 no la obliga, y el gesto de arrastrar
existe aunque no se vea. `border.strong` es el borde más fuerte del sistema; subirlo exigiría tomar
prestado un color de texto o crear un token para un adorno.

## Contrato

| Aspecto                      | Dónde                                                                                                                                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La evidencia                 | [`docs/research/0007-drawer-grabber-and-header.md`](../research/0007-drawer-grabber-and-header.md)                                                                                                                  |
| La parte (reglas 1 a 3)      | [`packages/react/src/drawer/Drawer.parts.ts`](../../packages/react/src/drawer/Drawer.parts.ts) → `Grabber`                                                                                                          |
| Sus tests (regla 3)          | [`packages/react/src/drawer/Drawer.test.tsx`](../../packages/react/src/drawer/Drawer.test.tsx)                                                                                                                      |
| Sus estilos (reglas 4 a 6)   | [`packages/react/src/drawer/Drawer.module.css`](../../packages/react/src/drawer/Drawer.module.css) → `.grabber`                                                                                                     |
| Sus celdas (regla 7)         | [`Drawer.style.json`](../../packages/react/src/drawer/Drawer.style.json), generado; `pnpm style-contract:check`                                                                                                     |
| La parte en el catálogo      | [`Drawer.props.json`](../../packages/react/src/drawer/Drawer.props.json), generado; `pnpm prop-catalogue:check`                                                                                                     |
| La story                     | [`Drawer.stories.tsx`](../../packages/react/src/drawer/Drawer.stories.tsx) → `Bottom`, `BottomWithTrailing`                                                                                                         |
| El widget Flutter (regla 8)  | [`ds_drawer.dart`](../../packages/ui_dart/lib/src/drawer/ds_drawer.dart) (`showGrabber`), [`ds_drawer.contract.json`](../../packages/ui_dart/lib/src/drawer/ds_drawer.contract.json); `pnpm dart-style-tests:check` |
| Sus tests en Flutter         | [`packages/ui_dart/test/drawer/`](../../packages/ui_dart/test/drawer/)                                                                                                                                              |
| La descripción del widget    | [`packages/ui_dart/README.md`](../../packages/ui_dart/README.md) → `DsDrawer`                                                                                                                                       |
| El caso de uso en Widgetbook | [`apps/widgetbook/lib/drawer/drawer_use_cases.dart`](../../apps/widgetbook/lib/drawer/drawer_use_cases.dart)                                                                                                        |

Nada comprueba que `Drawer.Grabber` sea el primer hijo del popup ni que esté fuera de
`Drawer.Content`. La celda del asa depende del lado del popup (`withinState`); el generador de tests
de Dart la conduce como un estado del widget.

## Consecuencias

**Positivas**

- El cajón de «Ver mis edificios» y el formulario de la app usan la misma asa, con tokens, en lugar de
  un 40 × 4 a mano o de ninguna.
- No hace falta ningún token nuevo ni un PR de tokens previo.
- El CSS del popup inferior ya centra el primer hijo: la parte entra sin cambiar el layout existente.
- Como parte que se coloca, React no cambia nada para quien no la usa: un cajón sin asa sigue igual.
- El asa sale del README de `ds_ui` como «un hueco» y pasa a ser una celda con test.

**Negativas / compromisos**

- **Coste:** una parte propia más dentro de un módulo de Base UI, con tipos, story, celdas, tests y su
  espejo en Flutter. Es API pública: quitarla después rompe a quien la use.
- **Coste:** React y Flutter la exponen distinto (una parte que se coloca frente a un `bool`), como
  pasa con las partes de `Card` ([ADR 0020](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md),
  regla 18). Quien conozca una API no copia la otra.
- **Lo que cierra:** un asa interactiva (que se enfoca, se pulsa o anuncia algo). Si una pantalla la
  necesita, es otra parte u otro registro, no una prop de esta.
- **Lo que cierra:** el nombre `Handle` para algo visual dentro de `Drawer`, mientras Base UI lo use.
- **Fallo silencioso:** un `Drawer.Grabber` que no es el primer hijo del popup se estira a todo el
  ancho (el CSS solo centra el primero). Se ve como una línea, y nada avisa.
- **Fallo silencioso:** un `Drawer.Grabber` dentro de `Drawer.Content` se dibuja igual, pero con ratón
  no arrastra, porque Base UI ignora el arrastre que empieza ahí. Pasa todos los checks.
- **Fallo silencioso:** en el lado derecho la parte no se ve (regla 4), y `showGrabber` se ignora con
  `side: right` (regla 8). Quien lo escriba esperando un asa no recibe ningún error.
- **Fallo silencioso:** el asa es la única señal visual de que el cajón se arrastra, y es
  `aria-hidden`. Quien usa un lector de pantalla no se entera del gesto; la alternativa (cerrar con un
  `Drawer.Close`, o lo que ofrezca Base UI) depende del consumidor.
- **Fallo silencioso:** el color sigue a `color.border.strong`. Si alguien lo cambia para los bordes,
  el asa cambia con él.
- **Fallo silencioso:** si la app presenta `DsDrawer` con un `showModalBottomSheet` que dibuja su
  propia asa de Material, se ven dos. **Suposición:** Material tiene esa opción (`showDragHandle`);
  no se verificó en este repositorio.

## Alternativas consideradas

**Que el popup la dibuje solo cuando el lado es inferior** (en React con un pseudoelemento `::before`
o un hijo que inserta el popup; en Flutter siempre con `side: bottom`). Un consumidor no puede
olvidarla. No se eligió: cambia `Drawer.Popup`, que hoy es la parte de Base UI con nuestra clase y
nada más ([ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)), y obliga a
una prop para quitarla en las pantallas que no la quieren. Una parte que se coloca sigue el modelo de
composición de Base UI.

**Llamarla `Drawer.Handle` y renombrar la reexportación de Base UI.** Es el nombre que usa la gente
(«grab handle»). No se eligió: cambia un nombre de la API de Base UI que la biblioteca promete no
tocar, y rompe a quien ya use `Drawer.Handle` como controlador.

**`DragHandle`**, el término de Material. No se eligió: con `Handle` en el mismo namespace, los dos
nombres se confunden.

**Dejarla en la app**, como hoy. No se eligió: el responsable la pidió en el sistema, y ya son dos
pantallas que la necesitan.
