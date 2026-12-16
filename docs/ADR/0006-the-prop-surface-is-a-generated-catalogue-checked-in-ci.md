# ADR 0006 — La superficie de props de `@ds/react` es un catálogo generado, versionado y verificado en CI

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** components, governance
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0005 — Una carpeta por componente, con el nombre de su punto de entrada de Base UI](./0005-one-folder-per-component-named-after-its-base-ui-entry-point.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md), [ADR 0015 — Los widgets de Flutter viven en este repositorio, como un paquete Dart junto al de tokens](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0018 — Un servidor MCP de solo lectura en `packages/mcp` sirve a los agentes los artefactos que este repositorio ya genera y verifica](./0018-a-read-only-mcp-server-in-packages-mcp-serves-the-artifacts-the-repo-already-checks.md)

## Contexto

Cada módulo de `@ds/react` reexporta sin cambios un punto de entrada de Base UI
([ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)), por lo que las props
que un consumidor puede pasar las decide una dependencia. Medido el 2026-11-14 contra
`@base-ui/react` 1.9.0: 42 módulos exportan 275 componentes y partes, que aceptan 1596 props bajo 151
nombres distintos.

Nada registraba esa superficie. Una actualización de dependencia que agrega, elimina o cambia el
tipo de una prop, o que modifica un valor por defecto, pasa la verificación de tipos y compila. Lo
mismo ocurre con un módulo que empieza a restringir o ampliar lo que reexporta, algo que
`packages/react/README.md` lista como pregunta abierta. En ambos casos la API pública cambia sin un
diff que nombre el cambio.

`AGENTS.md` registra que el glosario de props de la plantilla no se trasladó deliberadamente, y que
recuperar cualquier parte del motor de contratos es una decisión. Este registro es esa decisión para
una pieza de él, y es más acotado que el de la plantilla: el catálogo describe lo que existe y no
clasifica nada. No nombra ejes, ni valores canónicos, ni desviaciones.

## Decisión

1. La superficie de props se lee de los tipos de lo que exporta el barrel, mediante un script, y se
   escribe en archivos que se versionan. Ninguna parte se escribe a mano.
2. El detalle vive junto a cada módulo, un archivo por módulo; un único índice en la raíz del paquete
   indica qué componentes aceptan cada prop. Quien lee carga el archivo de un módulo, no la
   superficie completa.
3. Una prop está en el catálogo cuando la biblioteca o su capa de comportamiento la declaran. Los
   atributos que una parte acepta solo porque renderiza un elemento HTML no lo están.
4. El catálogo registra lo que indica la fuente. Un valor por defecto que no está documentado es
   `null`.
5. Un catálogo que no coincide con los tipos hace fallar `pnpm verify` y CI. Un cambio en la
   superficie de props se integra junto con el catálogo regenerado.
6. Cada prop registra su `origin`: `"ds"` si la declara esta biblioteca y `"base-ui"` si la declara
   `@base-ui/react`. Se deriva del archivo de origen de la declaración, no de una lista escrita a
   mano. El campo sube la versión del esquema del catálogo de 1.0 a 1.1
   ([ADR 0018](./0018-a-read-only-mcp-server-in-packages-mcp-serves-the-artifacts-the-repo-already-checks.md)).

## Contrato

| Aspecto                  | Ubicación                                                                     |
| ------------------------ | ----------------------------------------------------------------------------- |
| El generador             | `scripts/prop-catalogue.mjs` (`pnpm prop-catalogue`)                          |
| Detalle por módulo       | `packages/react/src/<entry>/<Name>.props.json`                                |
| El índice                | `packages/react/prop-catalogue.json`                                          |
| Aplicación               | `pnpm prop-catalogue:check`, en `pnpm verify` y como gate en CI               |
| Dónde se ejecuta el gate | `.github/workflows/verify.yml`, después de `typecheck` (requiere tipos sanos) |

## Consecuencias

**Positivas**

- Un cambio en la API pública se convierte en un diff revisable que nombra el componente, la prop y
  el campo que cambió.
- La pregunta "qué componentes aceptan `disabled`, y con qué valor por defecto" se responde desde un
  archivo en lugar de desde 37 páginas de documentación upstream.
- El catálogo se lee de nuestras exportaciones, así que sigue describiendo la biblioteca cuando un
  módulo deja de ser un pass-through.

**Negativas / compromisos**

- Cada actualización de `@base-ui/react` o de `typescript` que cambie un tipo impreso requiere un
  paso de regenerar y versionar, incluso cuando no cambió nada que un consumidor notaría. El índice
  registra ambas versiones para que ese diff se explique solo.
- 41 archivos generados quedan en el árbol de fuentes, 40 de ellos junto a componentes.
- Los tipos se almacenan tal como TypeScript los imprime. Los alias se expanden, por lo que una
  entrada puede ser larga y puede diferir en su redacción de la documentación upstream de la misma
  prop.
- **Fallo silencioso:** el gate demuestra que el catálogo coincide con los tipos, no que alguien
  haya leído el diff. Regenerar sin mirar acepta cualquier cosa que haya cambiado.
- **Fallo silencioso:** un componente se reconoce como una exportación en PascalCase que se puede
  invocar. Una función en PascalCase que no sea un componente se listaría como uno, y un componente
  exportado con otra convención de mayúsculas se omitiría, sin error en ninguno de los dos casos.
- **Fallo silencioso:** un valor por defecto es lo que diga la etiqueta `@default`. Una etiqueta
  incorrecta upstream se copia fielmente.
- **Fallo silencioso:** `origin` sigue a la declaración, no a la intención. Una prop propia que se
  declara reutilizando un tipo de Base UI se registra como `"base-ui"`.

## Alternativas consideradas

**Analizar la documentación incluida con `@base-ui/react`**: es como se trazó el primer mapa de props
en Figma, y sus cifras coinciden con los tipos salvo por unas pocas props. Describe Base UI y no esta
biblioteca, así que deja de ser cierta para un módulo el día en que ese módulo se estiliza o se
restringe.

**Un único archivo de catálogo**: más simple de verificar, pero con este tamaño (1596 filas) es
demasiado grande para cargarlo entero con el fin de responder una pregunta sobre un componente.
