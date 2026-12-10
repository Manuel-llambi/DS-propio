# Los CSS Modules como contrato de estilo: cuánto se puede extraer a parte × variante × estado → token

- **Fecha:** 2026-12-10
- **Fuente:** los 39 archivos `packages/react/src/*/*.module.css` en `main` (`320c725`), leídos con
  `postcss@8.5.33` (presente en `node_modules/.pnpm`, no es dependencia directa del repositorio).
- **Método:** un script de Node recorre cada regla y cada declaración (incluido al final). Clasifica
  cada regla por la forma de su selector y cada declaración por su valor. Se repitió dos veces: la
  primera pasada contaba `:not([data-disabled])` y `@media (hover: hover)` como problemas; la segunda,
  la que se reporta, los trata como estado, porque así escribe el DS "hover salvo deshabilitado".
- **No cubierto:** si cada token de un CSS Module coincide con la variable ligada en Figma (eso es la
  paridad, otra medición); el comportamiento de Base UI que no se ve en el CSS (teclado, foco,
  portales); qué widget de Material o Flutter correspondería a cada parte; las animaciones más allá de
  contar los `@keyframes`.

## Qué hay (medido)

**Volumen.** 39 CSS Modules, 321 reglas, 1314 declaraciones.

**Valores visuales.** Se tomaron las declaraciones de propiedades visuales (color, fondo, borde,
radio, sombra, opacidad, padding, margin, gap, tipografía, tamaños, transiciones, z-index), sin contar
las palabras clave (`0`, `none`, `auto`, `transparent`, `currentcolor`, `100%`, `solid`…):

| Valor                 | Declaraciones |
| --------------------- | ------------- |
| `var(--ds-…)` (token) | 768           |
| Otra cosa             | 10            |

Las 10 que no son token: `var(--anchor-width)` (3), `var(--popup-width)`, `var(--popup-height)` y
`var(--active-tab-width)` (variables de geometría de Base UI), `max-width: 100vw` (2), `width: 30%` y
`margin-inline-start: 45%` (Progress indeterminado).

**Valores no visuales.** Las 35 declaraciones con literal que no son visuales son geometría o layout:
`transform: rotate(…)` (10), `grid-template-columns` y `grid-column` (9), `translate` (5),
`clip-path` (2), y sueltas (`object-fit`, `vertical-align`, `content: ''`). Seis declaraciones mezclan
token y literal, todas iguales: el anillo de foco
`box-shadow: inset 0 0 0 var(--ds-border-width-1) var(--ds-color-border-focus)`.

**Forma de las reglas.**

| Categoría    | Reglas | Qué es                                                                                                     |
| ------------ | ------ | ---------------------------------------------------------------------------------------------------------- |
| Directa      | 264    | Una clase (la parte), atributos `data-ds-*` (la variante), atributos de Base UI y pseudoclases (el estado) |
| Relacional   | 55     | La regla depende de otro elemento                                                                          |
| `@keyframes` | 2      | Animación (Progress)                                                                                       |

Las 55 relacionales:

| Tipo                                 | Reglas | Ejemplo                                        |
| ------------------------------------ | ------ | ---------------------------------------------- |
| Ranura de ícono (`> svg`)            | 33     | `button: .root[data-ds-size='lg'] > svg`       |
| Estado tomado de un hijo (`:has(…)`) | 12     | `input: .root:has(> .input:focus-visible)`     |
| Estado tomado de un ancestro         | 8      | `meter: .root[data-ds-level='low'] .indicator` |
| Hijo por elemento (`> button`)       | 2      | `menubar: .root > button[data-popup-open]`     |

**Ejes de variante.** Los CSS Modules seleccionan por siete atributos propios: `data-ds-size` (21
selectores), `data-ds-variant` (20), `data-ds-appearance` (6), `data-ds-orientation` (6),
`data-ds-level` (4), `data-ds-layout` (3) y `data-ds-icon` (1). Aparecen, además de Button e Input, en
CheckboxGroup, RadioGroup, Meter, Toast y Toggle.

**Hover.** 7 módulos envuelven el hover en `@media (hover: hover)`.

## Qué parece significar (inferido)

- **El valor ya es un token casi siempre.** Si una celda del contrato es "propiedad visual → token",
  el 98,7 % (768 de 778) de los valores visuales que no son palabra clave se extrae sin interpretación.
  El resto es geometría que el componente recibe de Base UI en tiempo de ejecución, no estilo.
- **La forma de la regla es el riesgo, no el valor.** El 82 % de las reglas (264 de 321) encaja
  directo en parte × variante × estado. El 17 % relacional no rompe el modelo, pero lo obliga a tener
  dos conceptos más: **ranuras** (el ícono de una parte, 33 reglas) y **estado heredado** (de un hijo o
  de un ancestro, 20 reglas). Un contrato sin ellos dejaría afuera, por ejemplo, el borde de foco de
  Input, que vive en `:has(> .input:focus-visible)`.
- **El layout no es contrato.** Las declaraciones de grid, transform y posición son cómo se arma la
  parte en el navegador; en Flutter se arman con widgets de layout. Extraerlas como celdas mezclaría
  estilo con estructura.
- **El anillo de foco es un caso compuesto.** Seis declaraciones son "token dentro de un valor"; el
  contrato necesita poder decir "anillo de foco: ancho `border-width.1`, color `border.focus`", no un
  string de CSS.
- **`@media (hover: hover)` es un dato del contrato.** Significa "este estado solo existe con puntero";
  en una app táctil, ese estado no aparece. Perderlo al extraer haría que Flutter muestre hovers que el
  DS no quiso en táctil.

## Problemas encontrados

- **La descripción del repositorio está desactualizada.** `AGENTS.md` dice que solo `Button` e `Input`
  tienen props propias. Los CSS Modules seleccionan por siete atributos `data-ds-*` en siete
  componentes. Un contrato que tome los ejes de `AGENTS.md` en lugar del código omitiría cinco ejes.
- **Las relacionales dependen de la estructura del DOM.** `> svg` y `:has(> .input…)` asumen hijos
  concretos. Un extractor que lea solo el selector no puede saber qué parte de Flutter es "el svg hijo
  de root" sin un nombre para esa ranura, y hoy ese nombre no existe en ningún archivo.
- **La regla 7 del ADR 0009 sigue sin aplicarse.** Las 10 excepciones visuales de hoy son legítimas,
  pero nada impide que mañana aparezca un hex; un extractor las convertiría en celdas sin token.

## Preguntas abiertas

1. ¿El contrato se extrae de los CSS Modules (el código es canónico) o de las variables ligadas en
   Figma? Este reporte solo midió el CSS.
2. ¿Cómo se nombran las ranuras y los estados heredados, para que un `> svg` tenga un nombre que Dart
   pueda usar?
3. ¿El contrato cubre solo propiedades visuales y deja el layout a cada plataforma?
4. ¿Dónde vive el contrato generado (junto a cada componente o en un paquete) y quién lo verifica
   contra el CSS cuando el CSS cambia?
5. ¿El contrato vuelve a introducir parte del "contract engine" que se dejó fuera a propósito
   (`AGENTS.md`, Origin)? Si es así, necesita su propio ADR.

## Script de medición

```js
// node measure.mjs <repo-root>
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const root = process.argv[2];
const require = createRequire(
  join(root, 'node_modules/.pnpm/postcss@8.5.33/node_modules/postcss/package.json'),
);
const postcss = require('postcss');
const src = join(root, 'packages/react/src');
const VISUAL =
  /^(color|background(-color)?|border(-(top|right|bottom|left|block|inline)(-start|-end)?)?(-(color|width|style))?|border-radius|border-(top|bottom)-(left|right)-radius|border-(start|end)-(start|end)-radius|outline(-(color|width|offset|style))?|box-shadow|opacity|padding(-(top|right|bottom|left|block|inline)(-start|-end)?)?|gap|row-gap|column-gap|margin(-(top|right|bottom|left|block|inline)(-start|-end)?)?|font(-(family|size|weight))?|line-height|letter-spacing|width|height|min-(width|height)|max-(width|height)|inline-size|block-size|min-(inline|block)-size|transition(-duration)?|animation-duration|z-index|fill|stroke)$/;
const cat = { direct: 0, relational: 0, keyframes: 0 };
const vis = { token: 0, other: 0 };
for (const d of readdirSync(src, { withFileTypes: true })
  .filter((x) => x.isDirectory())
  .map((x) => x.name)
  .sort()) {
  for (const f of readdirSync(join(src, d)).filter((f) => f.endsWith('.module.css'))) {
    postcss.parse(readFileSync(join(src, d, f), 'utf8')).walkRules((rule) => {
      if (rule.parent?.type === 'atrule' && rule.parent.name === 'keyframes')
        return void cat.keyframes++;
      const rel = rule.selectors.some((s) =>
        /:has\(|>\s*[a-z]|\s+\.[\w-]+/.test(s.replace(/\[[^\]]*\]/g, '')),
      );
      cat[rel ? 'relational' : 'direct']++;
      rule.walkDecls((dc) => {
        if (
          !VISUAL.test(dc.prop) ||
          /^(0|none|auto|transparent|inherit|currentcolor|100%|1|solid|dashed)$/i.test(
            dc.value.trim(),
          )
        )
          return;
        vis[/var\(--ds-/.test(dc.value) ? 'token' : 'other']++;
      });
    });
  }
}
console.log({ cat, vis });
```
