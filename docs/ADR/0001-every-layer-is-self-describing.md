# ADR 0001 — Cada capa se describe a sí misma, y el contexto se obtiene bajo demanda en lugar de imponerse

- **Status:** Accepted
- **Fecha:** 2026-08-28
- **Responsables:** cris
- **Etiquetas:** gobernanza, documentación, consumo-por-ia, determinismo
- **Relacionados:** [ADR 0002 — Las directrices de diseño viven en `docs/design`](./0002-design-guidelines-live-in-docs-design-as-principles-agents-can-check.md)

## Contexto

Este repositorio lo leen dos tipos de consumidores con la misma restricción. Una persona que llega a
un design system no puede abarcarlo todo de una vez. Un agente literalmente no puede: el contexto es
finito, y un sistema que exige tener todo el repositorio en memoria de trabajo antes de poder
responder una pregunta sobre un componente no escala más allá de sus primeros archivos.

Hay dos respuestas convencionales y ambas fallan aquí.

**Repetir el dato dondequiera que se necesite.** Entonces un mismo dato vive en muchos lugares, y
las copias divergen. Una señal que diverge es peor que ninguna señal, porque se consulta con
confianza: la versión que alguien lee es la versión sobre la que actúa, y nada le indica que está
desactualizada.

**Escribir un único documento exhaustivo.** Entonces nadie lo termina, los agentes agotan su ventana
de contexto cargando la gobernanza para responder una pregunta sobre un CSS module, y el documento se
degrada como un todo porque ningún cambio individual justifica volver a leerlo entero.

La tercera respuesta es **apuntar**. Cada dato vive en exactamente un lugar; todo lo demás lo
referencia. Eso solo es sostenible si un lector puede encontrar el lugar correcto sin conocer ya el
repositorio, y eso es lo que convierte "cada capa se describe a sí misma e indexa su contenido" en
un requisito estructural y no en una preferencia de documentación.

Este registro se hereda de la plantilla a partir de la cual se generó este repositorio
(`weave-ds-template`), y las mediciones que siguen son las de esa plantilla. Ya funcionaba así,
según la medición del 2026-08-28: 25 directorios, 14 de ellos con un documento de entrada, y cada
skill enrutando mediante una tabla de "lee esto cuando estés en su territorio" en lugar de cargar
sus referencias por adelantado. **Nada de ello se hace cumplir.**

El costo de esto se manifestó dos veces en una sola sesión. Un esquema se movió de
`packages/react/` a `contracts/` y tres documentos siguieron apuntando a la ruta anterior, incluida
la propia tabla de Contrato de un ADR, el mecanismo cuya única función es apuntar a los archivos que
materializan una decisión. Por otro lado, una skill eliminada dejó diecisiete referencias, cuatro de
ellas instrucciones que indicaban al lector ejecutarla. En ambos casos todos los controles siguieron
en verde, porque **un puntero que no resuelve a nada no produce ningún error en ninguna parte.**

Ese es el defecto característico de esta arquitectura. Elegir apuntar en lugar de repetir cambia la
divergencia por referencias colgantes, y hoy solo uno de esos dos fallos es detectable.

## Decisión

**Cada capa de este repositorio se describe a sí misma, indexa su propio contenido y enlaza en
lugar de repetir. El contexto se obtiene bajo demanda, nunca se carga por adelantado. Los punteros se
verifican mecánicamente.**

1. **Una capa que contiene una decisión o una convención lleva un documento de entrada**:
   `README.md`, o `AGENTS.md` / `CLAUDE.md` cuando el público es un agente. Los directorios de paso
   que solo contienen subdirectorios no lo necesitan; el lector llega directamente al hijo.
2. **Un documento de entrada hace tres cosas:** dice para qué sirve la capa, dice cómo se relaciona
   con sus vecinas e indexa lo que contiene. Un índice que lista archivos sin decir cuándo leerlos es
   un listado de directorio, y el lector ya tenía uno.
3. **Cada dato vive en exactamente un lugar.** Toda otra mención enlaza a él. Cuando un documento
   repite deliberadamente con fines explicativos (`docs/documentation/` lo hace a propósito), debe
   indicar qué documento prevalece cuando ambos discrepan.
4. **La profundidad se carga bajo demanda.** Un documento de entrada enruta con una tabla de "cuándo
   → leer". Ningún documento requiere leer sus propias referencias para ser útil, y ninguna skill
   carga por adelantado un contexto que quizá no necesite.
5. **Cada puntero se verifica mecánicamente.** Un enlace relativo, un comando `pnpm` mencionado en
   la prosa o una ruta del repositorio entre comillas invertidas deben resolver. `pnpm verify:docs`
   hace fallar el build cuando uno no lo hace.
6. **Un índice derivado se genera, nunca se escribe a mano.** Cuando un índice puede calcularse a
   partir de lo que indexa, se calcula, de modo que no puede divergir. El índice de ADR se genera a
   partir de los propios registros.
7. **Los artefactos se clasifican según cómo se detecta su divergencia, y la clasificación se
   declara donde vive el artefacto.** Hay tres tipos, y confundirlos es la manera en que un archivo
   mantenido a mano termina recibiendo la confianza de uno generado:

   | Tipo         | La divergencia la detecta      | Ejemplos                                                     |
   | ------------ | ------------------------------ | ------------------------------------------------------------ |
   | **Generado** | imposible: se lee de la fuente | ninguno aún; la salida de un build de tokens sería uno       |
   | **Validado** | un control                     | enlaces y rutas, el índice de ADR, `.figma/maps/*.json`      |
   | **Revisado** | una persona, y nada más        | afirmaciones de accesibilidad, política de tokens, propósito |

**El corolario que vincula el trabajo futuro:** antes de añadir un documento, hay que establecer que
ninguna capa existente debería ser la dueña de ese dato. Un archivo nuevo es una cosa más que
mantener sincronizada; lo predeterminado es ampliar el documento de entrada que ya gobierna ese
territorio.

## Contrato

| Aspecto                                               | Dónde                                                                         |
| ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| La regla, enunciada para los agentes en la entrada    | `AGENTS.md` — "First rule: modular context, loaded on demand"                 |
| Cumplimiento de los punteros                          | `scripts/verify-docs.mjs` (`pnpm verify:docs`, en `pnpm verify` **y** en CI)  |
| Cumplimiento de la cobertura de documentos de entrada | el mismo script: todo directorio con contenido debe estar cubierto            |
| Generación del índice de ADR                          | `scripts/adr-index.mjs` (`pnpm adr-index`)                                    |
| Cumplimiento del índice de ADR                        | el mismo script con `--check` (`pnpm adr-index:check`, en `verify` y en CI)   |
| La región generada                                    | `docs/ADR/README.md`, entre `adr-index:start` y `adr-index:end`               |
| Ejemplo práctico del documento de entrada de una capa | `.figma/README.md`: propósito, relaciones y un índice de sus propios archivos |

## Consecuencias

**Positivas**

- Un lector, humano o agente, puede empezar en cualquier punto y llegar a la profundidad adecuada
  sin cargar el repositorio. Esa es la propiedad que hace que el sistema sea utilizable a medida que
  crece.
- Un dato, un lugar. La regla que evita la divergencia deja de ser una aspiración en el momento en
  que se verifican los punteros, porque la forma barata de repetir es ahora la que rompe el build.
- Los documentos de entrada son donde las convenciones de una capa se vuelven revisables. Una
  convención que nadie escribió la hace cumplir quien esté escribiendo en ese momento.
- El índice de ADR generado no puede declarar un estado que el registro no tiene, ya que lee el
  estado del propio registro.

**Negativas / compromisos**

- **Más archivos y más indirección.** Responder una pregunta puede implicar seguir dos o tres
  punteros. Es un costo real que se paga en cada lectura, a cambio de no pagar el costo de la
  divergencia en cada escritura.
- **La cobertura de documentos de entrada es ahora un control, lo que significa que añadir un
  directorio cuesta un documento.** Empezó como un informe que señalaba cuatro directorios sin
  cubrir: `scripts/`, `packages/react/scripts/`, su `extract/` y `.github/workflows/`. Se
  documentaron, el informe quedó vacío y solo entonces se promovió; ese orden es lo importante,
  porque un control que falla en todo desde el primer día termina desactivado. El costo permanente
  es que cualquier carpeta nueva pone CI en rojo hasta que alguien escriba su documento de entrada o
  la mencione en el de nivel superior.
- **`verify:docs` comprueba que un puntero resuelve, no que apunte a algo útil.** Un enlace al
  archivo existente equivocado pasa. El fallo que no puede detectar es una referencia dirigida con
  total confianza al lugar equivocado.
- **La regla es fácil de cumplir de forma superficial.** Un README que existe y no dice nada pasa
  todas las comprobaciones de este repositorio. Nada distingue un índice que enruta de uno que solo
  lista.
- **Fallará silenciosamente de una forma concreta:** alguien repite un dato en lugar de enlazarlo,
  ambas copias son correctas ese día y ningún control objeta porque nada está roto. A partir de ahí
  la divergencia empieza en silencio. Solo la revisión lo detecta.

## Alternativas consideradas

**Publicar la cobertura de documentos de entrada como control de inmediato.** Rechazada al
principio y luego hecha correctamente. Activarla como control desde el primer día habría fallado en
cuatro directorios que nadie había documentado, y la primera reacción ante un control en rojo con el
que no se está de acuerdo es desactivarlo. Así que se publicó como informe, se documentaron los
cuatro, el informe quedó vacío y el control se activó sobre una línea base limpia. La secuencia es
la parte reutilizable: **informe → limpiar la línea base → control.**

**Igualdad byte a byte en el índice de ADR.** Rechazada porque este índice es una región dentro de
un README escrito a mano que Prettier también formatea, y Prettier controla la alineación de las
tablas: la igualdad byte a byte fallaría por el relleno de las columnas y no por el contenido. En su
lugar, la comprobación compara filas analizadas, lo que detecta todos los fallos que importan.

**Generar todos los índices, no solo el de ADR.** Tentador y mayormente equivocado. La mayoría de
los documentos de entrada indexan por _cuándo necesitarías esto_, lo cual es editorial y no puede
derivarse de un listado de directorio. El índice de ADR es la excepción precisamente porque sus tres
columnas son todas derivables mecánicamente.
