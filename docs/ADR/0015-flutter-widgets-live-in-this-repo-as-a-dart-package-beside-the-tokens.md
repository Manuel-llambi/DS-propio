# ADR 0015 — Los widgets de Flutter viven en este repositorio, como un paquete Dart junto al de tokens

- **Status:** Draft
- **Fecha:** 2026-12-11
- **Responsables:** Manuel Aguilar
- **Etiquetas:** components, packaging
- **Relacionados:** [ADR 0003 — `@ds/react` depende de `@base-ui/react` y reexporta sin cambios cada punto de entrada de componente](./0003-the-library-re-exports-base-ui-entry-points-unchanged.md), [ADR 0006 — La superficie de props de `@ds/react` es un catálogo generado, versionado y verificado en CI](./0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md), [ADR 0013 — Los tokens también se compilan en un paquete Dart, generado y versionado, que solo alimenta componentes de UI](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md), [ADR 0016 — Los widgets de Flutter se revisan en una app de Widgetbook](./0016-flutter-widgets-are-reviewed-in-a-widgetbook-app.md)

## Contexto

La app Flutter Ciudad de hábitos necesita widgets que repliquen los componentes de `@ds/react`. Lo que
es cierto hoy:

- El paquete `ds_tokens` (ADR 0013) existe en `packages/tokens_dart/`, y la app lo consume con una
  dependencia `path:` desde el 2026-12-10.
- Cada módulo de `@ds/react` tiene al lado un `<Name>.props.json` (su API, ADR 0006) y un
  `<Name>.style.json` (qué token va en cada parte, variante y estado, ADR 0014): 39 contratos con 322
  celdas, verificados en CI.
- El ADR 0014, regla 8, permite que otra plataforma genere tests desde el contrato; no dice dónde
  viven esos tests.
- La app no tiene CI: no hay `.github/workflows` en su repositorio (verificado el 2026-12-11). Lo que
  viva solo en la app se verifica en la máquina de quien la corre.
- La app y `ds_tokens` dependen de `material_ui` ^1.1.0, el paquete donde vive hoy Material para
  Flutter.

El 2026-12-11 el responsable decidió que los widgets viven en este repositorio, no en la app.

La restricción: un test que compara un widget con su contrato solo protege si corre en el mismo lugar
y en el mismo momento en que el contrato cambia. Si el widget vive en otro repositorio, un cambio de CSS
entra a `main` sin que nadie vea que el widget quedó viejo.

## Decisión

1. Los widgets de Flutter viven en un paquete Dart en `packages/ui_dart/`, llamado `<name>_ui` con
   `name` de `/ds.config.json` (hoy `ds_ui`). Depende de `<name>_tokens` con una dependencia `path:`.
2. Cada widget replica un componente de `@ds/react` y se llama `<Prefix><Name>` (hoy `DsButton`). Sus
   props propias tienen los mismos nombres y valores que las de `<Name>.props.json` (`variant`,
   `size`).
3. El comportamiento (foco, teclado, gestos, accesibilidad) lo dan los widgets de Material de
   `material_ui`, igual que Base UI en la web (ADR 0003). Agregar otra dependencia en tiempo de
   ejecución necesita un registro.
4. El estilo de un widget sale solo de `<name>_tokens` y de las celdas de su `<Name>.style.json`. Un
   widget no contiene colores, medidas ni duraciones literales.
5. Un widget se construye cuando un reporte de pantalla lo necesita, no antes. No se replican los 39
   componentes de una vez.
6. Cada widget tiene tests generados desde su `<Name>.style.json`, uno por celda que el widget
   implementa, que fallan si el widget usa otro token. Un check falla si los tests generados no
   coinciden con los contratos.
7. CI instala Flutter y ejecuta `flutter analyze` y `flutter test` sobre el paquete.
8. `pnpm init-ds` renombra también este paquete y su prefijo de clase.
9. La app consume `<name>_ui` como consume `<name>_tokens`: con `path:` mientras no se decida cómo se
   versionan los paquetes Dart.

## Contrato

Ninguno de estos artefactos existe todavía; por eso el registro es **Draft**.

| Aspecto                                 | Ubicación                                                                                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| El paquete                              | `packages/ui_dart/` — por crear                                                                                                                      |
| De dónde sale el estilo                 | `packages/react/src/<entry>/<Name>.style.json` ([ADR 0014](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md)) |
| De dónde sale la API                    | `packages/react/src/<entry>/<Name>.props.json` ([ADR 0006](./0006-the-prop-surface-is-a-generated-catalogue-checked-in-ci.md))                       |
| Generador de tests y su check (regla 6) | Un script en `scripts/` — por crear                                                                                                                  |
| Aplicación de la regla 7                | [`.github/workflows/verify.yml`](../../.github/workflows/verify.yml) — por ampliar                                                                   |
| Aplicación de la regla 8                | [`scripts/init-ds.mjs`](../../scripts/init-ds.mjs) — por ampliar                                                                                     |

## Consecuencias

**Positivas**

- Un cambio en un CSS Module regenera el contrato, y el test del widget que lo usa falla en el mismo
  PR, antes del merge.
- La app deja de tener componentes propios para lo que el DS ya cubre: los importa.
- Los widgets reciben la misma API que los componentes de React, así que un reporte de pantalla habla
  de los mismos nombres en las dos plataformas.

**Negativas / compromisos**

- El repositorio del DS mantiene dos librerías de componentes, React y Flutter, con dos toolchains.
- Un cambio de estilo pensado para la web obliga a actualizar el widget en el mismo PR, aunque nadie
  esté usando Flutter en ese momento.
- La regla 5 deja el paquete incompleto a propósito: un componente que existe en React puede no
  existir en Flutter, y nada lo marca salvo su ausencia.
- Iterar un widget desde la app es más lento: cada cambio pasa por un PR del DS.
- Material no tiene un equivalente exacto de cada componente de Base UI; donde no exista, el widget
  arma el comportamiento a mano, y ese código no tiene una fuente que lo verifique.
- **Fallo silencioso:** los tests generados verifican solo las celdas que el widget dice implementar.
  Una celda del contrato que el widget ignora (por ejemplo, un estado que nunca dibuja) no falla nada;
  el widget se ve incompleto y todos los gates siguen verdes.

## Alternativas consideradas

**Los widgets en la app (`lib/ui/ds/`)**: se itera más rápido, en un solo repositorio. Se descartó
porque la app no tiene CI y los widgets podrían desviarse del DS sin que nada lo detecte, que es el
problema de las copias a mano que resolvió el ADR 0013.

**Generar los widgets completos desde el contrato**: sin agente ni código escrito a mano. Se descartó
porque el ADR 0014, regla 8, deja fuera generar componentes desde el contrato, y porque el contrato no
describe el comportamiento.
