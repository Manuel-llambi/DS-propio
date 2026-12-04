# ADR 0010 — Los iconos provienen de Lucide, a través de `lucide-react`

- **Status:** Draft
- **Fecha:** 2026-12-02
- **Responsables:** Manuel Aguilar
- **Etiquetas:** components, packaging, figma
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)

## Contexto

El 2026-12-02 el responsable pidió instalar la biblioteca de iconos de Lucide "para tener iconos
disponibles", y reemplazar por Lucide toda mención a Phosphor.

Las menciones a Phosphor venían del template del que se creó el repositorio. Phosphor nunca fue una
dependencia de este repositorio: `packages/react/package.json` no la declaraba, y ninguna story ni
componente importaba un icono.

`AGENTS.md` prohíbe agregar una dependencia de runtime a `@ds/react` sin que se pida. Esta se pidió;
este registro es donde eso queda por escrito.

Lo que es cierto hoy:

- `lucide-react@^1.86.0` es una `dependency` de `@ds/react`. Cada icono es un componente de React
  que renderiza un `<svg>` en línea, con estos atributos por defecto: `width` y `height` 24,
  `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width` 2, extremos y
  uniones redondeados. Leído de `dist/cjs/lucide-react.js` de la versión instalada.
- Lucide exporta cada icono con tres nombres: `Check`, `CheckIcon` y `LucideCheck`.
- No se usa ningún icono. Las stories de `Select` y `NavigationMenu` usan el glifo de texto `▾`
  dentro de la parte `Icon` de Base UI.

## Decisión

1. El conjunto de iconos de este sistema es Lucide.
2. En el código, los iconos se importan desde `lucide-react`, por su nombre de exportación `…Icon`
   (`CheckIcon`, no `Check` ni `LucideCheck`), para que un icono no se confunda con un componente
   del sistema.
3. El color de un icono se hereda (`currentColor`). Su tamaño lo establece la stylesheet de la parte
   que lo contiene, a partir de un token `size`, no la prop `size` del icono.
4. `@ds/react` no reexporta los iconos ni los envuelve.

## Contrato

| Aspecto                              | Ubicación                                                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| La dependencia                       | `packages/react/package.json`                                                                                |
| Tamaño del icono dentro de una parte | El CSS Module de la parte: hoy solo [`Button.module.css`](../../packages/react/src/button/Button.module.css) |
| Los mismos iconos en Figma           | Página `Icons` del archivo de diseño, registrada en `.figma/maps/components.json` → `icons`                  |
| Aplicación                           | Ninguna.                                                                                                     |

## Consecuencias

**Positivas**

- Un único vocabulario de iconos para todo el sistema.
- Los iconos siguen el color de texto de la parte en la que están, así que siguen el tema sin un
  token propio.

**Negativas / compromisos**

- Una segunda dependencia de runtime. Un consumidor de `@ds/react` instala Lucide aunque no
  renderice ningún icono; el tree-shaking elimina los iconos no usados de un bundle, no de
  `node_modules`.
- El grosor del trazo no está decidido. Lucide dibuja con trazo, no con relleno, así que un icono
  escalado engrosa o adelgaza su línea salvo que se use `absoluteStrokeWidth`; nada registra cuál
  se usa.
- Como la regla 4 deja los iconos fuera de la biblioteca, nada impide que una aplicación mezcle
  conjuntos de iconos.
- **Fallo silencioso:** un icono colocado en una parte cuya stylesheet no le da tamaño se renderiza
  a 24px, el valor por defecto de Lucide, lo que parece deliberado.
- **Fallo silencioso:** nada verifica la regla 2. Importar `Check` en lugar de `CheckIcon` funciona
  igual y pasa todos los gates.

## Alternativas consideradas

**Reexportar un subconjunto seleccionado desde `@ds/react`**: le da al sistema control sobre qué
iconos existen. No se eligió: es una API propia, que no se pidió.

**Mantener Phosphor**: lo nombraba el template, pero nunca estuvo instalado. El responsable eligió
Lucide.
