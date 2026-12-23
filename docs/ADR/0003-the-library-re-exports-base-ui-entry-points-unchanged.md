# ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** componentes, empaquetado
- **Relacionados:** [ADR 0004 — Los estilos de los componentes se escriben como CSS Modules](./0004-component-styles-are-written-as-css-modules.md), [ADR 0005 — Una carpeta por componente, nombrada según su punto de entrada de Base UI](./0005-one-folder-per-component-named-after-its-base-ui-entry-point.md), [ADR 0012 — `TextArea` es un módulo propio sobre un `<textarea>` nativo, no un eje de `Input`](./0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md), [ADR 0015 — Los widgets de Flutter viven en este repositorio, como un paquete Dart junto al de tokens](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0019 — La casilla dentro de un pill es un módulo propio que compone `Checkbox` de Base UI bajo una etiqueta envolvente, no un `Badge`](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md), [ADR 0020 — `Card` es una superficie genérica propia, con los ejes `variant` y `tone`](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md), [ADR 0022 — `Badge` es un módulo propio no interactivo, con una sola apariencia y una prop `icon`](./0022-badge-is-a-non-interactive-surface-with-one-appearance-and-an-icon-prop.md), [ADR 0023 — El asa del cajón inferior es una parte propia y decorativa, `Drawer.Grabber`](./0023-the-drawer-grabber-is-a-decorative-part-of-our-own-for-the-bottom-side.md), [ADR 0024 — El encabezado del `Drawer` es una parte propia, `Drawer.Header`](./0024-the-drawer-header-is-a-part-of-our-own-with-a-trailing-slot.md)

## Contexto

`packages/react/README.md` registraba Base UI como la capa de comportamiento prevista y dejaba tres
cuestiones abiertas para el momento en que llegara el primer componente: qué paquete, qué rango de
versiones y cuánto de su API reexporta la biblioteca.

Medido el 2026-11-14 contra el registro de npm y el paquete instalado:

- La biblioteca se publica como `@base-ui/react`, última versión `1.9.0`. El nombre anterior
  `@base-ui-components/react` se detuvo en `1.0.0-rc.0` y está marcado como obsoleto con "Package
  was renamed to @base-ui/react".
- `@base-ui/react@1.9.0` declara 38 puntos de entrada de componentes en `package.json` → `exports`
  (`./accordion` … `./tooltip`), 4 utilidades documentadas (`./csp-provider`,
  `./direction-provider`, `./merge-props`, `./use-render`) y tres subrutas públicas más: `./types`,
  `./unstable-use-media-query` y 34 rutas `./internals/*`.
- Sus peers son `react` y `react-dom` `^17 || ^18 || ^19`. `date-fns`, `@date-fns/tz` y
  `@types/react` son peers marcadas como opcionales.
- Cada punto de entrada de componente exporta un namespace de partes (`Dialog.Root`,
  `Dialog.Trigger`, …), los tipos de props y de estado de esas partes, y namespaces de los atributos
  de datos y las variables CSS que establecen las partes.

**Estado al 2026-12-03: `Button` ya no es un _pass-through_.** Además de su estilo, añade dos props
propias, `variant` y `size`, que el responsable pidió explícitamente; la decisión está en el
[ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md). Las demás props,
la ref, el estado y los atributos de datos siguen siendo los de Base UI.

**Estado al 2026-12-04: `Input` tampoco es un _pass-through_.** Recibió estilos y una prop propia,
`leadingIcon`, que el responsable aprobó explícitamente. Sigue el patrón del ADR 0011, así que no
requiere un registro nuevo (regla 5); está descrita en
[`packages/react/README.md`](../../packages/react/README.md). Los otros 40 módulos siguen siendo
reexportaciones sin cambios.

La tensión: la petición era incorporar todos los componentes a la vez, antes de que exista un
sistema de tokens o cualquier decisión visual. Envolver cada parte en un componente propio
implicaría escribir unas 38 superficies de props sin nada que poner en ellas, y cada una parecería
deliberada.

## Decisión

1. `@ds/react` depende de `@base-ui/react` en `^1.9.0`, como `dependency`, no como peer. Un
   consumidor instala `@ds/react` y nunca menciona Base UI.
2. Cada uno de los 38 puntos de entrada de componentes y las 4 utilidades documentadas tiene un
   módulo en `packages/react/src/` que reexporta ese punto de entrada completo (`export *`). El
   barrel del paquete reexporta cada módulo.
3. `./types`, `./unstable-use-media-query` y `./internals/*` no se reexportan.
4. El código de aplicación y las stories importan desde `@ds/react` o desde el módulo, nunca
   directamente desde `@base-ui/react`. El módulo es el _seam_ donde un componente deja de ser un
   _pass-through_.
5. Un módulo deja de ser un _pass-through_ componente por componente, cuando ese componente recibe
   estilos, una API acotada o props propias. Ese cambio se hace en el módulo y no requiere un registro nuevo salvo
   que cambie las reglas 1 a 4.

## Contrato

| Aspecto                                      | Dónde                                                                                                                       |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| La dependencia y su rango                    | `packages/react/package.json`                                                                                               |
| Un módulo _seam_ por punto de entrada        | `packages/react/src/`                                                                                                       |
| La superficie pública                        | `packages/react/src/index.ts`                                                                                               |
| El primer módulo con props propias (regla 5) | `packages/react/src/button/Button.ts` ([ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)) |
| Cumplimiento                                 | `pnpm typecheck` (dentro de `pnpm verify`, CI).                                                                             |

Nada hace cumplir la regla 4, y nada comprueba que el conjunto de módulos coincida con el conjunto
de puntos de entrada de Base UI.

## Consecuencias

**Positivas**

- Los 38 componentes se pueden importar desde `@ds/react` y previsualizar hoy, con el
  comportamiento y la accesibilidad de Base UI sin modificar.
- Aquí no se escribió ninguna prop, parte ni estado, así que nada en la superficie pública es una
  suposición.
- Cada componente tiene un archivo que cambiar cuando recibe estilos, así que adoptar una apariencia
  no mueve ninguna ruta de importación.

**Negativas / compromisos**

- La API pública de `@ds/react` es actualmente la API de Base UI. Un _breaking change_ upstream es un
  _breaking change_ aquí, y los nombres de las partes (`Root`, `Popup`, `Positioner`) son los suyos,
  no elegidos por nosotros.
- Los componentes se publican sin estilos. Las partes cuyo tamaño proviene por completo del CSS (la
  pista y el control del slider, el control del switch, los indicadores de progress y meter, el
  separator, la barra de desplazamiento de scroll-area) se renderizan sin área visible hasta que
  existan estilos.
- `export *` reenvía todo lo que exporta un punto de entrada. Un nombre que Base UI añada a un punto
  de entrada en una versión menor pasa a ser API pública de `@ds/react` sin ningún cambio en este
  repositorio.
- **Fallo silencioso:** un componente que Base UI añada en una versión posterior no obtiene módulo,
  y ningún control informa del hueco. Una importación directa desde `@base-ui/react` en el código de
  aplicación resuelve y pasa la comprobación de tipos, así que saltarse el _seam_ también es
  silencioso.
- Acotar la superficie más adelante (regla 5) es un _breaking change_ para todo lo que ya use la
  parte o la prop que se elimine.

## Alternativas consideradas

**Reexportar la raíz de Base UI desde el barrel en una sola línea**, sin módulo por componente.
Rechazada porque no habría ningún archivo al que asociar los estilos de un componente, y añadir uno
más adelante mueve la importación para todos los consumidores de la ruta profunda.

**Escribir ahora un componente envoltorio por parte**: rechazada en esta fase; sin tokens ni
decisiones visuales no hay nada que un envoltorio pueda aportar, y 38 superficies de props escritas a
mano se leerían como decididas cuando ninguna lo estaba.
