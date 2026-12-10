# ADR 0004 — Los estilos de los componentes se escriben como CSS Modules

- **Status:** Draft
- **Fecha:** 2026-11-14
- **Responsables:** cris
- **Etiquetas:** componentes, estilos
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)

## Contexto

`packages/react/README.md` indicaba que el enfoque de estilos estaba sin decidir, a resolver cuando
el primer componente obligara a planteárselo. El 2026-11-14 los 38 componentes de Base UI se
incorporaron a `packages/react/src/` como reexportaciones sin estilos
([ADR 0003](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md)), así que el siguiente
cambio en cualquiera de ellos es un cambio de estilos y necesita un enfoque que seguir.

Lo que es cierto hoy:

- Los componentes de Base UI aceptan un `className` en cada parte y exponen el estado mediante
  atributos de datos y variables CSS. No incluyen estilos.
- La documentación incluida con `@base-ui/react@1.9.0` presenta cada demo en dos formas, Tailwind y
  CSS Modules.
- La aplicación de previsualización se construye con Vite, que gestiona `*.module.css` sin añadir
  dependencias.
- Todavía no existe ninguna hoja de estilos en `packages/react/`, y `packages/tokens` no produce
  nada, así que no hay ningún token que consumir.

**Estado de la implementación (2026-12-03): un módulo lo implementa.** `Button` es el primer
componente estilizado: su CSS Module está junto al módulo, `withClassName` le aplica la clase a la
parte de Base UI sin cambiar sus props, y `css-modules.d.ts` declara el tipo de la importación.
Desde el 2026-12-03 `Button` tiene además dos props propias, `variant` y `size`, que llegan a la hoja
de estilos como atributos `data-ds-*` y no como clases
([ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)). El
registro sigue en **Draft**: un solo componente piloto no prueba la convención para las partes de un
namespace, ningún control hace cumplir la regla 2, y las consecuencias que deja abiertas (el build de
publicación, la forma soportada de reestilizar una parte) no están resueltas. Como en el ADR 0003 y
el ADR 0006, que también están mecanizados, promoverlo es decisión del responsable.

## Decisión

1. Los estilos de un componente se escriben en un CSS Module situado junto al módulo del componente.
2. No se añade a `@ds/react` ningún runtime de estilos ni framework de clases utilitarias.
3. Cómo lee los tokens una hoja de estilos no se decide aquí. Se decide junto con el sistema de
   tokens, en su propio registro.

## Contrato

| Aspecto                                         | Ubicación                                                                                                                        |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| La primera hoja de estilos (regla 1)            | [`packages/react/src/button/Button.module.css`](../../packages/react/src/button/Button.module.css)                               |
| Cómo recibe la clase una parte de Base UI       | [`packages/react/src/internal/withClassName.tsx`](../../packages/react/src/internal/withClassName.tsx)                           |
| El tipo de una importación `*.module.css`       | [`packages/react/src/css-modules.d.ts`](../../packages/react/src/css-modules.d.ts)                                               |
| Que el estilo no cambie la superficie de props  | `pnpm prop-catalogue:check` ([ADR 0006](./0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md))                      |
| Cómo llega una prop propia a la hoja de estilos | Atributos `data-<dataPrefix>-*`, no clases ([ADR 0011](./0011-button-variant-and-size-are-props-rendered-as-data-attributes.md)) |
| Aplicación de la regla 2                        | Ninguna. Nada impide añadir un runtime de estilos a `packages/react/package.json`.                                               |

## Consecuencias

**Positivas**

- Los nombres de clase tienen ámbito por archivo, así que los estilos de un componente no pueden
  colisionar con los de un consumidor.
- No se añade ninguna dependencia, y el enfoque coincide con una de las dos formas que documenta
  upstream.

**Negativas / compromisos**

- Publicar `@ds/react` requerirá un paso de build que compile los módulos y distribuya el CSS. Hoy
  el paquete no tiene build, así que esta decisión se suma a ese trabajo pendiente.
- Los nombres de clase con ámbito no son una API pública de estilos. A un consumidor que necesite
  reestilizar una parte hay que darle una forma soportada de hacerlo, y eso no está diseñado.
- **Fallo silencioso:** un CSS Module acepta cualquier valor. Hasta que existan tokens y un control
  verifique los valores hard-coded, una hoja de estilos llena de literales pasa todas las
  comprobaciones de este repositorio.

## Alternativas consideradas

**Tailwind**: la otra forma que documenta upstream. No se eligió: añade una dependencia y una
configuración que tendría que conectarse a un sistema de tokens que todavía no existe.

**CSS plano con clases nombradas a mano**: no se eligió; evitar colisiones pasa a ser una
convención de nombres que nada hace cumplir.
