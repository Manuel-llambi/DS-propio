# ADR 0007 — Los tokens se escriben como JSON DTCG 2025.10, un archivo por colección

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** tokens, packaging, figma
- **Relacionados:** [ADR 0008 — Dos niveles de tokens: el color semántico referencia primitivos](./0008-two-token-tiers-semantic-colour-references-primitives.md), [ADR 0021 — Los roles tipográficos son tokens compuestos `typography`](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)

## Contexto

`packages/tokens/README.md` listaba el formato de autoría como la primera pregunta abierta del
sistema de tokens, y "modos y temas" como la cuarta.

Lo que existía cuando se tomó esta decisión, el 2026-11-14:

- El archivo de Figma vinculado contenía variables locales creadas ese mismo día, como exploración,
  antes de que existiera ningún token en el código.
- Medido el 2026-12-03 sobre el archivo de Figma vinculado hoy (`.figma/manifest.json`), leyendo
  cada variable local mediante la API de plugins: 223 variables en 14 colecciones. Primitives (74),
  Color semantic (51, modos Light y Dark), Spacing (18), Size (15), Border width (4), Radius (9),
  Opacity (8), Font family (2), Font size (10), Line height (9), Font weight (4), Duration (6),
  Z-index (8), Breakpoint (5). Las 223 corresponden a un token en `.figma/maps/tokens.json`, sin
  diferencias de valor por modo. Las seis sombras (`shadow.xs` a `shadow.2xl`) son estilos de efecto
  en Figma, no variables. El 2026-12-04 se agregó la colección Panel width (3 variables) en el
  código y en Figma a la vez, y el mismo día `size.8`: 227 variables en 15 colecciones. El 2026-12-06 se agregaron `size.6` y
  `size.4` de la misma forma: 229.
- `.figma/schema/tokens.schema.json` ya describe el lado de código del mapa como "the DTCG tokens
  under packages/tokens/tokens/", así que la ubicación y la familia de formato estaban anticipadas
  por el andamiaje, pero no registradas en ningún lado como decisión.
- El Design Tokens Community Group publica dos módulos con fecha 2025.10: el Format Module, que
  define un archivo de tokens, y el Resolver Module, que define cómo se combinan los archivos. Leídos
  desde `https://www.designtokens.org/tr/2025.10/format/` y `/resolver/` el 2026-11-14.
- El Format Module no tiene el concepto de modo: un archivo contiene un valor por token. Por lo
  tanto, una colección con dos modos no puede ser un solo archivo sin salirse del formato.

La tensión está entre el pedido (cada colección es un archivo) y el formato (un archivo no tiene
modos).

## Decisión

1. Los tokens se escriben como JSON que sigue el DTCG Format Module 2025.10, en
   `packages/tokens/tokens/`, en archivos con nombre `<collection>.tokens.json`.
2. Hay un archivo por colección. Una colección con modos tiene un archivo por modo, con nombre
   `<collection>.<mode>.tokens.json`, y cada archivo de modo declara el mismo conjunto de rutas de
   token.
3. Cómo se combinan los archivos se declara en un único documento DTCG Resolver Module 2025.10,
   `tokens.resolver.json`: los archivos de un solo modo forman un set, y cada eje de modo es un
   modifier.
4. Los valores usan los tipos y las formas propias del formato: `color` como objeto sRGB con
   `components` y `hex`, `dimension` y `duration` como `{ value, unit }`, `number`, `fontWeight`.
   `$type` se establece una vez en el grupo raíz de cada archivo.
5. Estos archivos son la fuente canónica de los valores de token. Un valor que difiere en Figma es
   una desviación en Figma.
6. Un tipo de token que el formato define pero que las variables de Figma no pueden contener
   (`shadow`, `cubicBezier`) igualmente pertenece a estos archivos; no tener una variable de Figma
   no es motivo para dejar un token fuera de la fuente. `shadow.tokens.json` ya sigue esta regla.

## Contrato

| Aspecto                            | Ubicación                                     |
| ---------------------------------- | --------------------------------------------- |
| Los archivos de tokens             | `packages/tokens/tokens/`                     |
| Cómo se combinan, y el eje de tema | `packages/tokens/tokens/tokens.resolver.json` |
| De colección a archivo             | `.figma/manifest.json`                        |
| De variable a ruta de token        | `.figma/maps/tokens.json`                     |
| Aplicación                         | `pnpm verify:figma`: solo el mapa             |

Nada valida los archivos de tokens en sí. El 2026-11-14 se verificaron una vez con un script
descartable y **no** se validaron contra el JSON Schema publicado, que no compilaba en el validador
que usa este repositorio. El 2026-12-03 se repitió la comprobación descartable: cada referencia se
resuelve en ambos temas y existen las 223 rutas del mapa.

## Consecuencias

**Positivas**

- Los archivos están en un formato de intercambio publicado, así que más adelante se puede elegir
  una herramienta de build o un importador de Figma sin reescribir la fuente.
- Una colección se corresponde con un archivo por su nombre, así que la correspondencia con Figma no
  necesita ninguna consulta más allá del manifiesto.
- El eje de tema se declara con el mecanismo propio del formato y no con una extensión privada.

**Negativas / compromisos**

- "Un archivo por colección" no se cumple para una colección con modos: Color semantic son dos
  archivos. Agregar un modo agrega un archivo, y agregar un token implica editar cada archivo de
  modo.
- Dieciséis archivos pequeños y un resolver, donde un único archivo sería más fácil de leer completo.
- No hay build. Nada convierte estos archivos en custom properties de CSS ni en constantes tipadas,
  así que ningún componente puede consumir un token todavía, y ninguna herramienta ha leído nunca el
  documento del resolver.
- Las dimensiones se escriben en `px` porque es lo que contienen las variables de Figma. Si la
  salida usa `rem` queda para la decisión sobre el build.
- **Fallo silencioso:** sin un gate de validación, un valor mal formado, una referencia a un token
  que no existe o un archivo de modo al que le falta una ruta pasan `pnpm verify`. Lo mismo ocurre
  con un valor cambiado en Figma y no aquí, o a la inversa: el mapa registra correspondencia, no
  igualdad.

## Alternativas consideradas

**Un archivo por colección con el segundo modo en `$extensions`**: mantiene literalmente la regla de
un archivo. Se descartó porque los valores oscuros vivirían en una forma privada que ninguna
herramienta DTCG lee.

**Un único archivo por nivel**: menos archivos. Se descartó porque el pedido era un archivo por
colección, y porque la coincidencia entre archivo y colección es lo que hace trivial el mapa de
Figma.
