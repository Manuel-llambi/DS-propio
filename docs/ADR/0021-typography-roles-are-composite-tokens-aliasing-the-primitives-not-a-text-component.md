# ADR 0021 — Los roles tipográficos son tokens compuestos `typography` que nombran combinaciones de primitivos existentes, sin un componente `Text`

- **Status:** Draft
- **Fecha:** 2026-12-22
- **Responsables:** Manuel Aguilar
- **Etiquetas:** tokens, figma
- **Relacionados:** [ADR 0007 — Los tokens se escriben como DTCG JSON, un archivo por colección](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md), [ADR 0008 — Dos niveles de tokens: el color semántico referencia primitivos](./0008-two-token-tiers-semantic-colour-references-primitives.md), [ADR 0009 — Los tokens se construyen a una hoja de custom properties](./0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md), [ADR 0013 — Los tokens también se construyen a un paquete Dart](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md)

## Contexto

La evidencia está en el informe [0005 — Roles tipográficos](../research/0005-typography-roles.md). Lo
que obliga a decidir es esto:

- El sistema tiene primitivos de texto (`font-size`, `line-height`, `font-weight`, `font-family`) pero
  ningún rol: nada dice qué combinación corresponde a un título o a un cuerpo.
  [`docs/design/typography.md`](../design/typography.md) lo registra como OQ2.
- El informe de pantalla `home / Drawer desplegado` (Figma, nodo `122:2308`) marca como 🔴 Falta el
  encabezado de sección, el título y subtítulo, y el texto meta (filas 9, 13 y 17).
- Ciudad de hábitos arma sus propios roles con esos primitivos: diez roles, ocho combinaciones
  distintas, todas alias de valores existentes.
- Ni el build de CSS (`resolve.mjs`) ni el de Dart (`build.mjs`) imprimen un token de `$type`
  `typography`; `shadow` es el único compuesto que construyen.
- Figma no tiene estilos de texto.
- El [ADR 0008](./0008-two-token-tiers-semantic-colour-references-primitives.md) define dos niveles de
  tokens solo para color; un nivel semántico para texto no lo cubre ningún registro.

El responsable decidió el 2026-12-22 tokens de rol sin componente, el tipo compuesto, los nombres,
los ocho roles, la forma de emitirlos, que los componentes se migren en otro trabajo y que haya
estilos de texto en Figma.

## Decisión

1. Los roles tipográficos son tokens de `$type` `typography` (DTCG), con los campos `fontFamily`,
   `fontSize`, `lineHeight` y `fontWeight`. No hay un componente `Text`.
2. Un rol nunca tiene un valor propio: cada campo es un alias de un primitivo existente. Un rol que
   necesite un valor que no existe espera a que ese primitivo se apruebe en su propio PR
   ([ADR 0007](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md)).
3. Un rol no lleva color: el color del texto sigue siendo un token `color.text.*` aparte.
4. Los roles se nombran `typography.<uso>.<tamaño>`, con tres usos: `title` (jerarquía), `body`
   (lectura) y `label` (texto corto y destacado de controles y datos). El tamaño es un sufijo
   (`xs`, `sm`, `md`, `lg`), como en `Button`. Un rol nuevo sigue este esquema y necesita la
   aprobación del responsable.
5. Los roles iniciales son ocho, todos con `font-family.sans`:

   | Rol                   | Tamaño / alto de línea / peso |
   | --------------------- | ----------------------------- |
   | `typography.title.lg` | 24 / 32 / 700                 |
   | `typography.title.md` | 20 / 28 / 700                 |
   | `typography.title.sm` | 18 / 24 / 700                 |
   | `typography.title.xs` | 16 / 24 / 700                 |
   | `typography.body.md`  | 14 / 20 / 400                 |
   | `typography.body.sm`  | 12 / 16 / 400                 |
   | `typography.label.md` | 14 / 20 / 700                 |
   | `typography.label.sm` | 12 / 16 / 700                 |

6. En CSS, cada rol se emite como cuatro custom properties, una por campo
   (`--ds-typography-title-md-font-family`, `-font-size`, `-line-height`, `-font-weight`), cada una
   con `var()` al primitivo. No se emite el atajo `font`, que también restablece `font-style`,
   `font-variant` y otras propiedades.
7. En Dart, cada rol se emite como un `TextStyle` en `DsTypography` (`DsTypography.titleMd`,
   `DsTypography.bodySm`…), construido con las constantes de los primitivos.
8. Los builds de CSS y de Dart aprenden el tipo `typography` en el PR de tokens; un rol con un campo
   que falte o que no sea alias hace fallar el build.
9. Los componentes del sistema que hoy fijan texto con primitivos no cambian por esta decisión.
   Migrarlos a los roles es otro trabajo, con su propia revisión.
10. En Figma, cada rol es un estilo de texto (`typography/title/md`…) con sus campos ligados a las
    variables de los primitivos. Se crean después del merge del PR de tokens, como toda
    sincronización.

## Contrato

| Aspecto                               | Dónde                                                                                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La evidencia                          | [`docs/research/0005-typography-roles.md`](../research/0005-typography-roles.md)                                                                          |
| Los roles                             | [`packages/tokens/tokens/typography.tokens.json`](../../packages/tokens/tokens/typography.tokens.json)                                                    |
| La salida CSS (regla 6)               | [`packages/tokens/scripts/resolve.mjs`](../../packages/tokens/scripts/resolve.mjs), [`build.mjs`](../../packages/tokens/scripts/build.mjs) y `tokens.css` |
| La salida Dart (regla 7)              | [`packages/tokens/scripts/build.mjs`](../../packages/tokens/scripts/build.mjs) y `packages/tokens_dart`                                                   |
| Los tests de los dos builds (regla 8) | [`tests/tokens-resolve.test.mjs`](../../tests/tokens-resolve.test.mjs) y [`tests/tokens-build.test.mjs`](../../tests/tokens-build.test.mjs)               |
| El paquete Dart al día                | `pnpm tokens-dart:check`                                                                                                                                  |
| Los estilos de texto de Figma         | Figma, estilos `typography/*`, cuando existan                                                                                                             |

## Consecuencias

**Positivas**

- Las filas 9, 13 y 17 del informe de pantalla se resuelven sin un componente nuevo.
- La app deja de inventar sus roles: su `TextTheme` puede leer `DsTypography` directamente.
- Cambiar un primitivo cambia todos los roles que lo usan, en CSS, Dart y Figma.
- Responde la OQ2 de `typography.md`.

**Negativas / compromisos**

- **Coste:** los dos builds aprenden un tipo nuevo, con sus tests, y el bundle del MCP crece.
- **Coste:** es un tercer nivel de tokens fuera del ADR 0008: un nivel semántico para texto.
- **Lo que cierra:** un componente `Text` que imponga los roles. Usar un rol es voluntario; nada impide
  escribir 18/24/700 a mano.
- **Fallo silencioso:** los componentes que fijan texto con primitivos (regla 9) y los roles pueden
  divergir. `Button` `lg` y `title.xs` coinciden hoy en 16/24/700; si cambia uno, nada avisa.
- **Fallo silencioso:** en CSS, un consumidor puede tomar `font-size` de un rol y `line-height` de
  otro. Las cuatro propiedades separadas no impiden mezclar roles.
- **Fallo silencioso:** los estilos de texto de Figma son a mano después del merge; si alguien edita
  un estilo en Figma, nada lo compara con el código hasta que corre la paridad, que hoy solo mira
  variables.

## Alternativas consideradas

**Un componente `Text`** (`<Text variant="title">`). Impondría los roles. El responsable lo descartó el
2026-12-22: necesita los roles debajo igual y agrega API que mantener; se puede sumar después.

**Un grupo por rol con un alias por propiedad**, sin tipo compuesto. No tocaría el build. El
responsable lo descartó el 2026-12-22: el rol deja de ser una unidad y en Flutter habría que rearmar el
`TextStyle` a mano.

**Solo los roles que piden las filas 9, 13 y 17.** Sería el mínimo. El responsable eligió los ocho: la
app ya los usa todos, y la mitad quedaría armada a mano.

**El atajo `font` en CSS.** Una sola propiedad por rol. No se eligió: restablece propiedades que el
rol no nombra.
