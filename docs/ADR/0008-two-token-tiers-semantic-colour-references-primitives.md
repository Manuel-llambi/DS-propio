# ADR 0008 — Dos niveles de tokens: el color semántico referencia primitivos, y las rutas reflejan los nombres de Figma

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** tokens, figma
- **Relacionados:** [ADR 0007 — Los tokens se escriben como JSON DTCG 2025.10, un archivo por colección](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md), [ADR 0021 — Los roles tipográficos son tokens compuestos `typography`](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)

## Contexto

`packages/tokens/README.md` listaba los niveles y la nomenclatura como abiertos. Ambos se resolvieron
en la práctica el 2026-11-14, cuando el conjunto de tokens se exploró en el lienzo de Figma, se
convirtió en variables y luego se escribió en `packages/tokens/tokens/`:

Lo que contienen los archivos, medido el 2026-12-03:

- Seis escalas de color de 12 pasos (`primary`, `secondary`, `red`, `yellow`, `green`, `neutral`),
  de `50` (el más claro) a `1100` (el más oscuro), más blanco y negro. Según la descripción de
  `color-primitives.tokens.json`, dos pasos son los colores de marca con su valor exacto:
  `primary.700` (`#38618c`) y `secondary.100` (`#dbe9ee`). Los anclajes que citaba la primera
  versión de este registro, `#0A66A3` (`blue.800`) y `#E4405F` (`rose.600`), ya no existen en los
  primitivos: ningún paso tiene esos valores, y no hay escalas `blue` ni `rose`. Los demás pasos se
  calcularon en OKLCH y los eligió el agente que hizo el trabajo; no se midieron a partir de un
  diseño existente.
- **Actualizado el 2026-12-08.** El responsable reemplazó todos los valores primitivos con una
  paleta propia y sumó siete escalas (`tertiary`, `pine`, `cherry`, `brick`, `soil`, `wood`,
  `steel`): trece escalas de 12 pasos, 158 tokens. La paleta de referencia numera sus dos últimos
  pasos 950 y 1000; se guardaron como `1000` y `1100` para no romper ninguna referencia. Los
  anclajes `#38618c` y `#dbe9ee` ya no existen: `primary` es ahora una escala naranja
  (`primary.500` = `#ff8a2b`) y `secondary` una verde (`secondary.600` = `#5fae5c`). Los roles
  semánticos no se tocaron, así que siguen apuntando a los mismos pasos, que ahora tienen otros
  valores; reasignarlos es un cambio aparte. El mismo día, a pedido del responsable, el primero:
  en el tema claro `color.brand.default` pasó de `primary.700` a `primary.500` (`#ff8a2b`).
  Después, al estilar Button según una referencia del responsable, también en el tema claro:
  `color.brand.on` pasó de blanco a `neutral.1000` (`#2b2520`, el texto de la referencia; 6.43:1
  sobre `primary.500`), `color.brand.subtle` de `primary.50` a `primary.100` (el paso más cercano al
  `#ffe3c7` de la referencia) y `color.brand.subtle-hover` de `primary.100` a `primary.200`.
  Con el texto oscuro, `brand.hover` (`primary.800`) y `brand.active` (`primary.900`) daban 2.21:1
  y 1.46:1, así que, a pedido del responsable, los estados se aclaran en vez de oscurecerse:
  `brand.hover` es `primary.400` (7.55:1) y `brand.active` es `primary.300` (9.37:1).
- 51 roles de color en dos temas, cada uno una referencia a un paso de una escala, salvo
  `color.bg.backdrop`.
- Trece colecciones no cromáticas (spacing, size, border width, radius, opacity, font family, font
  size, line height, font weight, duration, z-index, breakpoint, shadow), cuyos valores también se
  propusieron, no se midieron. El 2026-12-04 se sumó una decimocuarta, panel width (`xs` 360,
  `sm` 400, `md` 560), aprobada por el responsable al estilar Dialog y Drawer: es la primera colección cuyos valores se
  midieron en un diseño.

Contraste (WCAG 2, luminancia relativa), recalculado el 2026-12-08 a partir de los hex de los
archivos: blanco sobre `secondary.100` (`#ddf5db`) es 1.16:1, muy por debajo del mínimo de 4.5:1
para texto; `primary.700` (`#b65b01`) contra `neutral.1100` (`#1a1511`), el paso más oscuro, es
3.87:1. Blanco sobre `primary.500` (`#ff8a2b`), el naranja de la paleta nueva, es 2.35:1, y
`neutral.1100` sobre ese mismo naranja es 7.70:1. Las cifras de las consecuencias de más abajo son
de la paleta anterior al 2026-12-08 y se recalculan al reasignar los roles semánticos.

La nomenclatura de estos tokens se etiquetó como provisional en cada paso. Este registro indica lo
que hacen los archivos actualmente, para que cambiarlo sea una edición visible y no una desviación.

## Decisión

1. Hay dos niveles. Los **primitivos** contienen valores crudos. Los tokens **semánticos** contienen
   una referencia a un primitivo y nombran un rol.
2. Solo el color tiene un nivel semántico. Todas las demás escalas son solo primitivas, y el nombre
   de su token es su valor (`spacing.16`, `duration.200`). Las excepciones son `radius.full` y las
   colecciones que se nombran por rol: font family (`sans`, `mono`), z-index, breakpoint, shadow y
   panel width (`panel-width.xs`, `panel-width.sm`, `panel-width.md`). Una colección por rol nombra un uso que pueden
   compartir varios componentes (el ancho de un panel flotante), nunca un componente: eso sería el
   nivel de componente que excluye la regla 6.
3. El valor de un token semántico es una referencia a un primitivo en cada tema. La excepción es un
   color que necesita alfa, que es un valor crudo porque una referencia no puede llevar alfa
   (`color.bg.backdrop`).
4. Una ruta de token es el grupo raíz de la colección seguido del nombre de la variable de Figma, en
   minúsculas, con `/` como separador de ruta. Ambas colecciones de color comparten el grupo raíz
   `color`; el grupo raíz de cada una de las demás colecciones es su propio nombre en kebab-case.
5. Los temas cambian a qué primitivo apunta un rol. Nunca cambian un primitivo.
6. No hay un nivel de componente.

## Contrato

| Aspecto                             | Ubicación                                                 |
| ----------------------------------- | --------------------------------------------------------- |
| Color primitivo                     | `packages/tokens/tokens/color-primitives.tokens.json`     |
| Roles de color, por tema            | `packages/tokens/tokens/color-semantic.light.tokens.json` |
|                                     | `packages/tokens/tokens/color-semantic.dark.tokens.json`  |
| La regla de nombres, según medición | `.figma/manifest.json`                                    |
| Aplicación                          | Ninguna.                                                  |

## Consecuencias

**Positivas**

- Un tema es una reasignación de 51 referencias, sin ningún valor duplicado entre claro y oscuro.
- Una ruta de token se puede derivar mecánicamente de un nombre de variable de Figma, y a la
  inversa.

**Negativas / compromisos**

- El color primitivo y el semántico comparten el espacio de nombres `color`, así que una escala y un
  grupo de roles nunca pueden tener el mismo nombre, y una ruta por sí sola no indica en qué nivel
  está un token.
- Los tokens numéricos se nombran por su valor. Cambiar `spacing.16` a 18 haría falso el nombre, así
  que un cambio de valor es un renombrado, y no existe nada semántico (`spacing.control-gap`) que lo
  absorba.
- Los nombres de escala y de rol suponen que `primary` es el color de marca principal y `secondary`
  el segundo (`brand`, `brand-secondary`). Eso se supuso; el responsable no lo indicó.
- En el tema claro, `color.brand-secondary.default` es `secondary.100` (`#dbe9ee`), un fondo tan
  claro que el blanco sobre él da 1.24:1; por eso su `on` no es blanco sino `secondary.1000`
  (`#1c292d`), que da 12.03:1 y sí alcanza el mínimo para texto. Blanco sobre `color.brand.default`
  (`primary.700`) es 6.45:1.
- En el tema oscuro `primary.700` no se usa, porque sobre la página oscura (`color.bg.default`,
  `neutral.1100`) es 2.71:1; `color.brand.default` es `primary.400` (`#87b0dd`), 7.72:1 sobre la
  página. `secondary.100`, en cambio, sí se usa con su valor exacto, como
  `color.brand-secondary.on` sobre `secondary.900` (`#2a393f`): 9.63:1.
- El tema oscuro supone texto oscuro (`neutral.1100`) sobre las superficies rellenas de brand,
  success, warning y danger, mientras que el tema claro supone blanco salvo en warning y
  brand-secondary, que llevan texto oscuro. Cada grupo de rol tiene ahora su token `on`, así que la
  suposición está en un token y no solo en una descripción.
- **Fallo silencioso:** nada verifica la regla 3 ni la regla 5. Un token semántico con un hex crudo,
  o un primitivo editado para arreglar un tema, es DTCG válido y pasa todos los gates.
