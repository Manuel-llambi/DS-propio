# ADR 0022 — `Badge` es un módulo propio no interactivo, con una sola apariencia y una prop `icon`, sin Base UI debajo

- **Status:** Draft
- **Fecha:** 2026-12-23
- **Responsables:** Manuel Aguilar
- **Etiquetas:** componentes
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0010 — Los iconos vienen de Lucide](./0010-icons-come-from-lucide.md), [ADR 0011 — `Button` recibe sus primeras props propias, `variant` y `size`, y las expresa como atributos `data-<dataPrefix>-*`](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md), [ADR 0015 — Los widgets Flutter viven en este repositorio](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0019 — La casilla dentro de un pill es un módulo propio, no un `Badge`](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md), [ADR 0020 — `Card` es una superficie genérica propia](./0020-card-is-a-generic-surface-with-variant-and-tone-not-a-habit-card.md), [ADR 0021 — Los roles tipográficos son tokens compuestos](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)

## Contexto

La tarjeta de hábito de la pantalla de inicio muestra una pastilla con un icono y un dato («Piso 3»,
«Techado»). La evidencia está en el informe [0006 — Badge](../research/0006-badge.md). Lo que obliga
a decidir es esto:

- El informe de pantalla `home / Drawer desplegado` (Figma, nodo `122:2314`, fila 14) la marca como
  🔴 Falta.
- `@base-ui/react@1.9.0` no exporta badge, chip, tag ni pill. Como `Card`, sería un módulo sin un
  componente de Base UI debajo, fuera de las reglas 1 a 5 del
  [ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md).
- El [ADR 0019](./0019-a-checkbox-inside-a-pill-is-its-own-module-composing-base-ui-checkbox-not-a-badge.md)
  cerró un badge clicable y dejó un badge no interactivo para otro registro: este.
- En la captura hay una sola apariencia: fondo `#ffe3c7` muestreado, icono y texto casi negros en
  negrita, unos 80×28 px a 1x.
- `Input` ya resolvió un icono decorativo como prop propia: `leadingIcon: ReactNode`, en
  `aria-hidden`, expresado como `data-ds-icon`.

El responsable decidió el 2026-12-23 un badge genérico con una sola apariencia y una prop `icon`, un
espejo en Flutter y la tabla de tokens de la regla 7.

## Decisión

1. El badge es un módulo propio de `@ds/react` llamado `Badge`, en `packages/react/src/badge/`. Es
   genérico: no conoce pisos ni hábitos. El texto lo pone el consumidor como `children`.
2. `Badge` no es interactivo: no recibe foco y no tiene estados de hover, presionado ni
   deshabilitado. No compone ningún componente de Base UI ni añade dependencias en tiempo de
   ejecución. Renderiza un `<span>` por defecto y acepta `render` mediante `useRender`, como `Card`.
3. `Badge` tiene una sola apariencia. No tiene eje de tono, variante ni tamaño. Añadir uno es un eje
   nuevo (caso C de `ds-change`) y necesita una pantalla que lo pida y la aprobación del
   responsable.
4. `Badge` tiene una prop propia, `icon: ReactNode`, opcional, con el mismo contrato que
   `leadingIcon` de `Input`: va antes del texto, se envuelve en un elemento `aria-hidden`, y se
   expresa como `data-ds-icon` con `'leading'` cuando hay icono y `'none'` cuando no, siempre
   presente ([ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)).
5. El icono es decorativo: el texto del badge tiene que bastar por sí solo. Un badge solo con icono
   no tiene nombre accesible y no está soportado. Los iconos vienen de `lucide-react`
   ([ADR 0010](./0010-icons-come-from-lucide.md)).
6. `Badge` no anuncia nada a las tecnologías de asistencia: no tiene `role="status"` ni región
   viva. Si el consumidor necesita anunciar un cambio, lo hace fuera.
7. Los tokens son todos existentes, aprobados por el responsable el 2026-12-23, así que no hace
   falta un PR de tokens previo:
   - fondo `color.brand.subtle`; texto e icono `color.text.default`;
   - tipografía `typography.label.md`
     ([ADR 0021](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md));
   - padding vertical `spacing.4`, horizontal `spacing.12`; separación icono-texto `spacing.6`;
   - icono `size.16`; radio `radius.full`.
8. El fondo `color.brand.subtle` (`#ffe8da`) es algo más claro que la captura (`#ffe3c7`). La
   diferencia se acepta como está, frente a crear un token nuevo.
9. `Badge` tiene un widget espejo en `ds_ui`, `DsBadge`, en `packages/ui_dart/lib/src/badge/`, según
   el [ADR 0015](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md):
   la misma apariencia y un `icon` opcional, con estilos de `ds_tokens`. Va en un PR propio después
   del de React.

**No decidido** (preguntas abiertas, para el responsable):

- Modo oscuro: la captura no lo muestra. `color.brand.subtle` tiene valor oscuro, pero nadie lo
  revisó sobre este componente.
- Truncado de textos largos: la captura solo muestra textos cortos.

## Contrato

| Aspecto                          | Dónde                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------- |
| La evidencia                     | [`docs/research/0006-badge.md`](../research/0006-badge.md)                        |
| La propuesta visual              | Figma, sección `Badge / exploración`                                              |
| El módulo, su stylesheet y tests | `packages/react/src/badge/`                                                       |
| El widget Flutter (regla 9)      | `packages/ui_dart/lib/src/badge/`                                                 |
| La superficie de props (regla 4) | El `<Name>.props.json` generado del módulo, `pnpm prop-catalogue:check`           |
| Las props propias listadas       | [`packages/react/README.md`](../../packages/react/README.md) → «Props of our own» |

## Consecuencias

**Positivas**

- Cierra la fila 14 del informe y sirve a cualquier pantalla que necesite mostrar un dato corto.
- La API es una prop: poco que tipar, documentar y mantener.
- El tamaño y la separación del icono los fija el sistema, no cada consumidor.

**Negativas / compromisos**

- **Coste:** como `Card`, no hay upstream que aporte accesibilidad; el componente y sus tests son
  nuestros, y de Base UI solo llega `useRender` (regla 2).
- **Coste:** dos implementaciones (React y Flutter) que mantener alineadas a mano.
- **Lo que cierra:** tonos de estado (éxito, alerta, peligro) hasta que una pantalla los pida. La
  primera que los necesite abre un registro, no un valor suelto.
- **Lo que cierra:** un badge clicable; eso sigue cerrado por el ADR 0019.
- **Fallo silencioso:** el fondo sigue a `color.brand.subtle` (regla 8). Si alguien lo cambia para
  otro componente, el badge cambia con él y nada avisa.
- **Fallo silencioso:** un consumidor puede pasar un badge solo con icono, o con un icono que diga
  algo que el texto no dice. Pasa todos los checks del repositorio y deja a un lector de pantalla
  sin la información (regla 5).
- **Fallo silencioso:** un consumidor puede envolver `Badge` en un enlace o un botón para hacerlo
  clicable. Funciona, pero el estilo no tiene foco ni hover y nada lo avisa.

## Alternativas consideradas

**Sin props propias, con el icono como `children`.** Una API más chica. No se eligió: cada
consumidor fijaría el tamaño del icono y su separación, y el badge divergiría entre pantallas.

**Un eje `tone` desde el principio** (`neutral`, `brand`, `success`, `warning`, `danger`). Más
flexible. El responsable lo descartó el 2026-12-23: solo hay evidencia de una apariencia, y los
demás valores serían tokens elegidos sin una pantalla que los pida.

**Solo React por ahora, sin `DsBadge`.** Un trabajo más chico. El responsable lo descartó el
2026-12-23: la pantalla es de la app Flutter, y sin el widget la fila 14 sigue abierta allí.
