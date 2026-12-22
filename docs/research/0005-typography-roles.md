# Roles tipográficos: qué tokens de texto hay, qué roles usa la app y qué puede construir el pipeline

- **Fecha:** 2026-12-22
- **Fuente:** los tokens de
  [`font-size.tokens.json`](../../packages/tokens/tokens/font-size.tokens.json),
  [`line-height.tokens.json`](../../packages/tokens/tokens/line-height.tokens.json),
  [`font-weight.tokens.json`](../../packages/tokens/tokens/font-weight.tokens.json) y
  [`font-family.tokens.json`](../../packages/tokens/tokens/font-family.tokens.json); los serializadores
  por `$type` de [`packages/tokens/scripts/resolve.mjs`](../../packages/tokens/scripts/resolve.mjs)
  (CSS) y [`packages/tokens/scripts/build.mjs`](../../packages/tokens/scripts/build.mjs) (Dart); el
  registro de diseño [`docs/design/typography.md`](../design/typography.md); los estilos de texto
  locales del archivo de Figma `XsHRYuRuzQOj7FaXZ8KbIc`; la tabla «Tipografía» de
  `Ciudad de habitos/context/design-system.md` (fuera de este repositorio); el informe de pantalla
  `home / Drawer desplegado` (Figma, nodo `122:2308`), filas 9, 13 y 17.
- **Método:** lectura directa de los archivos de tokens y de los dos scripts de build; consulta de
  `figma.getLocalTextStylesAsync()` por el puente de Figma; lectura de la tabla de la app. Lo que el
  responsable decidió en conversación el 2026-12-22 se marca como tal. **No cubierto:** no se midió
  la escala contra una razón (OQ1 de `typography.md`); no se recorrió cada componente de
  `@ds/react` para listar el texto que fija por dentro; los tamaños de las filas 9, 13 y 17 en la
  captura son lecturas a ojo, no muestreadas.

## Qué hay (medido)

**Tokens primitivos de texto.**

- `font-size`: `12`, `14`, `16`, `18`, `20`, `24`, `30`, `36`, `48`, `60`.
- `line-height`: `16`, `20`, `24`, `28`, `32`, `36`, `44`, `56`, `72`.
- `font-weight`: `400`, `500`, `600`, `700`.
- `font-family`: `sans` (Nunito) y `mono` (Roboto Mono), cada una con su genérica de respaldo.

**No hay roles.** Ningún token combina tamaño, alto de línea y peso bajo un nombre de uso.
`docs/design/typography.md` lo registra como OQ2: «Which size each job gets… Nothing carries that
mapping, because no text component exists here». Sus principios DR4 y DR8 (caja y tracking por rol)
figuran como «Nothing yet».

**Figma no tiene estilos de texto.** `getLocalTextStylesAsync()` devuelve una lista vacía.

**El pipeline no imprime tipos compuestos de texto.** Los serializadores de CSS (`resolve.mjs`) y de
Dart (`build.mjs`) aceptan `color`, `dimension`, `duration`, `number`, `fontWeight`, `fontFamily` y
`shadow`. Un token de `$type` `typography` falla la validación con «has $type "typography", which
this build cannot print». `shadow` es el único compuesto que ya se construye, y acepta referencias en
sus campos.

**La app arma sus propios roles.** La tabla «Tipografía» de Ciudad de hábitos define diez roles con
primitivos del DS:

| Rol de la app                        | Tamaño / alto / peso |
| ------------------------------------ | -------------------- |
| Título del mapa                      | 24 / 32 / 700        |
| Título de ventana inferior           | 20 / 28 / 700        |
| Título de tarjeta y nombre de hábito | 18 / 24 / 700        |
| Título de la tarjeta de parcela      | 16 / 24 / 700        |
| Botón                                | 16 / 24 / 700        |
| Cuerpo                               | 14 / 20 / 400        |
| Etiqueta                             | 14 / 20 / 700        |
| Porcentaje de progreso               | 14 / 20 / 700        |
| Texto secundario                     | 12 / 16 / 400        |
| Badge de etapa                       | 12 / 16 / 700        |

Son ocho combinaciones distintas; todas usan `font-family.sans`. Varias filas citan el componente del
DS que ya fija ese texto por dentro (`Drawer.Title`, `Field.Label`, `Button` `lg`).

**Lo que decidió el responsable** (2026-12-22, en conversación): los roles tipográficos serán
tokens, sin un componente `Text`.

## Qué parece significar (inferido)

- **Inferencia:** las filas 9, 13 y 17 del informe de pantalla no piden un componente: piden saber qué
  combinación de tokens usar. Un token de rol las resuelve.
- **Inferencia:** los roles no necesitan valores nuevos. Las ocho combinaciones de la app son alias de
  primitivos existentes.
- **Inferencia:** hay dos formas de escribir un rol en DTCG. Un token de `$type` `typography` con los
  campos `fontFamily`, `fontSize`, `lineHeight` y `fontWeight` es el formato estándar, y obliga a
  enseñarle el tipo a los dos builds. Un grupo por rol con un token por propiedad (alias de tipo ya
  soportado) no toca el build, pero el rol deja de ser una unidad.
- **Inferencia:** en CSS un token compuesto no cabe en una sola custom property útil salvo como
  `font` abreviado; en Dart sí cabe como un `TextStyle`. Los dos lados no tienen por qué emitir la
  misma forma.
- **Inferencia:** los colores de la tabla de la app (`text.default`, `text.muted`) no forman parte del
  rol en DTCG: `typography` no tiene campo de color.
- **Inferencia:** «Botón» y «Etiqueta» coinciden con texto que ya fijan componentes del DS. Si los
  roles existen, esos componentes podrían leerlos, o seguir con sus primitivos y divergir sin aviso.

## Problemas encontrados

- **Un nivel nuevo de tokens.** El
  [ADR 0008](../ADR/0008-two-token-tiers-semantic-colour-references-primitives.md) define dos niveles
  solo para color. Un rol tipográfico es un nivel semántico para texto que ningún registro cubre.
- **El build tiene que aprender un tipo, o no.** Con `$type` `typography`, cambian `resolve.mjs`,
  `build.mjs`, sus tests, el contrato de estilos y el bundle del MCP. Con alias por propiedad, nada
  de eso cambia.
- **Figma necesita estilos de texto.** Las variables de Figma no tienen tipo compuesto de texto; un
  rol en Figma es un estilo de texto con sus campos ligados a variables. Hoy hay cero.
- **Los nombres de la app son del dominio.** «Título del mapa» o «Badge de etapa» no sirven como
  nombres del DS; hace falta una escala genérica.

## Preguntas abiertas

1. ¿Cómo se escribe un rol: un token `$type` `typography` (estándar, cambia el build) o un grupo con un
   alias por propiedad (sin cambios en el build)?
2. ¿Cómo se nombran los roles? Provisional: una escala por uso (`title.lg`, `title.md`, `title.sm`,
   `body.md`, `label.md`, `caption.md`…).
3. ¿Qué roles entran en el primer PR: las ocho combinaciones de la app, o solo las que piden las filas
   9, 13 y 17?
4. ¿Los componentes del DS que fijan texto por dentro (`Button`, `Field.Label`, `Drawer.Title`…) pasan
   a leer los roles, en este trabajo o en otro?
5. ¿Los roles se publican en Figma como estilos de texto ligados a variables?
