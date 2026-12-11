# ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente

- **Status:** Accepted
- **Fecha:** 2026-12-10
- **Responsables:** Manuel Aguilar
- **Etiquetas:** components, tokens, packaging
- **Relacionados:** [ADR 0004 — Los estilos de los componentes se escriben como CSS Modules](./0004-component-styles-are-written-as-css-modules.md), [ADR 0005 — Una carpeta por componente, con el nombre de su punto de entrada de Base UI](./0005-one-folder-per-component-named-after-its-base-ui-entry-point.md), [ADR 0006 — La superficie de props de `@ds/react` es un catálogo generado, versionado y verificado en CI](./0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md), [ADR 0009 — Los tokens se compilan en una sola stylesheet de custom properties, y el tema es un atributo en el elemento raíz](./0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md), [ADR 0013 — Los tokens también se compilan en un paquete Dart, generado y versionado, que solo alimenta componentes de UI](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md), [ADR 0015 — Los widgets de Flutter viven en este repositorio, como un paquete Dart junto al de tokens](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md)

## Contexto

El responsable quiere que la app Flutter Ciudad de hábitos tenga widgets que repliquen los componentes
de `@ds/react` y usen cada token para lo mismo que la web. El [ADR 0013](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md) le da a
Dart los valores de los tokens; no dice qué token va en qué parte de qué componente. Ese conocimiento
existe hoy solo en los CSS Modules, en un formato que lee el navegador.

Lo que es cierto hoy, medido en
[el reporte 0002](../research/0002-css-modules-as-a-style-contract.md) sobre los 39 CSS Modules:

- 768 de 778 valores visuales que no son palabra clave (98,7 %) ya son `var(--ds-…)`. Los 10 restantes
  son variables de geometría de Base UI (`--anchor-width` y otras) y anchos del Progress indeterminado.
- 264 de 321 reglas (82 %) tienen la forma parte × variante × estado. 55 son relacionales: 33 ranuras
  de ícono (`> svg`), 12 estados tomados de un hijo (`:has(…)`), 8 variantes de un ancestro y 2 hijos
  por elemento.
- Seis declaraciones combinan dos tokens en un valor: el anillo de foco
  `inset 0 0 0 var(--ds-border-width-1) var(--ds-color-border-focus)`.
- 7 módulos condicionan el hover a `@media (hover: hover)`.

También es cierto que:

- Cada módulo ya tiene un archivo generado al lado, `<Name>.props.json`, con su API, escrito por
  `pnpm prop-catalogue` desde los tipos y verificado en CI (ADR 0006).
- `AGENTS.md`, en "Origin", deja fuera a propósito el "contract engine" del template, que generaba los
  componentes desde un contrato abstracto.

El 2026-12-10 el responsable decidió que el contrato sale del CSS, que contiene solo propiedades
visuales, que las formas de selector se leen con un vocabulario fijo que falla ante lo desconocido, y
que hay un archivo por componente.

La restricción: el contrato tiene que ser lo bastante fiel para que otra plataforma lo trate como
verdad, sin convertirse en una segunda fuente que alguien edite en lugar del CSS.

## Decisión

1. El CSS Module es la fuente del estilo de un componente. Cada módulo con un CSS Module tiene al lado
   un `<Name>.style.json`, generado desde ese CSS Module y versionado en git. Nunca se edita a mano.
2. El contrato es una lista de celdas. Cada celda es **parte × variantes × estado → propiedad → valor**.
   La parte es la clase del CSS Module; las variantes, los atributos `data-<dataPrefix>-*`; el estado,
   los atributos de Base UI y las pseudoclases.
3. Un valor que es un token se escribe como la ruta del token (`color.brand.default`), no como el
   nombre de la custom property.
4. El contrato contiene solo propiedades visuales: color, fondo, borde, radio, sombra, opacidad,
   padding, margin, gap, tipografía, tamaños y duraciones. Display, grid, flex, posición, transform y
   overflow quedan fuera; cada plataforma arma su layout.
5. Un valor que combina varios tokens se escribe con una forma con nombre y sus tokens por campo (el
   anillo de foco: ancho y color). Un valor que no es token ni palabra clave se escribe marcado como tal
   (variable de Base UI o literal), nunca como si fuera un token.
6. El extractor lee los selectores con un vocabulario fijo. Como mínimo:
   - `.parte` es la parte; `[data-<dataPrefix>-<eje>='v']` es una variante; los atributos de Base UI
     (`[data-disabled]`, `[data-popup-open]`, `[data-orientation='x']`…) y las pseudoclases
     (`:hover`, `:active`, `:focus-visible`…) son el estado; `:not([estado])` es un estado excluido.
   - `> svg` es la ranura `icon` de la parte y `> button` la ranura `trigger` (los Menu.Trigger
     directos de Menubar); otro elemento hijo hace fallar.
   - `:has(> .hija:estado)` y `:has(.hija[estado])` son un estado de la parte tomado de su parte
     hija; `:not(:has(…))`, ese estado excluido; `:has(.parte)` sin estado, que la parte contiene a
     otra.
   - Una variante en un ancestro (`.root[data-<dataPrefix>-x='v'] .parte`) se aplica a la parte
     descendiente; un ancestro sin variante (`.content .link`) se registra como contexto de la parte.
   - `@media (hover: hover)` marca el estado como solo con puntero;
     `@media (prefers-reduced-motion: reduce)`, como con movimiento reducido; `@keyframes` se omite.
   - Una regla cuyas declaraciones son todas de layout se omite antes de leer su selector.

   Cualquier forma que no esté en el vocabulario hace fallar la extracción con código distinto de
   cero, nombrando el archivo, la línea y el selector. Ampliar el vocabulario es un cambio al
   extractor, revisado junto con el CSS que lo necesita.

7. Un check compara cada `<Name>.style.json` con lo que generaría el extractor y falla si difieren.
   Entra en `pnpm verify` y en CI cuando los 39 módulos se extraen sin fallo; hasta entonces es un
   reporte.
8. El contrato describe el CSS que existe; nada genera CSS ni componentes de React a partir de él. Otra
   plataforma puede leerlo y generar tests desde él. Generar código de componentes desde el contrato
   necesita otro registro.

## Contrato

El check corre en `pnpm verify` y en el job `verify` de CI con los 39 módulos extraídos sin fallo; por
eso el registro es **Accepted**.

| Aspecto                              | Ubicación                                                                                                                                                                     |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La evidencia                         | [`docs/research/0002-css-modules-as-a-style-contract.md`](../research/0002-css-modules-as-a-style-contract.md)                                                                |
| El extractor y su vocabulario        | [`scripts/style-contract.mjs`](../../scripts/style-contract.mjs) — el vocabulario está en su encabezado                                                                       |
| Los contratos generados              | `packages/react/src/<entry>/<Name>.style.json`, uno por CSS Module, p. ej. [`packages/react/src/button/Button.style.json`](../../packages/react/src/button/Button.style.json) |
| La forma del archivo                 | [`scripts/style-contract.schema.json`](../../scripts/style-contract.schema.json)                                                                                              |
| Aplicación de la regla 7             | `pnpm style-contract:check`, en `pnpm verify` y en el job `verify` de [`.github/workflows/verify.yml`](../../.github/workflows/verify.yml)                                    |
| Los tests del vocabulario            | [`tests/style-contract.test.mjs`](../../tests/style-contract.test.mjs)                                                                                                        |
| Dónde se documenta para quien lo lea | [`packages/react/README.md`](../../packages/react/README.md), "The style contract"                                                                                            |

## Consecuencias

**Positivas**

- Otra plataforma lee una tabla en lugar de interpretar CSS: qué token va en cada parte, variante y
  estado.
- Desde el contrato se pueden generar tests que fallen cuando un widget usa el token equivocado. El
  uso semántico se verifica, no solo se sugiere.
- La paridad con Figma puede comparar contra la misma tabla.
- El check de la regla 7 hace visible en el diff de un PR cada cambio de estilo, celda por celda.

**Negativas / compromisos**

- Un generador más, con su schema, sus tests y su vocabulario para mantener.
- Limita cómo se escribe el CSS: una forma de selector nueva no se puede usar hasta ampliar el
  vocabulario. De las siete reglas medidas que quedaban fuera del primer mínimo de la regla 6, dos
  (`.empty:empty` y `.status:empty`, de Combobox) se omiten por ser solo layout, y cinco se leen con
  las formas agregadas (`.content .link`, `:has(.chip)` sin estado, `> button` y `:not(:has(…))`).
  Al extraer aparecieron otras formas con propiedades visuales que el mínimo no nombraba
  (`::placeholder`, `::after`, `> svg:last-child`, `:has(> .parte > svg)`, `:has(:focus-visible)`,
  `.parte:hover .parte`, `> :not(svg, .parte)`); el vocabulario se amplió para leerlas sin tocar el CSS.
- Cierra la opción de editar el estilo desde Figma o desde otra plataforma: todo cambio de estilo
  empieza en un CSS Module.
- Los archivos generados suman diffs en cada cambio de estilo.
- Se parece al contract engine que se dejó fuera. La regla 8 es lo único que los separa, y nada la hace
  cumplir.
- **Fallo silencioso:** el contrato registra qué token usa el CSS, no si es el correcto. Un token mal
  elegido en un CSS Module pasa a Flutter con la misma autoridad. Además, el contrato registra
  declaraciones por selector, no el resultado de la cascada: si dos reglas tocan la misma celda, el
  orden y la especificidad que decide el navegador puede no quedar reflejado, y el widget mostraría
  otro valor sin que ningún check lo detecte.

## Alternativas consideradas

**Figma como fuente del contrato**: las variables ligadas en Figma también dicen qué token va en cada
parte. El responsable la descartó: Figma se sincroniza después del merge, así que el código es la
fuente y Figma se compara contra él.

**Anotar las ranuras en el CSS con comentarios** (`/* slot: icon */`): más explícito. Se descartó
porque son 55 reglas para anotar a mano, y un comentario no lo verifica nadie.

**Un solo archivo para todos los componentes**, como `prop-catalogue.json`: un único diff por cambio.
Se descartó porque el agente que construye un widget cargaría los 39 componentes para leer uno.

**Incluir el layout**: el contrato sería más completo. Se descartó porque un `grid-template-columns`
obliga a la otra plataforma a interpretar CSS, que es lo que el contrato viene a evitar.
