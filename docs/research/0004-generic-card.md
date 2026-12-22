# Card genérica: qué muestran las tarjetas de la pantalla de inicio y qué ofrece el sistema

- **Fecha:** 2026-12-22
- **Fuente:** la captura de la app de hábitos (fuera de este repositorio)
  `Ciudad de habitos/sources/screenshots/Home - drawer desplegado@2x.png`; el informe de pantalla
  `home / Drawer desplegado` del archivo de Figma `XsHRYuRuzQOj7FaXZ8KbIc`, página
  `Reportes de pantallas`, nodo `122:2308`, filas 1, 11 y 19; `@base-ui/react@1.9.0` resuelto desde
  `packages/react`: `node_modules/@base-ui/react/package.json` → `exports`; los tokens de
  [`radius.tokens.json`](../../packages/tokens/tokens/radius.tokens.json),
  [`shadow.tokens.json`](../../packages/tokens/tokens/shadow.tokens.json) y
  [`color-semantic.light.tokens.json`](../../packages/tokens/tokens/color-semantic.light.tokens.json);
  los CSS Modules de `packages/react/src/toast/` y `packages/react/src/preview-card/`.
- **Método:** lectura visual de la captura; búsqueda en las claves de `exports` de Base UI; lectura
  directa de los tokens y de los dos CSS Modules. Lo que el responsable decidió en conversación el
  2026-12-22 se marca como tal. **No cubierto:** no hay nodo de Figma con el diseño de la tarjeta,
  así que ningún color, tamaño ni radio se midió contra variables: los valores de la captura son
  lecturas a ojo de una imagen rasterizada `@2x`. La captura no dibuja hover, foco, presionado,
  deshabilitado ni modo oscuro. No se ejecutó ningún componente.

## Qué hay (medido)

**En la captura hay tres superficies con forma de tarjeta.**

- **Tarjeta de título** (fila 1 del informe): flota arriba sobre el mapa. Fondo claro casi blanco,
  sin borde visible, esquinas muy redondeadas y una sombra suave. Contiene un título, un botón de
  icono y una línea de texto secundario.
- **Tarjeta de hábito completado** (fila 11): dentro del drawer, a todo el ancho del contenido.
  Fondo claro, borde verde de unos 2 px a 1x, esquinas redondeadas de unos 24 px a 1x. Contiene una
  casilla grande marcada, título y subtítulo, un badge, un porcentaje, una barra de progreso, un
  texto secundario y un enlace con icono.
- **Tarjeta de hábito pendiente** (fila 19): igual que la anterior, con el borde en un tono neutro
  parduzco y la casilla sin marcar.
- Las tres miden a ojo; ninguna cifra se muestreó.

**Lo que decidió el responsable** (2026-12-22, en conversación):

- El sistema tendrá una tarjeta **genérica**, no una `HabitCard`. Lo que va dentro (casilla, badge,
  progreso, enlace) lo compone la app.

**Base UI no tiene tarjeta.** De las claves de `package.json` → `exports` de `@base-ui/react@1.9.0`,
las únicas que contienen `card`, `surface`, `paper`, `panel` o `box` son `./checkbox`,
`./checkbox-group`, `./combobox` y `./preview-card`. Las tres primeras coinciden solo por `box`;
`PreviewCard` es un popup que se abre al pasar sobre un enlace, no un contenedor estático.

**Tokens que existen hoy.**

- `radius`: `0`, `2`, `4`, `6`, `8`, `12`, `16`, `24`, `full`.
- `shadow`: `xs`, `sm`, `md`, `lg`, `xl`, `2xl`. En Figma son estilos de efecto, no variables
  (`.figma/manifest.json` → `knownProblems`).
- `color.surface`: `default` (`{color.white}`), `raised` (`{color.white}`), `overlay`
  (`{color.neutral.50}`).
- `color.border`: `default`, `subtle`, `strong`, `focus`. Cada familia de estado (`success`,
  `danger`, `warning`, `brand`) tiene su propio `border`; `color.success.border` es
  `{color.green.300}`.

**Precedentes en la biblioteca.**

- `Toast.Root` tiene una prop propia `appearance` con el valor `'card'`, que se expresa como
  `data-ds-appearance` ([ADR 0011](../ADR/0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)).
  Su comentario la describe como «the persistent bottom card»: sin borde, radio mayor, padding y
  título.
- El popup de `PreviewCard` usa `border-width-1` `border.default`, `radius-24`, `surface.overlay` y
  `shadow-lg`.
- Un componente que Base UI no tiene es un módulo propio: `TextArea`
  ([ADR 0012](../ADR/0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md))
  y `CheckboxChip`
  ([ADR 0019](../ADR/0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)).
- El ADR 0019 dejó fuera de `CheckboxChip` el estado «por vencer» por ser un estado del negocio de
  la app.

## Qué parece significar (inferido)

- **Inferencia:** las tres tarjetas comparten una superficie (fondo, radio, padding) y difieren en
  dos cosas: si tienen borde o sombra, y el color del borde. Eso apunta a dos ejes, no a tres
  componentes.
- **Inferencia:** el borde verde de la tarjeta completada repite el verde de las casillas marcadas.
  Comunica un estado del hábito, igual que el «por vencer» del ADR 0019. Si el sistema lo expone
  como `tone="success"`, el significado («completado») lo pone la app, y el componente solo ofrece
  el color.
- **Inferencia:** `color.success.border` (`green.300`) parece más claro que el borde de la captura.
  Puede faltar un token o sobrar uno; sin muestreo no se puede afirmar.
- **Inferencia:** la tarjeta no es interactiva en sí: lo interactivo es lo de adentro (casilla,
  enlace). Entonces no necesita comportamiento de Base UI y puede ser un `<div>` (o lo que pida el
  consumidor con `render`).
- **Inferencia:** el color no basta para comunicar «completado» (WCAG 1.4.1). En la captura lo
  acompañan la casilla marcada y el texto «cumplido hoy», que son de la app.

## Problemas encontrados

- **No hay punto de entrada que reexportar.** Como con `TextArea` y `CheckboxChip`, el módulo queda
  fuera de las reglas 1 a 5 del
  [ADR 0003](../ADR/0003-the-library-re-exports-base-ui-entry-points-unchanged.md), y además no
  compone ningún componente de Base UI: sería el primer módulo sin Base UI debajo.
- **«Card» ya es un valor de `Toast.Root` `appearance`.** Una tarjeta genérica y una apariencia
  `card` de `Toast` con estilos distintos harían que la misma palabra signifique dos cosas.
- **El color de estado no tiene medición.** Sin nodo de Figma, elegir `success.border` u otro token
  hoy sería una suposición.
- **Las sombras no son variables en Figma.** El componente en Figma no podrá vincular la sombra a
  una variable; tendrá que usar el estilo de efecto.

## Preguntas abiertas

1. ¿Cómo se llama el componente? Nombre provisional: `Card`.
2. ¿Qué ejes tiene y cómo se llaman? Provisional: un eje de elevación (`variant`: `outlined` /
   `elevated`) y uno de color del borde (`tone`: `neutral` / `success`). ¿Entran `danger` y
   `warning` desde el principio o solo cuando una pantalla los pida?
3. ¿Tiene partes (`Card.Header`, `Card.Body`…) o es una sola superficie donde el consumidor pone lo
   que quiera?
4. ¿Qué tokens usa cada eje? Los que falten son un PR de tokens aparte, con aprobación del
   responsable ([ADR 0007](../ADR/0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md),
   [ADR 0008](../ADR/0008-two-token-tiers-semantic-colour-references-primitives.md)).
5. ¿Qué pasa con `Toast.Root` `appearance="card"`: se renombra, se compone sobre la nueva `Card` o
   se deja como está?
6. ¿Hace falta un widget espejo en `ds_ui`
   ([ADR 0015](../ADR/0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md))?
