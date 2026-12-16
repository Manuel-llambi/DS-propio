# ADR 0018 — Un servidor MCP de solo lectura en `packages/mcp` sirve a los agentes los artefactos que este repositorio ya genera y verifica

- **Status:** Draft
- **Fecha:** 2026-12-15
- **Responsables:** Manuel Aguilar
- **Etiquetas:** packaging, components, tokens, governance
- **Relacionados:** [ADR 0001 — Cada capa se describe a sí misma, y el contexto se obtiene bajo demanda en lugar de imponerse](./0001-every-layer-is-self-describing.md), [ADR 0002 — Las directrices de diseño viven en `docs/design` como principios que un agente puede verificar, no como recetas que copia](./0002-design-guidelines-live-in-docs-design-as-principles-agents-can-check.md), [ADR 0006 — La superficie de props de `@ds/react` es un catálogo generado, versionado y verificado en CI](./0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md), [ADR 0009 — Los tokens se compilan en una sola stylesheet de custom properties, y el tema es un atributo en el elemento raíz](./0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)

## Contexto

Hoy, un agente que escribe UI con `@ds/react` tiene que estar dentro de este repositorio para saber
qué ofrece el sistema, y aun ahí tiene que encontrar y leer los archivos correctos. Lo que necesita ya
existe, generado y verificado en CI, pero repartido en formatos pensados para otros lectores:

- **Props.** `packages/react/prop-catalogue.json` indexa 43 módulos y 276 componentes; las props, los
  tipos, los valores por defecto y la obligatoriedad viven en un `<Name>.props.json` por módulo
  (ADR 0006).
- **Estilos.** 39 contratos `<Name>.style.json` registran qué token usa cada parte, variante y estado
  (ADR 0014). De sus valores, 944 son tokens, 254 palabras clave, 25 literales y 8 formas con nombre.
- **Tokens.** 370 tokens en archivos DTCG bajo `packages/tokens/tokens/`, con roles de color
  semánticos que referencian primitivos según el tema a través de
  `packages/tokens/tokens/tokens.resolver.json` (ADR 0007, ADR 0008). El nombre CSS de cada uno se
  deriva de `tokenPrefix` en `ds.config.json` (ADR 0009).
- **Dirección y decisiones.** Siete registros de diseño en `docs/design/` y los registros de esta
  carpeta.
- **Figma.** `.figma/maps/components.json` (41 componentes) y `.figma/maps/tokens.json` (313
  variables) vinculan el código con los nodos y las variables de Figma.

Medido el 2026-12-15, solo los archivos de props y de estilo por módulo suman 376 KB, y los ADR otros
148 KB. Cargarlos en una ventana de contexto para responder "¿qué token es el fondo del botón
primario?" no es viable, y un agente fuera de este repositorio (una app consumidora, Claude en un
navegador) no puede cargarlos en absoluto. Lo que hace en su lugar es adivinar: un valor hexadecimal,
un `16px`, una prop que no existe. Cada uno de esos errores pasa la revisión en la app consumidora,
porque nada allí conoce el design system.

El responsable tiene una plantilla funcional de servidor MCP remoto (Hono, `mcp-handler`, Zod;
Streamable HTTP en `POST /mcp`; desplegado en Vercel; OAuth solo cuando `JWT_SECRET` está definido) y
decidió el 2026-12-15 servir estos artefactos a través de ella, desde dentro de este monorepo.

La restricción: el servidor tiene que responder desde los mismos artefactos que verifica CI, para que
nunca se desvíe del código, y no debe convertirse en una segunda fuente que alguien edite, ni en un
nuevo pipeline de extracción que haya que mantener confiable por separado.

## Decisión

1. El design system se sirve a los agentes mediante un servidor MCP, un paquete del workspace en
   `packages/mcp/` llamado `<scope>/mcp` (hoy `@ds/mcp`; `pnpm init-ds` lo renombra junto con el
   resto del scope).
2. El servidor es **de solo lectura sobre artefactos que el repositorio ya genera o redacta y
   verifica**: el catálogo de props y sus archivos por módulo, los contratos de estilo, las fuentes
   DTCG de los tokens y su resolver, `ds.config.json`, `docs/design/`, `docs/ADR/`,
   `.figma/manifest.json` y `.figma/maps/`. No agrega ninguna extracción desde el código fuente. Una
   pregunta que esos artefactos no pueden responder se responde como "no registrado", nunca se
   infiere.
3. Los datos se **empaquetan** dentro del paquete en un archivo generado y **versionado en git**,
   como `prop-catalogue.json`. Lo produce un script determinista, nunca se edita a mano, y su
   variante `:check` falla si difiere de lo que generaría el script; ese check entra en
   `pnpm verify` y en CI. En tiempo de ejecución el servidor no lee ningún archivo fuera de su propio
   paquete, de modo que se despliega en Vercel con el Root Directory en `packages/mcp/`.
4. El servidor expone un conjunto pequeño y fijo de herramientas, especificado en
   [el diseño de las herramientas MCP](../superpowers/specs/2026-12-15-ds-mcp-design.md). Agregar,
   quitar o renombrar una herramienta cambia ese contrato y se revisa como un cambio de API.
5. El servidor conserva el stack de la plantilla y **no tiene autenticación**: el repositorio es
   público y el servidor desplegado es público y de solo lectura. El módulo de OAuth de la plantilla
   (`src/auth/` y toda rama de `JWT_SECRET`), su módulo de base de datos y sus herramientas de
   ejemplo se eliminan, no se dejan desactivados.
6. El paquete entra en `pnpm verify`: pasa la verificación de tipos, y un test realiza un handshake
   MCP real contra él (`initialize`, `tools/list`, un `tools/call` por herramienta). Ambos corren en
   CI.
7. El alcance es `@ds/react` y los tokens. Los widgets de Flutter (`packages/ui_dart/`,
   `apps/widgetbook/`) quedan fuera; servirlos necesita otro registro.
8. Hay un solo resolutor de alias de tokens. Se extrae de `packages/tokens/scripts/build.mjs` a un
   módulo propio, con tests, y se exporta; lo usan tanto el build de tokens como el script que
   empaqueta los datos del servidor.
9. El catálogo de props registra el origen de cada prop, `origin: "ds" | "base-ui"`, derivado del
   archivo fuente de su declaración de TypeScript; su `_schema` pasa de 1.0 a 1.1. Es una ampliación
   del catálogo del ADR 0006, y el servidor la usa para mostrar primero las props propias.
10. El servidor se vuelve a desplegar solo cuando cambia algo bajo `packages/mcp/`, mediante el
    Ignored Build Step de Vercel. Alcanza porque el paquete de datos versionado cambia exactamente
    cuando cambian los datos servidos.

## Contrato

Construido en `packages/mcp/`. El registro sigue en **Draft** hasta que el responsable lo acepte.

| Aspecto                          | Ubicación                                                                                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Las herramientas y sus schemas   | [`docs/superpowers/specs/2026-12-15-ds-mcp-design.md`](../superpowers/specs/2026-12-15-ds-mcp-design.md), implementadas en [`packages/mcp/src/tools/`](../../packages/mcp/src/tools/index.ts) |
| Los artefactos que sirve         | `packages/react/prop-catalogue.json`, los contratos de estilo (ADR 0014), `packages/tokens/tokens/`, `.figma/maps/`                                                                           |
| El paquete y sus datos generados | [`packages/mcp/`](../../packages/mcp/README.md); el paquete de datos lo escribe [`packages/mcp/scripts/bundle-data.mjs`](../../packages/mcp/scripts/bundle-data.mjs) (`pnpm mcp-data`)        |
| El resolutor de alias (regla 8)  | [`packages/tokens/scripts/resolve.mjs`](../../packages/tokens/scripts/resolve.mjs), exportado como `@ds/tokens/resolve`                                                                       |
| El campo `origin` (regla 9)      | [`scripts/prop-catalogue.mjs`](../../scripts/prop-catalogue.mjs)                                                                                                                              |
| El redespliegue (regla 10)       | el `ignoreCommand` de [`packages/mcp/vercel.json`](../../packages/mcp/vercel.json)                                                                                                            |
| Aplicación                       | `pnpm verify` y el job `verify` de CI: `pnpm typecheck`, `pnpm mcp-data:check` y el test de handshake en `pnpm test`                                                                          |

## Consecuencias

**Positivas**

- Un agente en cualquier repositorio, o en un cliente de chat, puede consultar directamente el design
  system y obtener la respuesta que CI ya respalda: las props reales, el token real, el nodo de Figma
  real.
- Nada nuevo puede desviarse. Cada respuesta sale de un archivo que ya tiene detrás un script `:check`
  o un schema; el servidor es una vista, no una fuente.
- `validate_usage` convierte "nunca escribir un valor fijo" de una convención en algo que un agente
  puede ejecutar sobre su propio resultado antes de entregarlo.
- Las respuestas se acotan a un componente o a una consulta, así que el costo de contexto es de unos
  pocos KB en lugar del conjunto completo de artefactos.
- Un solo resolutor de alias: el valor que devuelve el servidor y el de `tokens.css` salen del mismo
  código y no pueden discrepar.
- Sin autenticación ni variables de entorno, conectar un cliente es pegar una URL.

**Negativas / compromisos**

- Un paquete con runtime propio (Hono, `mcp-handler`, Zod), un destino de despliegue y un script de
  empaquetado que mantener, en un repositorio que hasta ahora solo publica bibliotecas.
- El servidor desplegado solo está tan actualizado como su último despliegue. El paquete de datos es
  una foto: un cambio a un token llega a los agentes solo cuando se regenera el paquete de datos, se
  mergea y Vercel vuelve a desplegar.
- Otro archivo generado y versionado, con diffs grandes en cada cambio de props, estilos o tokens, y
  cambios fuera del paquete: un módulo nuevo en `@ds/tokens` y un schema 1.1 del catálogo de props,
  que regenera los 43 archivos de props.
- Cualquiera puede llamar al servidor público. No expone nada que el repositorio no publique ya,
  pero el uso y el costo de Vercel quedan sin límite propio.
- Los ADR están escritos en español y todo lo demás en inglés; los agentes reciben ambos tal como
  están.
- Restringe la libertad de los artefactos: renombrar un campo en `<Name>.props.json` o en un contrato
  de estilo ahora también rompe la salida de una herramienta pública, no solo un check interno.
- **Fallo silencioso:** el servidor repite con plena autoridad lo que digan los artefactos. Un token
  equivocado en un CSS Module llega a cada agente consumidor como la respuesta correcta (el mismo
  fallo que el ADR 0014 señala para Flutter). Además, `validate_usage` solo puede marcar los valores
  que reconoce: un valor fijo que no coincide con ningún token, o escrito en una forma que no
  interpreta, pasa sin aviso y parece validado. Por último, la regla 10 depende de que el check de
  los datos empaquetados corra antes del merge: si se saltea, un cambio en los artefactos no toca
  `packages/mcp/`, Vercel omite el despliegue y el servidor sigue sirviendo datos viejos sin aviso.

## Alternativas consideradas

**Un repositorio aparte que consuma un manifiesto publicado**: el servidor viviría junto a la
plantilla, y este repositorio publicaría un único manifiesto JSON. Se descartó porque agrega un paso
de publicación y un formato de manifiesto que todavía no existe, y ambos se desviarían entre versiones
sin que ningún check lo detecte. Dentro del monorepo, el servidor se reconstruye desde el mismo commit
que verificó CI.

**Leer los archivos en tiempo de ejecución**: más simple, sin paso de empaquetado. Se descartó porque
una función de Vercel desplegada desde `packages/mcp/` no incluye los archivos fuera de su Root
Directory, y leer por ruta relativa acopla el servidor a la estructura del repositorio en tiempo de
ejecución en lugar de en tiempo de build, donde un fallo es visible.

**Extraer las props con react-docgen (o similar) dentro del servidor**: un patrón habitual en los
servidores MCP de design systems. Se descartó porque el repositorio ya genera la superficie de props
desde los tipos y la verifica en CI (ADR 0006); un segundo extractor produciría una segunda respuesta,
no verificada, a la misma pregunta.
