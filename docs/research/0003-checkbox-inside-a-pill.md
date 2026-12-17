# Casilla dentro de un pill: qué muestra la pantalla de inicio y qué ofrece Base UI

- **Fecha:** 2026-12-17
- **Fuente:** la captura de la app de hábitos (fuera de este repositorio)
  `Ciudad de habitos/sources/screenshots/Home - drawer plegado@2x.png`; `@base-ui/react@1.9.0` resuelto desde
  `packages/react`: `node_modules/@base-ui/react/package.json` → `exports`,
  `node_modules/@base-ui/react/checkbox/root/CheckboxRoot.d.ts`,
  `node_modules/@base-ui/react/checkbox/root/CheckboxRootDataAttributes.d.ts`,
  `node_modules/@base-ui/react/checkbox/indicator/CheckboxIndicator.d.ts` y
  `node_modules/@base-ui/react/docs/react/components/checkbox.md`; el módulo
  `packages/react/src/checkbox/`; los tokens de
  [`color-semantic.light.tokens.json`](../../packages/tokens/tokens/color-semantic.light.tokens.json);
  la entrada `Checkbox` de [`.figma/maps/components.json`](../../.figma/maps/components.json).
- **Método:** lectura visual de la captura; lectura directa de los tipos, la documentación incluida
  y el `package.json` de Base UI; lectura del CSS Module de `Checkbox`. Lo que el responsable
  confirmó en conversación el 2026-12-17 se marca como tal. **No cubierto:** no hay nodo de Figma
  para este elemento, así que ningún color, tamaño ni radio se midió contra variables: los valores
  de la captura son lecturas a ojo de una imagen rasterizada. La captura no dibuja hover, foco,
  deshabilitado ni modo oscuro. No se ejecutó ningún componente.

## Qué hay (medido)

**En la captura.** Cuatro pills flotan sobre un mapa isométrico. Cada uno tiene una casilla
cuadrada con esquinas redondeadas a la izquierda y una etiqueta de texto a la derecha:

- «Meditar»: casilla vacía con borde neutro (gris parduzco); el borde del pill es gris claro.
- «Leer 20 min» y «Tomar agua»: casilla rellena de verde oscuro con una marca de verificación
  blanca; el borde del pill es verde.
- «Entrenar»: casilla vacía con borde rojo; el borde del pill es rojo; tras la etiqueta, un
  triángulo de advertencia rojo sobre un fondo redondeado rojo claro.
- En la imagen `@2x`, la casilla mide unos 48 px de lado y el pill unos 72 px de alto (lectura a ojo,
  no muestreada).
- El botón principal de la pantalla («Crear hábito») es naranja; el verde de las casillas marcadas
  no aparece en ningún otro control de la captura.

**Lo que confirmó el responsable** (2026-12-17, no medible en la imagen):

- El usuario marca la casilla dentro del pill para registrar el hábito.
- El estado rojo significa «un hábito que está por vencer». Es un estado del negocio de la app, no
  un error de validación.
- La primera denominación del responsable fue «Badge de identificación».
- La posición de los pills sobre el mapa la decide la app.

**Base UI no tiene badge ni chip.** Ninguna clave de `package.json` → `exports` de
`@base-ui/react@1.9.0` contiene `badge`, `chip`, `tag` ni `pill`.

**El `Checkbox` de Base UI.**

- `Checkbox.Root` «Renders a `<span>` element and a hidden `<input>` beside»; `Checkbox.Indicator`
  «Renders a `<span>` element».
- `CheckboxRootDataAttributes` declara `data-checked`, `data-unchecked`, `data-indeterminate`,
  `data-disabled`, `data-readonly`, `data-required`, `data-valid`, `data-invalid`, `data-touched`,
  `data-dirty`, `data-filled` y `data-focused`.
- La documentación incluida dice que un control de formulario necesita un nombre accesible, que se
  crea con un `<label>` o con `Field`, y que «An enclosing `<label>` is the simplest labeling
  pattern»: `Checkbox.Root` renderiza un `<span>` por defecto precisamente para admitir una etiqueta
  envolvente.

**El módulo `Checkbox` del sistema.** `Checkbox.module.css` estiliza `Root` e `Indicator` y no
tiene props propias. La caja mide `size.16`; sin marcar, borde `border.strong` sobre `bg.default`;
marcada o indeterminada, relleno `brand.default` sin borde, y `brand.hover` en hover; foco con
`outline` `border.focus`; deshabilitado con `opacity.40`. Su comentario dice: «The label is the
consumer's element, not a part, so it is not styled here». El component set de Figma es `Checkbox`
(`6:4774`), ejes `Checked` y `State`.

**Tokens de estado existentes.** El tema claro define tres familias semánticas, `success`, `danger`
y `warning`, cada una con `default`, `hover`, `subtle`, `on`, `text` y `border`.

**Precedentes en la biblioteca.**

- Un componente que Base UI no tiene es un módulo propio: `TextArea`
  ([ADR 0012](../ADR/0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md)).
- Una prop propia que elige el consumidor sigue el patrón del
  [ADR 0011](../ADR/0011-button-variant-and-size-are-props-rendered-as-data-attributes.md) y se
  lista en `packages/react/README.md` → «Props of our own»; el ejemplo más cercano es
  `Toast.Root` `appearance` (`'default' | 'card'`, `data-ds-appearance`).
- `packages/ui_dart/lib/src/` tiene `button`, `input`, `text_area` y `toast`; no hay casilla.

## Qué parece significar (inferido)

- **Inferencia:** no es un badge. Un badge no es interactivo, y este elemento cambia de estado al
  tocarlo. Es una casilla con etiqueta dentro de un contenedor en forma de pill.
- **Inferencia:** el comportamiento (marcar, teclado, nombre accesible, formulario) puede venir
  entero de `Checkbox.Root` y `Checkbox.Indicator`; el pill es una etiqueta envolvente que hace
  clicable toda la superficie, el patrón que documenta Base UI.
- **Inferencia:** marcado / sin marcar son estados de Base UI y se pueden estilizar solo con
  `data-checked` / `data-unchecked`, como en `Checkbox.module.css`.
- **Inferencia:** el estado «por vencer» no puede expresarse con `data-invalid` ni `aria-invalid`:
  un lector de pantalla anunciaría «no válido», que es falso. Es un dato que el consumidor conoce y
  pasa, es decir una prop propia.
- **Inferencia:** el color y el triángulo no bastan para comunicar «por vencer» (WCAG 1.4.1, uso del
  color). El triángulo necesita un nombre accesible, y su texto es de la app.
- **Inferencia:** el verde de «marcado» no es el color de marca de la app (el naranja del botón
  principal), mientras que el `Checkbox` existente rellena con `brand.default`. Si este componente
  reutiliza los tokens de `Checkbox`, el resultado no coincide con la captura.
- **Inferencia:** unos 72 px de alto en `@2x` son unos 36 pt, por debajo del área táctil de 44 × 44
  puntos de DR5 en [`form-and-layering`](../design/form-and-layering.md). Es una lectura a ojo.

## Problemas encontrados

- **No hay punto de entrada que reexportar.** El
  [ADR 0003](../ADR/0003-the-library-re-exports-base-ui-entry-points-unchanged.md) cubre módulos que
  reexportan un punto de entrada de Base UI; un componente que compone uno dentro de un contenedor
  propio queda fuera de sus reglas 1 a 5, como le pasó a `TextArea`.
- **El nombre propuesto por el diseño engaña.** «Badge» describe un elemento no interactivo; un
  consumidor que lo busque como badge no esperaría un control de formulario.
- **`data-invalid` está a mano y es incorrecto.** Base UI ya expone `data-invalid` en
  `Checkbox.Root`; estilizar el rojo con él sería lo más corto, y anunciaría un error de validación
  que no existe.
- **No hay medición de diseño.** Sin nodo de Figma, cualquier token elegido hoy sería una
  suposición; los tokens de `Checkbox` (marca, `size.16`) no coinciden con lo que se ve.
- **El texto de advertencia no tiene dueño.** La captura no muestra texto para el triángulo, y el
  sistema no puede inventarlo.

## Preguntas abiertas

1. ¿Cómo se llama el componente? Nombre provisional: `CheckboxChip`.
2. ¿Cómo se llama la prop del estado «por vencer» y qué valores tiene? Provisional:
   `appearance="warning"`, siguiendo `Toast.Root` `appearance`.
3. ¿Cómo aporta el consumidor el texto accesible de la advertencia: una prop o una parte hija?
4. ¿Qué tokens usa cada estado? Los que falten son un PR de tokens aparte, con aprobación del
   responsable ([ADR 0007](../ADR/0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md),
   [ADR 0008](../ADR/0008-two-token-tiers-semantic-colour-references-primitives.md)).
5. ¿Hace falta un widget espejo en `ds_ui`
   ([ADR 0015](../ADR/0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md))?
