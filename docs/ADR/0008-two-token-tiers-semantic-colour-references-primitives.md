# ADR 0008 — Dos niveles de tokens: el color semántico referencia primitivos, y las rutas reflejan los nombres de Figma

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** tokens, figma
- **Relacionados:** [ADR 0007 — Los tokens se escriben como JSON DTCG 2025.10, un archivo por colección](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md)

## Contexto

`packages/tokens/README.md` listaba los niveles y la nomenclatura como abiertos. Ambos se resolvieron
en la práctica el 2026-11-14, cuando el conjunto de tokens se exploró en el lienzo de Figma, se
convirtió en variables y luego se escribió en `packages/tokens/tokens/`:

- Seis escalas de color de 12 pasos, de `100` (el más claro) a `1200` (el más oscuro), más blanco y
  negro. Dos escalas están ancladas en los colores de marca con su valor exacto: `#0A66A3` es
  `blue.800` y `#E4405F` es `rose.600`. Los demás pasos, y las escalas verde, amarilla, roja y
  neutra, se calcularon en OKLCH y los eligió el agente que hizo el trabajo; no se midieron a partir
  de un diseño existente.
- 42 roles de color en dos temas, cada uno una referencia a un paso de una escala.
- Nueve escalas numéricas (spacing, size, border width, radius, opacity, font size, line height,
  font weight, duration), cuyos valores también se propusieron, no se midieron.

Contraste medido (WCAG 2) para las decisiones que dependen de él: blanco sobre `rose.600` es 4.04:1,
por debajo del mínimo de 4.5:1 para texto; `blue.800` contra `neutral.1200` es 2.96:1.

La nomenclatura de estos tokens se etiquetó como provisional en cada paso. Este registro indica lo
que hacen los archivos actualmente, para que cambiarlo sea una edición visible y no una desviación.

## Decisión

1. Hay dos niveles. Los **primitivos** contienen valores crudos. Los tokens **semánticos** contienen
   una referencia a un primitivo y nombran un rol.
2. Solo el color tiene un nivel semántico. Todas las demás escalas son solo primitivas, y el nombre
   de su token es su valor (`spacing.16`, `duration.200`), con `radius.full` como única excepción.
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

- Un tema es una reasignación de 42 referencias, sin ningún valor duplicado entre claro y oscuro.
- Una ruta de token se puede derivar mecánicamente de un nombre de variable de Figma, y a la
  inversa.

**Negativas / compromisos**

- El color primitivo y el semántico comparten el espacio de nombres `color`, así que una escala y un
  grupo de roles nunca pueden tener el mismo nombre, y una ruta por sí sola no indica en qué nivel
  está un token.
- Los tokens numéricos se nombran por su valor. Cambiar `spacing.16` a 18 haría falso el nombre, así
  que un cambio de valor es un renombrado, y no existe nada semántico (`spacing.control-gap`) que lo
  absorba.
- Los nombres de rol suponen que el azul es el color de marca principal y el rosa el segundo
  (`accent`, `accent2`). Eso se supuso; el responsable no lo indicó.
- En el tema claro, `color.accent2.on` (blanco) sobre `color.accent2.default` (`rose.600`) es 4.04:1
  y no alcanza el mínimo para texto. En el tema oscuro ninguno de los colores de marca se usa con su
  valor exacto, porque `blue.800` sobre la página oscura es 2.96:1.
- El tema oscuro supone texto oscuro sobre superficies rellenas de accent, success y danger, mientras
  que el tema claro supone blanco. Solo los grupos de accent tienen un token `on`; success, warning y
  danger no, así que esa suposición está escrita en las descripciones y no en un token.
- **Fallo silencioso:** nada verifica la regla 3 ni la regla 5. Un token semántico con un hex crudo,
  o un primitivo editado para arreglar un tema, es DTCG válido y pasa todos los gates.
