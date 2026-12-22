# ADR 0009 — Los tokens se compilan en una sola stylesheet de custom properties, y el tema es un atributo en el elemento raíz

- **Status:** Accepted
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** tokens, components, packaging
- **Relacionados:** [ADR 0004 — Los estilos de los componentes se escriben como CSS Modules](./0004-component-styles-are-written-as-css-modules.md), [ADR 0007 — Los tokens se escriben como JSON DTCG 2025.10, un archivo por colección](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md), [ADR 0008 — Dos niveles de tokens: el color semántico referencia primitivos](./0008-two-token-tiers-semantic-colour-references-primitives.md), [ADR 0013 — Los tokens también se compilan en un paquete Dart, generado y versionado, que solo alimenta componentes de UI](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md), [ADR 0021 — Los roles tipográficos son tokens compuestos `typography`](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)

## Contexto

El 2026-11-14 el responsable pidió que cuatro componentes (Button, Switch, Input, Combobox) se
estilizaran con los tokens existentes. Tres registros habían dejado abierto el camino entre un token
y una stylesheet:

- [ADR 0004](./0004-component-styles-are-written-as-css-modules.md), regla 3: "Cómo una stylesheet
  lee los tokens no se decide aquí."
- [ADR 0007](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md): "No hay build", y
  si la salida usa `px` o `rem` "queda para la decisión sobre el build".
- `packages/tokens/README.md` listaba las herramientas de build y las salidas como no decididas.

Lo que es cierto hoy:

- Medido el 2026-12-03: la fuente son 16 archivos DTCG y un documento de resolver que declara un set
  (`base`) y un modifier (`theme`, contextos `light` y `dark`, por defecto `light`): 178 tokens en el
  set y 51 colores semánticos por tema.
- `/ds.config.json` ya fija el prefijo de las custom properties (`tokenPrefix`) y el prefijo de los
  atributos data (`dataPrefix`).
- Base UI renderiza un popup en un portal dentro de `<body>`. Medido en la app de vista previa: con
  el atributo de tema en un contenedor alrededor de la story, el popup del Combobox se renderizó en
  el tema por defecto mientras que el campo se renderizó en el oscuro.

La restricción: los componentes no se pueden estilizar con tokens hasta que algo convierta el JSON
en algo que una stylesheet pueda leer, y el pedido no solicitaba diseñar un pipeline de tokens. Este
registro indica la forma que debe tener ese build, para que cambiarla sea una edición visible.

**Estado de la implementación (2026-12-03): el build existe y está en CI.** Es un script propio en
Node, sin dependencias, en la carpeta `scripts/` de `@ds/tokens`; `pnpm build` lo ejecuta, y el job
`verify` de CI ejecuta `pnpm build` y `pnpm test`, así que las reglas 1 a 5 y la 8 están mecanizadas
y aplicadas. La regla 6 se sigue en la app de vista previa, que importa `tokens.css` y pone el
atributo de tema en el elemento raíz, y la regla 7 en la primera stylesheet de componente
(`Button`); nada verifica ninguna de las dos. Por eso el registro pasa a **Accepted** por su parte
mecanizada, y el contrato indica lo que falta.

## Decisión

1. `@ds/tokens` compila un archivo, `build/tokens.css`, exportado bajo el subpath `tokens.css` del
   paquete. Contiene custom properties de CSS y nada más.
2. Una ruta de token se convierte en `--<tokenPrefix>-<path joined with ->`: `color.bg.page` es
   `--ds-color-bg-page`, `spacing.16` es `--ds-spacing-16`.
3. Una referencia se emite como referencia. `{color.primary.700}` se convierte en
   `var(--ds-color-primary-700)`; el build nunca resuelve un token semántico a un literal.
4. Los valores se emiten tal como se escribieron: dimensiones en `px`, duraciones en `ms`, números
   sin unidad, colores en hex, y un color con alfa como `rgb(r g b / a)`.
5. Cada token de los sets del resolver se declara en `:root`. Cada contexto de un modifier se declara
   en `[data-<dataPrefix>-<modifier>='<context>']`, y el contexto por defecto también en `:root`. Por
   lo tanto, el tema es `data-ds-theme='light' | 'dark'`.
6. El atributo de tema va en el elemento raíz. Un atributo en un subárbol no alcanza a las partes
   renderizadas en un portal.
7. Una stylesheet de componente lee los tokens mediante `var(--<tokenPrefix>-…)` y no contiene ningún
   otro color, tamaño, radio, tamaño de fuente, peso ni duración. Las palabras clave, `0`, `100%` y
   las variables de layout propias de Base UI (`--anchor-width`, `--available-height`) no son
   valores de token.
8. El build falla, con un código de salida distinto de cero, ante una referencia a un token no
   declarado, ante dos contextos de un mismo modifier que declaran rutas distintas, ante una forma de
   valor que no sabe imprimir, y ante dos rutas que imprimirían el mismo nombre de propiedad.

## Contrato

| Aspecto                                   | Ubicación                                                                                                                                                                        |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El build                                  | [`packages/tokens/scripts/build.mjs`](../../packages/tokens/scripts/build.mjs), ejecutado por `pnpm build`                                                                       |
| La salida y su exportación                | `packages/tokens/build/tokens.css` (generada, ignorada por git), exportada bajo el subpath `tokens.css` en `packages/tokens/package.json`                                        |
| Formas de valor que este registro no fija | [`packages/tokens/README.md`](../../packages/tokens/README.md#the-build): `fontFamily`, `fontWeight`, `number` y `shadow`                                                        |
| Aplicación de la regla 8                  | El build termina con código distinto de cero; `pnpm build` corre en el job `verify` de CI. Pruebas: [`tests/tokens-build.test.mjs`](../../tests/tokens-build.test.mjs)           |
| Dónde se carga la stylesheet              | La app de vista previa: [`apps/storybook/.storybook/preview.ts`](../../apps/storybook/.storybook/preview.ts) la importa y pone el atributo de tema en el elemento raíz (regla 6) |
| Las primeras stylesheets que la siguen    | [`packages/react/src/button/Button.module.css`](../../packages/react/src/button/Button.module.css)                                                                               |
| Aplicación de la regla 7                  | Ninguna.                                                                                                                                                                         |

## Consecuencias

**Positivas**

- Los componentes se pueden estilizar con tokens, y un cambio de tema es un solo atributo.
- La regla 8 cierra dos de los fallos silenciosos que nombra el ADR 0007: una referencia rota y un
  archivo de modo al que le falta una ruta hacen fallar `pnpm build`, y con él `pnpm verify` y CI.
- La stylesheet mantiene visibles los dos niveles, así que el inspector de un navegador muestra a qué
  primitivo apunta un rol.

**Negativas / compromisos**

- Los 74 colores primitivos se publican a cada consumidor de la stylesheet. Nada impide que una
  stylesheet lea `--ds-color-primary-700` directamente y eluda el tema.
- La salida en `px` no respeta la preferencia de tamaño de fuente del usuario. Pasar a `rem` es un
  cambio a la regla 4.
- El tema no sigue `prefers-color-scheme`. Un consumidor establece el atributo.
- Fuera de la vista previa, nada carga `tokens.css` por un consumidor: quien use `@ds/react` tiene
  que importarla, y nada se lo indica todavía.
- La regla 8 obliga a que el build sepa imprimir cada forma de valor presente: hoy eso incluye
  `shadow` (`shadow.tokens.json`) y `fontFamily`, además de las formas simples. Una forma nueva
  exige cambiar el script.
- El script propio es código a mantener: cada tipo DTCG nuevo, o una forma del resolver que no
  entiende, hace fallar el build hasta que alguien lo extienda.
- El scope del paquete y los prefijos están escritos literalmente en las stylesheets de los
  componentes (`--ds-…`). El codemod de branding (`pnpm init-ds`) reescribe los archivos `.css`; un
  formato de stylesheet que no recorra quedaría sin actualizar.
- **Fallo silencioso:** nada aplica la regla 7. Un hex o un valor en píxeles literal en un CSS Module
  pasa todos los gates. Lo mismo ocurre con `var()` de una propiedad que el build no emite: el
  navegador descarta la declaración y la parte se renderiza con el valor heredado o inicial.

## Alternativas consideradas

**Style Dictionary u otra herramienta de build publicada**: la opción habitual. No se adoptó aquí
porque elegir una herramienta es una decisión mayor de la que pedía el pedido, y ninguna herramienta
ha leído nunca el documento del resolver. Al implementarlo, el responsable eligió un script propio
sin dependencias nuevas.

**Resolver los tokens semánticos a literales por tema**: una salida más pequeña. Se descartó porque
borra la estructura de referencias que define el ADR 0008, y hace que un rol sea indistinguible de un
valor crudo.

**Una clase en la raíz (`.dark`) en lugar de un atributo data**: equivalente. Se eligió el atributo
porque `dataPrefix` ya da espacio de nombres a los atributos que agrega el sistema.
