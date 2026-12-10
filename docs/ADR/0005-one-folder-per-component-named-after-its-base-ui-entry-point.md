# ADR 0005 — Una carpeta por componente, nombrada según su punto de entrada de Base UI

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** componentes
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0012 — `TextArea` es un módulo propio sobre un `<textarea>` nativo, no un eje de `Input`](./0012-textarea-is-its-own-module-over-a-native-textarea-not-an-input-axis.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)

## Contexto

`packages/react/README.md` indicaba como sin decidir la estructura de carpetas y la nomenclatura de
archivos bajo `src/`, con la advertencia de no dejar que el primer archivo fijara la convención por
accidente. El 2026-11-14 llegaron 42 módulos a la vez (38 componentes y 4 utilidades, véase
[ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)), así que la estructura
que usen es la convención a partir de ese momento.

Dos restricciones existentes influyen en ello. `apps/storybook/.storybook/main.ts` aplica el glob
`packages/react/src/**/*.stories.@(ts|tsx)`, y `apps/storybook/README.md` exige que una story esté
junto al componente que documenta.

## Decisión

1. Cada módulo vive en `packages/react/src/<entry>/`, donde `<entry>` es el nombre en kebab-case del
   punto de entrada de Base UI que cubre (`alert-dialog`, `number-field`).
2. El archivo del módulo se nombra según la exportación principal de ese punto de entrada, con las
   mayúsculas y minúsculas propias de esa exportación: `AlertDialog.ts`, `OTPField.ts`,
   `useRender.ts`.
3. La story es `<Name>.stories.tsx` en la misma carpeta. Las utilidades que no tienen nada que
   renderizar no tienen story.
4. Los archivos que pertenecen a un componente (su hoja de estilos, sus tests) van en la carpeta de
   ese componente.
5. `packages/react/src/index.ts` tiene una línea `export *` por módulo y nada más.

## Contrato

| Aspecto            | Dónde                                                    |
| ------------------ | -------------------------------------------------------- |
| La estructura      | `packages/react/src/`                                    |
| El barrel          | `packages/react/src/index.ts`                            |
| El glob de stories | `apps/storybook/.storybook/main.ts`                      |
| Cumplimiento       | Ninguno. La estructura es una convención, no un control. |

## Consecuencias

**Positivas**

- El nombre de una carpeta corresponde uno a uno con una página de la documentación de Base UI y con
  una subruta de importación, así que la referencia upstream de cualquier módulo se encuentra sin
  una tabla de correspondencias.
- Los archivos de un componente permanecen juntos, que es lo que suponen el glob de stories y el
  README de Storybook.

**Negativas / compromisos**

- La estructura es plana: 42 carpetas bajo `src/` sin agrupación por tipo. Agruparlas más adelante
  mueve todas las rutas.
- Los nombres de carpeta siguen la nomenclatura upstream. Si el sistema más adelante nombra un
  componente de forma distinta a Base UI, la carpeta o bien conserva un nombre que ya no coincide con
  la exportación o bien se renombra, rompiendo la regla 1.
- **Fallo silencioso:** nada comprueba la convención. Un módulo añadido fuera de ella, o uno que
  quede fuera del barrel, pasa la comprobación de tipos y se construye.
