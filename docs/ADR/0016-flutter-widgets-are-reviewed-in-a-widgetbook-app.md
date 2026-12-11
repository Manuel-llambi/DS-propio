# ADR 0016 — Los widgets de Flutter se revisan en una app de Widgetbook

- **Status:** Draft
- **Fecha:** 2026-12-11
- **Responsables:** Manuel Aguilar
- **Etiquetas:** components, packaging
- **Relacionados:** [ADR 0015 — Los widgets de Flutter viven en este repositorio, como un paquete Dart junto al de tokens](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0013 — Los tokens también se compilan en un paquete Dart, generado y versionado, que solo alimenta componentes de UI](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md)

## Contexto

Los componentes de `@ds/react` se revisan en Storybook ([`apps/storybook`](../../apps/storybook/README.md)):
una story por componente, junto al componente, con su variante y su tema. El ADR 0015 decide que los
widgets de Flutter viven en `packages/ui_dart/`; hoy no hay manera de verlos sin abrir la app Ciudad de
hábitos y navegar hasta la pantalla que los usa.

El 2026-12-11 el responsable pidió una forma de revisar los widgets de Flutter como revisa los de React.

Supuestos, a verificar al construir (no se midieron para este registro):

- Widgetbook es un paquete de código abierto para Flutter que arma un catálogo de widgets, con casos
  de uso, controles para cambiar props en vivo y selección de tema.
- Una app de Widgetbook es una app de Flutter común, que corre en el navegador (Flutter web), en
  escritorio o en un dispositivo.

La restricción: Storybook guarda las stories junto a cada componente. Con Flutter, poner los casos de
uso dentro de `packages/ui_dart/` haría que el paquete que consume la app dependa de Widgetbook.

## Decisión

1. Los widgets de `packages/ui_dart/` se revisan en una app de Widgetbook en `apps/widgetbook/`, que
   depende de `<name>_ui` y `<name>_tokens` con dependencias `path:`.
2. Los casos de uso viven en `apps/widgetbook/`, en una carpeta por widget. `packages/ui_dart/` no
   depende de Widgetbook.
3. Cada widget tiene un caso de uso por cada valor de cada eje de su `<Name>.props.json` (`variant`,
   `size`), y controles para sus props.
4. La app permite elegir el tema entre las instancias de `DsColors` (hoy `light` y `dark`).
5. Un widget nuevo en `packages/ui_dart/` llega con sus casos de uso en el mismo PR.
6. CI compila la app (`flutter build web`), así que un caso de uso que no compila hace fallar el
   build.
7. La app no se publica en ningún lado; se corre en local. Publicarla es otra decisión.

## Contrato

Ninguno de estos artefactos existe todavía; por eso el registro es **Draft**.

| Aspecto                  | Ubicación                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------- |
| La app                   | `apps/widgetbook/` — por crear                                                     |
| Cómo se corre            | Un script en el `package.json` raíz — por crear                                    |
| Aplicación de la regla 6 | [`.github/workflows/verify.yml`](../../.github/workflows/verify.yml) — por ampliar |
| El equivalente web       | [`apps/storybook/README.md`](../../apps/storybook/README.md)                       |

## Consecuencias

**Positivas**

- Se revisa un widget en todas sus variantes y en los dos temas sin abrir la app de hábitos.
- Quien conoce Storybook encuentra la misma forma de trabajar.
- La regla 6 detecta un caso de uso roto antes del merge.

**Negativas / compromisos**

- Una dependencia y una app más para mantener, con su propia versión de Flutter.
- Los casos de uso viven lejos del widget (regla 2), a diferencia de Storybook: es fácil olvidarlos, y
  la regla 5 depende de la revisión del PR, porque nada la verifica.
- La app no compara imágenes. Un widget que cambia de aspecto sin querer se ve solo si alguien lo
  mira. Los tests de captura (golden tests) quedan fuera de este registro.
- Cierra la opción de revisar los widgets dentro de Storybook: las dos librerías se revisan en dos
  herramientas.
- **Fallo silencioso:** la regla 3 se cumple con un caso de uso por valor de eje, pero los estados
  (hover, foco, deshabilitado) solo se ven si alguien los provoca a mano. Un estado mal dibujado pasa
  la compilación y la revisión casual.

## Alternativas consideradas

**Una app de galería propia, sin dependencias**: una lista de widgets en una app de Flutter simple. Se
descartó porque habría que construir a mano los controles y la selección de tema que Widgetbook ya da.

**Casos de uso junto a cada widget**, como Storybook: se descartó por la restricción del contexto; el
paquete que consume la app dependería de Widgetbook.

**Golden tests en lugar de una app**: verifican el aspecto en CI, pero no dejan explorar un widget con
controles. No se excluyen; complementan esta decisión y necesitan su propio registro.
