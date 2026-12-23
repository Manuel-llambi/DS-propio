# Badge: qué muestra la pastilla de la tarjeta de hábito y qué ofrece el sistema

- **Fecha:** 2026-12-23
- **Fuente:** el informe de pantalla `home / Drawer desplegado` del archivo de Figma
  `XsHRYuRuzQOj7FaXZ8KbIc`, nodo `122:2314` (`Comparación`), fila 14 (`🔴 Badge`, nodo `122:2415`)
  y la imagen de input del mismo nodo (`122:2317`); `@base-ui/react@1.9.0` resuelto desde
  `packages/react`: `node_modules/@base-ui/react/package.json` → `exports`; los tokens de
  [`color-semantic.light.tokens.json`](../../packages/tokens/tokens/color-semantic.light.tokens.json)
  y [`typography.tokens.json`](../../packages/tokens/tokens/typography.tokens.json); la sección
  «Props of our own» de [`packages/react/README.md`](../../packages/react/README.md).
- **Método:** captura del nodo a 1x con el conector de Figma; muestreo de píxeles del fondo de la
  pastilla; medida a ojo de alto, padding y gap sobre la captura ampliada; búsqueda en las claves de
  `exports` de Base UI; lectura directa de los tokens. Lo que el responsable decidió en
  conversación el 2026-12-23 se marca como tal. **No cubierto:** no hay nodo de Figma con el diseño
  del badge (la fila 14 es un marcador vacío de 80×28), así que solo el color de fondo se muestreó;
  el resto son lecturas a ojo de una imagen rasterizada. La captura no dibuja modo oscuro ni otros
  colores. No se ejecutó ningún componente.

## Qué hay (medido)

**En la captura hay dos pastillas iguales**, una en cada tarjeta de hábito: «Piso 3» y «Techado».

- Fondo `#ffe3c7` (muestreado en tres puntos de las dos pastillas), sin borde, extremos totalmente
  redondeados.
- Un icono de edificio a la izquierda y el texto en negrita, los dos en un tono casi negro.
- Unos 80×28 px a 1x: unos 4 px de padding vertical sobre una línea de 20, unos 12 px de padding
  horizontal, unos 6 px entre icono y texto, icono de unos 16 px.
- No hay ninguna señal de que sea interactiva: no es un enlace ni un botón, y nada cambia al
  tocarla en la app de referencia (inferido de la captura, que es estática).
- Solo aparece una apariencia en toda la pantalla.

**Base UI no tiene badge.** De las claves de `package.json` → `exports` de `@base-ui/react@1.9.0`,
ninguna contiene `badge`, `chip`, `tag` ni `pill`; las únicas con `label` o `status` son internas
(`./internals/labelable-provider`, `./internals/resolveValueLabel`,
`./internals/useTransitionStatus`).

**Tokens que existen hoy y se acercan a lo medido.**

- `color.brand.subtle` = `{color.primary.100}` = `#ffe8da`, un poco más claro que el `#ffe3c7`
  muestreado. `color.brand.subtle-hover` = `#fed4ba` es más saturado.
- `color.text.default` para el texto y el icono.
- `typography.label.md`: 14 / 20 / 700, «Short, emphasised text of controls and data».
- `spacing.4`, `spacing.6`, `spacing.12`, `size.16`, `radius.full`.

**Precedentes en la biblioteca.**

- `Input` tiene la prop propia `leadingIcon: ReactNode`, decorativa (envuelta en `aria-hidden`) y
  expresada como `data-ds-icon` (`'leading'` o `'none'`).
- Un componente que Base UI no tiene es un módulo propio: `TextArea`
  ([ADR 0012](../ADR/0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md)),
  `CheckboxChip`
  ([ADR 0019](../ADR/0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md))
  y `Card` ([ADR 0020](../ADR/0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md)),
  que no tiene ningún componente de Base UI debajo y renderiza con `useRender`.
- El ADR 0019 cerró «un `Badge` genérico que también sea clicable» y dejó dicho que un badge no
  interactivo sería otro componente y otro registro.

## Qué parece significar (inferido)

- **Inferencia:** «Piso 3» y «Techado» son datos del hábito; el badge solo los muestra. Como en
  `Card`, el significado lo pone la app y el sistema ofrece la apariencia.
- **Inferencia:** el icono repite lo que dice el texto, así que es decorativo y no necesita nombre
  accesible.
- **Inferencia:** al no ser interactivo, no necesita comportamiento de Base UI, igual que `Card`.

## Problemas encontrados

- **No hay punto de entrada que reexportar**, y no hay componente de Base UI que componer: queda,
  como `Card`, fuera de las reglas 1 a 5 del
  [ADR 0003](../ADR/0003-the-library-re-exports-base-ui-entry-points-unchanged.md).
- **El fondo no coincide con ningún token.** El más cercano es más claro que la captura.
- **Una sola apariencia de evidencia.** Cualquier tono adicional hoy sería inventado.

## Preguntas abiertas

1. ¿Qué alcance tiene la API: sin props propias, con un eje de tono o con una prop de icono?
2. ¿Qué tokens usa? Los que falten son un PR de tokens aparte, con aprobación del responsable
   ([ADR 0007](../ADR/0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md),
   [ADR 0008](../ADR/0008-two-token-tiers-semantic-colour-references-primitives.md)).
3. ¿Hace falta un widget espejo en `ds_ui`
   ([ADR 0015](../ADR/0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md))?
