# Drawer: el asa del cajón inferior y un encabezado con un hueco a la derecha del título

- **Fecha:** 2026-12-23
- **Fuente:** el módulo `packages/react/src/drawer/` ([`Drawer.parts.ts`](../../packages/react/src/drawer/Drawer.parts.ts),
  [`Drawer.module.css`](../../packages/react/src/drawer/Drawer.module.css),
  [`Drawer.stories.tsx`](../../packages/react/src/drawer/Drawer.stories.tsx),
  [`Drawer.style.json`](../../packages/react/src/drawer/Drawer.style.json)); el widget
  `packages/ui_dart/lib/src/drawer/` (`ds_drawer.dart` y
  [`ds_drawer.contract.json`](../../packages/ui_dart/lib/src/drawer/ds_drawer.contract.json)) y su
  descripción en [`packages/ui_dart/README.md`](../../packages/ui_dart/README.md); los tokens de
  [`size.tokens.json`](../../packages/tokens/tokens/size.tokens.json),
  [`radius.tokens.json`](../../packages/tokens/tokens/radius.tokens.json) y
  [`color-semantic.light.tokens.json`](../../packages/tokens/tokens/color-semantic.light.tokens.json);
  `@base-ui/react@1.9.0` resuelto desde `packages/react`, carpeta
  `node_modules/@base-ui/react/drawer/` (`index.parts.d.ts`, `handle.d.ts`, `DrawerViewport.js`,
  `DrawerRoot.d.ts`); el módulo `packages/react/src/card/` como precedente
  ([ADR 0020](../ADR/0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md)); y,
  fuera de este repositorio, la app consumidora `Ciudad de habitos` (ruta en
  [`consumers.json`](../../.claude/skills/ds-connect-app/consumers.json)): su
  `Ciudad de habitos/context/design-system.md`, líneas 225, 345, 347, 364 y 370, y la captura
  `sources/screenshots/Home - drawer plegado@2x.png`.
- **Método:** lectura directa de los archivos y búsqueda con `rg`; lectura visual de la captura.
  Lo que el responsable pidió en conversación el 2026-12-23 se marca como tal. **No cubierto:** el
  componente `Drawer` de Figma (`7:6170`, según el comentario del CSS) no se abrió, así que el asa y
  el encabezado no se midieron contra variables; los valores de la captura son lecturas a ojo de una
  imagen rasterizada `@2x`. No se ejecutó ningún componente ni se probó el gesto de arrastre en un
  navegador: lo que se dice de Base UI sale de leer su código. No se revisó el modo oscuro.

## Qué hay (medido)

**Lo que pidió el responsable** (2026-12-23, en conversación):

- Un asa («grab handle»): la barra pequeña arriba del cajón inferior. Hace falta también en la
  ventana inferior del formulario de hábito de la app, que tiene el mismo pendiente.
- Un hueco a la derecha del título del cajón «Ver mis edificios» para poner «1 edificio» en la misma
  fila.

**El módulo `Drawer` hoy.**

- `Drawer.parts.ts` da clase a seis partes de Base UI (`Viewport`, `Backdrop`, `Popup`, `Content`,
  `Title`, `Description`) y reexporta las demás sin cambios. Entre ellas, la línea 17:
  `export import Handle = Base.Handle;` y la 18: `createHandle`.
- `Drawer.Handle` de Base UI **no es un asa visual**. `handle.d.ts` lo describe como un objeto
  que «controla un Drawer de forma imperativa y asocia componentes `Drawer.Trigger` separados con un
  `Drawer.Root`»; se crea con `Drawer.createHandle()`. El nombre `Handle` ya está ocupado en el
  namespace `Drawer`.
- Base UI 1.9.0 exporta en `index.parts.d.ts` 17 nombres: `Backdrop`, `Close`, `Content`,
  `Description`, `Indent`, `IndentBackground`, `Popup`, `Portal`, `Provider`, `Root`, `SwipeArea`,
  `Title`, `Trigger`, `Viewport`, `VirtualKeyboardProvider`, `Handle` y `createHandle`. Ninguno es un
  asa visual ni un encabezado.
- El comentario de cabecera de `Drawer.module.css` (línea 10): «The header and the bottom sheet's
  handle are not Base UI parts.»
- El popup del lado inferior (`[data-swipe-direction='down']`, líneas 64 a 75) tiene
  `align-items: center`, `gap: spacing.16`, padding `spacing.12` arriba y `spacing.24` a los lados y
  abajo, y `> :not(:first-child) { align-self: stretch; }`: todo hijo se estira salvo el primero, que
  queda centrado. El comentario de la línea 63 dice «the handle centred above».
- El popup del lado derecho tiene `gap: spacing.24` y padding `spacing.24` (líneas 53 a 61).
- `Drawer.style.json` tiene celdas para `backdrop`, `viewport`, `popup`, `content`, `title` y
  `description`. **No hay celda para el asa ni para un encabezado.**

**La story dibuja las dos cosas a mano** (`Drawer.stories.tsx`).

- El comentario de las líneas 11 y 12: «The header, the fields and the bottom sheet's handle are
  drawn in Figma but are not Base UI parts, so this story lays them out with tokens.»
- El asa (líneas 30 a 35 y 85): un `<span aria-hidden>` con `width: 40`, `height: 4` (números
  literales, no tokens), `borderRadius: var(--ds-radius-full)` y
  `background: var(--ds-color-border-strong)`, como primer hijo de `Drawer.Popup`, fuera de
  `Drawer.Content`.
- El encabezado de la story `Right` (líneas 13 y 60 a 68): un `<div>` con `display: flex` y
  `justifyContent: 'space-between'`; adentro, una columna con `Drawer.Title` y `Drawer.Description`
  separados por `spacing.4` (líneas 14 a 18), y a la derecha un `Drawer.Close` con un icono `XIcon`.
  La story `Bottom` usa la misma columna de textos, sin nada a la derecha.

**Tokens que existen hoy para el asa.**

- `size.4` (4 px) y `size.40` (40 px), en `size.tokens.json`. `size.40` está desde el commit inicial
  de tokens; `size.4` se añadió el 2026-12-07 (commit `504e8a0`, «add size.4 and size.6»).
- `radius.full` (9999 px), en `radius.tokens.json`.
- `color.border.strong` → `{color.neutral.500}`, en `color-semantic.light.tokens.json` (línea 65).

**El widget Flutter `DsDrawer` hoy** (`ds_drawer.dart` y `packages/ui_dart/README.md`).

- Recibe `side`, `title`, `description` y `child`. No dibuja asa ni encabezado.
- El README dice: «The header row is not a Base UI part, so the widget invents none; a close button
  is the app's, inside `child`.» Y sobre el asa: «its only record is the Bottom story, with a literal
  40 x 4 px size that no token names, so the widget does not draw it (a gap, not a decision)». El
  manifiesto `ds_drawer.contract.json` repite lo mismo en su `_doc`.
- `title` y `description` son hijos sueltos de la columna del popup, separados por el `spacing` de
  esa columna: `DsSpacing.s16` en el lado inferior y `DsSpacing.s24` en el derecho
  (`ds_drawer.dart`, línea 95). La story de React los separa con `spacing.4`.
- El widget se commiteó el 2026-12-22 (commit `2f4955e`).

**Cómo arrastra Base UI** (`DrawerViewport.js`, en `viewport/` de la carpeta de Base UI).

- El gesto de cerrar deslizando se calcula sobre el popup entero: `useSwipeDismiss` recibe
  `elementRef: store.context.popupRef` (línea 223).
- Con puntero que no es táctil (ratón, lápiz), un arrastre que empieza dentro de `Drawer.Content` se
  ignora (líneas 685 a 690: `isDrawerContentTarget`). Uno que empieza en un hijo del popup fuera de
  `Drawer.Content`, como el asa de la story, sí arrastra.
- `Drawer.Root` acepta `snapPoints` (`DrawerRoot.d.ts`, en `root/`, línea 89).

**Lo que espera la app** (`Ciudad de habitos/context/design-system.md`).

- Línea 225, «Fuera del DS»: «Grab handle de la ventana inferior del formulario | No se dibuja desde
  2026-12-22: `DsDrawer` no lo tiene y la app no lo arma a mano (antes era una barra de 40×4 en
  `border.strong`) | Que el DS decida el grab handle del `Drawer` (pendiente en el DS)».
- Línea 345, tabla de adopción: la ventana inferior del formulario es `DsDrawer`, «conectado
  (2026-12-22), sin grab handle».
- Línea 347: el cajón «Ver mis edificios» (`lib/ui/habit_drawer.dart`, todavía no existe) es
  `Drawer`, pendiente.
- Línea 370: el cajón plegado muestra «grab handle, título y conteo ("1 edificio")»; «se despliega
  con un toque en el título o arrastrando».

**La captura** `Home - drawer plegado@2x.png` (a ojo): arriba del cajón, una barra gris corta
centrada, rodeada por un contorno redondeado oscuro más grande; debajo, en una fila, «Ver mis
edificios» en negrita a la izquierda y «4 edificios» en un gris más claro y un tamaño menor a la
derecha, alineados al borde derecho del contenido.

**Precedente: `Card.Header`** (`packages/react/src/card/Card.module.css`, líneas 66 a 105, y
[ADR 0020](../ADR/0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md),
reglas 15, 18 y 19): una rejilla con `align-items: center` y `gap: 0 spacing.16`; los textos
(`Card.Title` sobre `Card.Description`) ocupan el ancho que queda; lo que va antes es `leading` y lo
que va después es `trailing`, sin estilo propio. En Flutter, `DsCard` recibe `leading`, `title`,
`description` y `trailing` como parámetros con nombre.

## Qué parece significar (inferido)

- **Inferencia:** el asa ya no tiene un hueco de tokens. `size.40 × size.4`, `radius.full` y
  `border.strong` cubren los cuatro valores de la story. La frase del README de `ds_ui` («a literal
  40 x 4 px size that no token names») ya era falsa cuando se escribió: `size.4` existe desde el
  2026-12-07 y el widget es del 2026-12-22. Lo que faltaba era la decisión, no el token.
- **Inferencia:** el CSS ya reserva el lugar del asa: el primer hijo del popup inferior queda
  centrado y el resto se estira. Un asa como primer hijo del popup encaja sin tocar el layout.
- **Inferencia:** el asa no necesita gesto propio. Base UI arrastra el popup entero, y el asa, al ser
  hija del popup fuera de `Drawer.Content`, es un lugar donde el arrastre con ratón sí empieza. Es una
  pista visual de que el cajón se arrastra, no un control.
- **Inferencia:** el «toque en el título para desplegar» de la línea 370 de la app es
  comportamiento (abrir o cambiar de punto de anclaje), no parte del asa ni del encabezado. Si lo
  lleva el sistema o la app es otra pregunta.
- **Inferencia:** el encabezado con algo a la derecha ya existe dos veces en la story: el botón de
  cerrar en `Right` y, pedido ahora, el conteo en el cajón inferior. Es el mismo layout que
  `Card.Header` sin la parte de antes (`leading`).
- **Inferencia:** el contorno oscuro que rodea al asa en la captura parece una marca de selección
  o de foco de la herramienta de diseño, no parte del asa: la app la describe como «una barra de
  40×4 en `border.strong`», sin contorno. No se puede confirmar sin Figma.
- **Inferencia:** «4 edificios» en la captura parece texto secundario (más chico y más claro que el
  título), parecido a `Drawer.Description`, pero no se midió.

## Problemas encontrados

- **`Handle` ya es un nombre de Base UI en `Drawer`.** Una parte visual con ese nombre chocaría con
  `Drawer.Handle` (el controlador imperativo) y con `createHandle`. La parte necesita otro nombre.
- **El README de `ds_ui` y el `_doc` del manifiesto afirman algo falso** («no token names it»).
  Cualquiera que decida sobre el asa leyendo solo eso concluye que hace falta un PR de tokens.
- **La separación entre título y descripción no coincide entre plataformas.** La story de React usa
  `spacing.4`; `DsDrawer` usa la separación de la columna del popup (`spacing.16` abajo, `spacing.24`
  a la derecha). Ninguno de los dos valores está en el CSS del módulo ni se midió en Figma. Un
  encabezado que agrupe título y descripción obliga a fijar uno.
- **Nada indica dónde termina el arrastre con ratón.** Un asa puesta dentro de `Drawer.Content`
  se dibuja igual, pero con ratón deja de arrastrar (línea 688 de `DrawerViewport.js`), y ningún check
  lo detecta.
- **Las dos piezas son de la app hoy.** Mientras el sistema no las tenga, cada pantalla las arma a
  mano (la story) o no las dibuja (el formulario de la app, línea 345).

## Preguntas abiertas

1. ¿Cómo se llama la parte del asa? `Handle` está ocupado. Candidatos: `Grabber` (el término de
   Apple), `DragHandle` (el de Material, pero se confunde con `Drawer.Handle`), `Grip`.
   **Resuelta (2026-12-23):** se eligió `Grabber`.
2. ¿El asa es una parte que el consumidor coloca (`<Drawer.Grabber />` como primer hijo del popup) o
   la dibuja el popup solo cuando el lado es inferior?
3. ¿El asa se dibuja en el lado derecho? La captura y la app solo la piden abajo.
4. ¿En Flutter, `DsDrawer` dibuja el asa con un parámetro (`showGrabber`) o siempre que
   `side` es `bottom`?
5. ¿El asa responde a un toque (por ejemplo, desplegar entre `snapPoints`) o es solo decorativa?
6. ¿El encabezado es una parte (`Drawer.Header`) o la app sigue armando la fila a mano?
7. ¿Qué separación hay entre el título y lo de la derecha, y entre el título y la descripción? La
   única fuente es la story (`space-between` sin gap, `spacing.4`) y el precedente de `Card.Header`
   (`spacing.16`). Figma no se midió.
   **Resuelta en parte (2026-12-23):** entre el título y la descripción, `spacing.4`.
8. ¿El encabezado le da estilo a lo de la derecha (por ejemplo, el de `Drawer.Description` para
   «1 edificio») o lo deja libre, como `Card.Header` deja libre su `trailing`?
   **Resuelta (2026-12-23):** libre.
9. ¿Cómo se alinea en vertical lo de la derecha cuando hay título y descripción: al centro de los dos,
   como `Card.Header`, o a la línea del título?
   **Resuelta (2026-12-23):** al centro.
10. ¿El encabezado admite algo antes del título (`leading`), como `Card.Header`? Ninguna pantalla lo
    pide hoy.
11. ¿De quién es «tocar el título para desplegar» (línea 370 de la app): del encabezado, del cajón o
    de la app? **Resuelta (2026-12-23):** de la app; el encabezado no tiene comportamiento.
