# ADR 0002 — Las directrices de diseño viven en `docs/design` como principios que un agente puede verificar, no como recetas que copia

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** gobernanza, diseño, agentes
- **Relacionados:** [ADR 0001 — Cada capa se describe a sí misma](./0001-every-layer-is-self-describing.md)

## Contexto

Heredado de `weave-ds-template` (su ADR 0006), con el contexto reformulado para este repositorio.

Un agente que compone o revisa una pantalla necesita saber **cómo debe verse una pantalla
construida con este sistema**, y nada en el repositorio lo dice.

- Todavía no hay componentes ni tokens. `packages/react` no exporta nada y `packages/tokens` solo
  contiene su README, así que no hay valores ni implementaciones de los que extraer directrices.
- Cuando existan componentes, aportarán comportamiento y estructura. Nada de eso dice cómo
  jerarquizar el contenido, agruparlo, componer el texto o temporizar el movimiento, y la mayoría de
  esas preguntas se sitúan **entre** componentes, que es donde ocurre la composición.
- Una skill es un procedimiento para producir un artefacto. Una regla colocada en una skill solo se
  alcanza cuando se ejecuta ese procedimiento.
- `AGENTS.md` se carga al inicio de cada sesión. Su primera regla es que el contexto se obtiene bajo
  demanda ([ADR 0001](./0001-every-layer-is-self-describing.md)), así que enruta hacia el detalle en
  lugar de contenerlo.

El problema que obliga a decidir es que un agente que compone o revisa una pantalla solo cuenta, hoy,
con su entrenamiento general para juzgar. Las dos formas de darle más tiran en direcciones opuestas:

- **Recetas y ejemplos prácticos** ("una página de configuración es un título, luego secciones,
  luego un pie con las acciones alineadas a la derecha") producen resultados consistentes, y
  resultados que convergen hacia la receta.
- **Principios** ("un único punto focal por vista", "el espacio dentro de un grupo es claramente
  menor que el espacio entre grupos") dejan la composición al agente y restringen solo lo que se
  nombra. Los resultados varían más y solo son tan buenos como la aplicación que el agente haga del
  principio.

**Supuesto, aún no medido:** los principios escritos con una comprobación explícita por principio
mejoran el criterio de diseño de un agente (la calidad de su composición y de su autorrevisión) más
de lo que lo harían las recetas, sin hacer que todas las pantallas se parezcan. Nada en este
repositorio lo ha puesto a prueba. Este registro es Draft hasta que se haya puesto a prueba; véase
Consecuencias.

## Decisión

1. **La dirección de diseño es su propia capa de documentación: `docs/design/`.** Las directrices
   sobre cómo deben verse y comportarse las pantallas y los componentes construidos con este sistema
   viven allí, un registro por aspecto. No viven en los ADR, en el código fuente de los componentes,
   en las skills ni en `AGENTS.md`. Esos **apuntan** a ella.
2. **Un registro enuncia principios, no recetas.** Cada principio se numera (`DRn`) para poder
   citarse como `<record>/DRn`. Un registro no prescribe un layout ni repite el valor de un token,
   una unión de props o un tamaño en píxeles: nombra el componente o el grupo de tokens que soporta
   el principio y lo enlaza.
3. **Cada principio tiene una comprobación.** Un principio contra el que un agente no puede evaluar
   un diseño no está terminado. La comprobación se redacta de modo que pueda ejecutarse a partir de
   código, tokens o una captura de pantalla, no solo por una persona que mira un lienzo.
4. **Lo que se nombra se restringe; lo que no se nombra se deja al criterio.** Añadir un principio
   es una elección deliberada de reducir la variedad en ese aspecto. Donde la consistencia importa
   más que la variedad, el registro nombra la regla; donde no, el registro guarda silencio a
   propósito, y ese silencio no es un hueco que rellenar.
5. **Una regla surge de un hallazgo.** Un principio nuevo se añade en respuesta a un resultado
   observado (una revisión que encontró un problema real), no en previsión de uno. El hallazgo es la
   evidencia de la regla.
6. **Un hueco es una pregunta abierta, nunca un valor supuesto.** Cuando un principio necesita una
   correspondencia que todavía no soporta ningún componente ni token, el registro lo indica como
   `OQn`.
7. **Un registro de diseño nunca decide la arquitectura.** Cuando soportar un principio requiere un
   cambio estructural en el sistema, el registro lo plantea como pregunta abierta y la decisión se
   toma en un ADR.
8. **Un registro pasa a Current solo después de haber sido puesto a prueba** contra resultados de
   agentes y revisado por una persona. Hasta entonces es Draft. La revisión que un agente hace de su
   propio resultado no cuenta como esa prueba.

## Contrato

| Aspecto                                                       | Dónde                                                                                          |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Los registros, la guía de lectura y el índice                 | `docs/design/README.md`                                                                        |
| Forma de un registro, con cada sección obligatoria            | `docs/design/_template.md`                                                                     |
| Punto de entrada: resumen, orden de conflicto, procedimientos | `docs/design/design-priorities.md`                                                             |
| Generación del índice y forma de los registros                | `scripts/design-index.mjs` (`pnpm design-index` / `pnpm design-index:check`, controlado en CI) |
| Los enlaces de los registros resuelven                        | `scripts/verify-docs.mjs` (`pnpm verify:docs`, controlado en CI)                               |
| Enrutamiento de los agentes hacia la capa                     | `AGENTS.md`: el mapa de directorios y la tabla "Read it when"                                  |

## Consecuencias

**Positivas**

- Un agente que compone o revisa una pantalla tiene un único lugar del que obtener criterio de
  diseño, al que llega solo cuando la tarea lo necesita, sin cargarlo en cada sesión.
- Como cada principio lleva una comprobación, una revisión puede redactarse como hallazgos contra
  reglas citadas (`spatial-hierarchy/DR1`) en lugar de impresiones, y esos hallazgos pueden
  retroalimentar nuevos principios (Decisión 5).
- Las preguntas abiertas de los registros reúnen, en un solo lugar, el trabajo que aún deben el
  conjunto de tokens y la biblioteca de componentes: una escala de espaciado, una escala tipográfica,
  tokens de movimiento, un fondo para los diálogos, un tamaño de objetivo.

**Negativas / compromisos**

- **Costo.** Siete registros que mantener fieles a medida que cambian los componentes. Un componente
  que renombra una variante o elimina una parte deja la fila "In this system" del registro
  describiendo algo que ya no existe.
- **Excluye.** Publicar recetas de layout o plantillas de página en `docs/design/`. Si un producto
  necesita ese nivel de consistencia para un tipo de pantalla, debe decidirse en un ADR como
  excepción, o construirse como componente, no colarse como registro.
- **Resultados menos uniformes.** Los principios producen composiciones más variadas que las
  recetas. Dos agentes con el mismo encargo no producirán la misma pantalla, y eso es intencionado
  (Decisión 4), pero significa que la consistencia entre pantallas depende de los principios que se
  nombran y de la revisión.
- **Falla silenciosamente, de tres maneras.**
  - `verify:docs` demuestra que el enlace de un registro resuelve, no que el componente siga haciendo
    lo que el registro afirma. Una fila "carried by" desactualizada pasa todos los controles.
  - Un agente lee un registro como la verdad completa y deja de buscar. Un aspecto sobre el que los
    registros guardan silencio puede entonces tratarse como "todo vale" cuando el silencio fue un
    descuido, no una elección.
  - Un agente que ejecuta las comprobaciones sobre su propio trabajo puede informar que se cumplen
    todos los principios mientras una persona ve una pantalla rota: texto casi invisible, un valor
    renderizado completamente fuera de rango. La autorrevisión no es evidencia (Decisión 8), y nada
    mecánico lo hace cumplir.
- **Sin probar.** El supuesto del Contexto, que esto mejora el criterio, no está demostrado. Si las
  pruebas muestran que las recetas superan a los principios para este sistema, la Decisión 2 es la
  que hay que revisar.

## Alternativas consideradas

**Recetas y ejemplos prácticos**: resultados más consistentes con menos dependencia del criterio
del agente. No se eligió como opción predeterminada porque el objetivo es mejorar el criterio, y una
receta sustituye al criterio en lugar de informarlo. Una receta sigue disponible donde la Decisión 4
indica que la consistencia importa más que la variedad.

**Poner las directrices en `AGENTS.md`**: todos los agentes las verían. Rechazada porque cargaría
el equivalente a unos siete registros de directrices de diseño en cada sesión, incluidas las
sesiones que nunca tocan una pantalla, en contra del ADR 0001.

**Ponerlas en las skills**: una skill de componentes o de Figma las aplicaría al ejecutarse.
Rechazada porque una regla en una skill solo llega a las tareas que ejecutan esa skill; la revisión
de una pantalla construida a mano nunca la vería. Las skills deberían apuntar a los registros; aún
ninguna lo hace.

**Ponerlas junto a cada componente**: cada componente llevaría sus propias reglas de apariencia.
Rechazada porque la mayoría de estos principios (agrupación, jerarquía, ritmo) se aplican entre
componentes, donde ningún componente individual es su dueño.
