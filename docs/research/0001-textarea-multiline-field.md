# Campo de texto multilínea: qué ofrece Base UI y qué pide el diseño

- **Fecha:** 2026-12-09
- **Fuente:** `@base-ui/react@1.9.0` resuelto desde `packages/react`:
  `node_modules/@base-ui/react/package.json` → `exports`,
  `node_modules/@base-ui/react/input/Input.d.ts`,
  `node_modules/@base-ui/react/field/control/FieldControl.d.ts`,
  `node_modules/@base-ui/react/field/control/FieldControl.js`,
  `node_modules/@base-ui/react/internals/types.d.ts` y
  `node_modules/@base-ui/react/types/index.d.ts`; el módulo `packages/react/src/input/`; el archivo de
  diseño `XsHRYuRuzQOj7FaXZ8KbIc`, frame `57:2351` (reporte de la pantalla del formulario de hábito)
  y component set `Text Area` (`65:3134`).
- **Método:** lectura directa de los archivos de tipos y del JavaScript compilado de Base UI en
  `node_modules`; comparación con `Input.module.css`. **No cubierto:** los datos de Figma no se
  volvieron a medir en esta sesión (el puente de Figma no estaba disponible); se registran tal como
  los informó el responsable el 2026-12-09. Tampoco se ejecutó ningún componente: nada aquí prueba
  el comportamiento en tiempo de ejecución.

## Qué hay (medido)

**Base UI no tiene un componente multilínea.**

- `@base-ui/react` está instalado en `1.9.0`. Ninguna clave de `package.json` → `exports` nombra un
  textarea; las que contienen `input` o `field` son `./input`, `./field`, `./fieldset`,
  `./number-field`, `./otp-field` y rutas `./internals/*`.
- `Input` está declarado como `BaseUIComponentProps<'input', InputState>`, y `Field.Control` como
  `BaseUIComponentProps<'input', FieldControlState>`. Los dos documentan "Renders an `<input>`
  element".
- `BaseUIComponentProps` declara `render?: React.ReactElement | ComponentRenderFn<HTMLProps, State>`.
  `HTMLProps` es `React.HTMLAttributes<any>` más `ref`; `ComponentRenderFn` devuelve
  `React.ReactElement<unknown>`. Ninguno de los dos tipos restringe la etiqueta del elemento
  renderizado.
- Las props aceptadas por `Field.Control` e `Input` son las de `React.ComponentPropsWithRef<'input'>`:
  `rows` y `cols` no forman parte de ellas, y `value` / `defaultValue` están tipados como los de un
  `<input>`. La ref es `HTMLElement`.
- En `FieldControl.js`, el elemento se crea con `useRenderElement('input', componentProps, …)` y
  recibe `id`, `disabled`, `name`, `aria-labelledby` y el manejador `onChange`; lee el valor de
  `event.currentTarget.value` y de `validation.inputRef.current?.value`.
- `FieldControlDataAttributes` declara `data-disabled`, `data-valid`, `data-invalid`, `data-touched`,
  `data-dirty`, `data-filled` y `data-focused`.
- En `internals/`, `isNativeInput` tipa su resultado como `HTMLInputElement | HTMLTextAreaElement`, y
  `useLabel.js` trata `textarea` como control nativo junto a `button`, `input` y `select`.

**El módulo `Input` del sistema.** `Input.ts` envuelve el `<input>` de Base UI en un `<span>` que
dibuja la caja y aloja el icono de `leadingIcon`. `Input.module.css` usa `radius.12`, `spacing.12`
horizontal, altura `size.36`, `font-family.sans`, `font-size.14`, `font-weight.400`,
`line-height.20`, `border.default` / `border.strong` (hover) / `border.focus` a `border-width.2`
(como borde de 1 px más sombra interior de 1 px) / `danger.default` (invalid), `bg.default`, y en
disabled `bg.muted` con `opacity.40`; el placeholder es `text.subtle` y el valor `text.default`.

**El token `size.80` existe** en `packages/tokens/tokens/size.tokens.json` (80 px).

**Lo que pide el diseño** (informado por el responsable, no remedido aquí):

- El reporte de pantalla del formulario de hábito (frame `57:2351`), fila 8: "Campo multilínea ~3
  líneas, placeholder 'Para dormir mejor'", marcada como "Falta".
- La exploración aprobada: component set `Text Area` (`65:3134`) en la sección
  `Text Area / exploración` (`65:3135`) de la página `↳ Text Area` (`64:3121`), con un eje `State`:
  Default, Hover, Focus, Filled, Invalid, Disabled, los mismos estados que el set `Input` (`6:4494`).
- Sus variables ligadas coinciden con las de `Input` salvo dos: el padding vertical es `spacing.8`, y
  la altura está ligada a `size.80`. El ancho es 240, como `Input`.

## Qué parece significar (inferido)

- Tres líneas de `line-height.20` más dos paddings de `spacing.8` suman 76 px; `size.80` es el paso
  de la escala más cercano por encima. **Inferencia:** en código la altura es un mínimo, no una
  altura fija, porque un `<textarea>` crece con su contenido o se desplaza.
- Como el tipo de `render` no restringe la etiqueta, `<Field.Control render={<textarea />} />`
  debería pasar la comprobación de tipos. **Suposición por probar:** que en tiempo de ejecución el
  `<textarea>` reciba el etiquetado, `data-invalid` / `data-disabled` / `data-focused` y la
  validación del `Field`. El código compilado sugiere que sí (las props se fusionan en el elemento
  renderizado y el valor se lee de `.value`, que `<textarea>` también tiene), pero nada en los tipos
  lo garantiza, y Base UI no documenta ese uso.
- `rows` tendría que ir en el elemento de `render`, no como prop de `Field.Control`, porque los tipos
  de props son los de `<input>`.

## Problemas encontrados

- **No hay punto de entrada que reexportar.** El [ADR 0003](../ADR/0003-the-library-re-exports-base-ui-entry-points-unchanged.md)
  cubre módulos que reexportan un punto de entrada de Base UI y su regla 5 cubre que dejen de ser un
  _pass-through_; un componente que Base UI no tiene queda fuera de las reglas 1 a 5. El skill
  `ds-change` lo trata como una parada: "Component that Base UI lacks → `ds-decide` (ADR 0003)".
- **No hay nombre de carpeta según la convención.** El [ADR 0005](../ADR/0005-one-folder-per-component-named-after-its-base-ui-entry-point.md)
  nombra cada carpeta según su punto de entrada de Base UI, y este componente no tiene ninguno.
- **El tipado de Base UI es de `<input>`.** Cualquier envoltorio que use `Field.Control` con
  `render` hereda tipos de valor, eventos y ref de `<input>` para un elemento que es un
  `<textarea>`.

## Preguntas abiertas

1. ¿El campo multilínea es un módulo propio o un eje de `Input`?
2. ¿Cómo se conecta un `<textarea>` nativo a `Field` (etiquetado, estados, validación), y se puede
   probar que funciona?
3. ¿Se muestra o se permite el control nativo de redimensionado, y en qué dirección?
4. ¿Cuál es el ancho? Figma usa 240, igual que `Input`, que en código no fija ancho.
5. ¿Qué nombre de carpeta recibe un módulo que no tiene punto de entrada de Base UI?
