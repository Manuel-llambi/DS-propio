# ADR 0010 — Los iconos provienen de Phosphor, a través de `@phosphor-icons/react`

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** components, packaging, figma
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)

## Contexto

El 2026-11-14 el responsable pidió que se instalaran los iconos de Phosphor "para que tengamos
iconos", antes de estilizar los primeros cuatro componentes. Hasta entonces, las stories usaban
glifos de texto (`×`, `▾`, `✓`) donde corresponde un icono.

`AGENTS.md` prohíbe agregar una dependencia de runtime a `@ds/react` sin que se pida. Esta se pidió;
este registro es donde eso queda por escrito.

Lo que es cierto hoy:

- `@phosphor-icons/react@^2.1.10` es una `dependency` de `@ds/react`. Cada icono es un componente de
  React que renderiza un `<svg>` en línea con `fill="currentColor"`, en seis pesos.
- Se usan cinco iconos, todos en stories: `PlusIcon`, `ArrowRightIcon`, `XIcon`, `CaretDownIcon`,
  `CheckIcon`, con peso `bold`.
- Ningún componente de la biblioteca importa un icono. Las partes de Base UI que contienen uno
  (`Combobox.Clear`, `Combobox.Trigger`, `Combobox.ItemIndicator`) lo reciben como children.

## Decisión

1. El conjunto de iconos de este sistema es Phosphor.
2. En el código, los iconos se importan desde `@phosphor-icons/react`, por su nombre de exportación
   `…Icon`.
3. El color de un icono se hereda (`currentColor`). Su tamaño lo establece la stylesheet de la parte
   que lo contiene, a partir de un token `size`, no la prop `size` del icono.
4. `@ds/react` no reexporta los iconos ni los envuelve.

## Contrato

| Aspecto                              | Ubicación                                                                         |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| La dependencia                       | `packages/react/package.json`                                                     |
| Tamaño del icono dentro de una parte | El CSS Module de la parte (hoy ninguna parte está estilizada)                     |
| Los mismos iconos en Figma           | Página `Icons` del archivo de diseño, registrada en `.figma/maps/components.json` |
| Aplicación                           | Ninguna.                                                                          |

## Consecuencias

**Positivas**

- Un único vocabulario de iconos en el código y en el archivo de diseño.
- Los iconos siguen el color de texto de la parte en la que están, así que siguen el tema sin un
  token propio.

**Negativas / compromisos**

- Una segunda dependencia de runtime. Un consumidor de `@ds/react` instala Phosphor aunque no
  renderice ningún icono; el tree-shaking elimina los iconos no usados de un bundle, no de
  `node_modules`.
- El peso de los iconos no está decidido. Se usó `bold` junto a texto medium de 14px en las stories
  porque coincidía con el trazo del texto; nada lo registra como regla.
- Como la regla 4 deja los iconos fuera de la biblioteca, nada impide que una aplicación mezcle
  conjuntos de iconos.
- **Fallo silencioso:** un icono colocado en una parte cuya stylesheet no le da tamaño se renderiza
  con el valor por defecto de Phosphor, `1em`, lo que parece deliberado.

## Alternativas consideradas

**Reexportar un subconjunto seleccionado desde `@ds/react`**: le da al sistema control sobre qué
iconos existen. No se eligió: es una API propia, que no se pidió.
