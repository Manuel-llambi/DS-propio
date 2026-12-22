# ADR 0013 — Los tokens también se compilan en un paquete Dart, generado y versionado, que solo alimenta componentes de UI

- **Status:** Accepted
- **Fecha:** 2026-12-10
- **Responsables:** Manuel Aguilar
- **Etiquetas:** tokens, packaging
- **Relacionados:** [ADR 0007 — Los tokens se escriben como JSON DTCG 2025.10, un archivo por colección](./0007-tokens-are-authored-as-dtcg-json-one-file-per-collection.md), [ADR 0008 — Dos niveles de tokens: el color semántico referencia primitivos](./0008-two-token-tiers-semantic-colour-references-primitives.md), [ADR 0009 — Los tokens se compilan en una sola stylesheet de custom properties, y el tema es un atributo en el elemento raíz](./0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md), [ADR 0014 — El estilo de cada componente se extrae de su CSS Module a un contrato generado, uno por componente](./0014-each-component-style-is-extracted-from-its-css-module-to-a-generated-contract.md), [ADR 0015 — Los widgets de Flutter viven en este repositorio, como un paquete Dart junto al de tokens](./0015-flutter-widgets-live-in-this-repo-as-a-dart-package-beside-the-tokens.md), [ADR 0017 — Un hook pre-commit frena el commit cuyo paquete de tokens generado quedó desactualizado](./0017-a-pre-commit-hook-stops-a-commit-whose-generated-token-package-is-stale.md), [ADR 0021 — Los roles tipográficos son tokens compuestos `typography`](./0021-typography-roles-are-composite-tokens-aliasing-the-primitives-not-a-text-component.md)

## Contexto

El 2026-12-10 el responsable decidió que la app Ciudad de hábitos (Flutter) consuma los tokens de este
repositorio. Lo que es cierto hoy:

- [`packages/tokens/README.md`](../../packages/tokens/README.md), en "What is not decided", lista
  "Outputs beyond the stylesheet — typed constants, other platforms". El ADR 0009, regla 1, fija una
  sola salida: `build/tokens.css`, "y nada más".
- La app no depende de este repositorio: su `pubspec.yaml` no lo nombra. Sus estilos son constantes
  de Dart escritas a mano (`<app>/lib/ui/app_colors.dart`, `AppColors` y `AppShapes`). Desde el
  2026-12-09, parte de esas constantes son valores de este DS copiados a mano, con el nombre del token
  en un comentario (`color.surface.overlay`, `color.border.strong`, `shadow.xl`).
- Las copias ya divergen: la app conserva `radiusButton = 14`, mientras que el 2026-12-09 este DS
  llevó los controles a `radius.12` (PR #10). Nada en ninguno de los dos repositorios lo detecta.
- La fuente son 17 archivos DTCG y un resolver con un set (`base`) y un modifier (`theme`, contextos
  `light` y `dark`): 158 primitivos de color, 51 roles de color por tema, y 110 tokens en las demás
  colecciones, contados en los archivos el 2026-12-10.
- Pub, el gestor de paquetes de Dart, instala una dependencia `git:` copiando el repositorio; no
  ejecuta Node. Un archivo generado que no esté en git no le llega a la app.
- El codemod de branding (`scripts/init-ds.mjs`) reescribe archivos `.ts`, `.tsx`, `.css`, `.md` y
  otros de la web; no recorre `.dart` ni `.yaml`.
- El arte del juego (edificios, árboles, terreno) lo dibuja Flame con sus propios colores de escena;
  el responsable lo dejó fuera de este paquete.

La restricción: la app necesita valores tipados en Dart, el build actual solo sabe escribir CSS, y una
segunda salida que se desincronice de la primera reproduce exactamente el problema de las copias a
mano que viene a resolver.

## Decisión

1. El build de `@ds/tokens` lee el mismo resolver y, además de `build/tokens.css`, genera un paquete
   Dart en `packages/tokens_dart/`. El nombre del paquete es `<name>_tokens`, con `name` tomado de
   `/ds.config.json`; hoy, `ds_tokens`.
2. Los archivos Dart generados se versionan en git y nunca se editan a mano. Un check compara lo
   versionado con lo que generaría el build y falla con código distinto de cero si difieren; corre en
   `pnpm verify` y en CI.
3. La superficie pública del paquete son los roles de color semánticos y todas las colecciones que no
   son color. Los primitivos de color son privados de la librería: los roles los referencian, pero un
   consumidor no puede importarlos. El paquete alimenta componentes de UI; los colores de escena del
   juego no son su consumidor.
4. Un rol se emite como referencia a su primitivo privado, no como literal, igual que la regla 3 del
   ADR 0009.
5. Cada contexto del modifier `theme` es una instancia de una sola clase de colores que extiende
   `ThemeExtension`; el contexto por defecto del resolver (`light`) es la instancia por defecto. Cambiar
   de tema es cambiar de instancia, no de clase.
6. Cada colección es una clase, y cada ruta un miembro en camelCase dentro de ella. Los tipos se
   mapean así: `color` → `Color`; `dimension` en `px` → `double` en píxeles lógicos (1 px = 1 px
   lógico); `number` → `double`; `fontWeight` → `FontWeight`; `fontFamily` → `String`, la primera
   familia; `duration` → `Duration`; `shadow` → `List<BoxShadow>`.
7. El build falla, con código distinto de cero, en todos los casos de la regla 8 del ADR 0009 y,
   además, si dos rutas producirían el mismo identificador de Dart.
8. CI instala Flutter y ejecuta `flutter analyze` sobre el paquete generado. `dart analyze` no alcanza: el
   paquete depende de tipos de Flutter.
9. `pnpm init-ds` renombra también el paquete Dart: recorre los `.dart` y `.yaml` del paquete, igual
   que el resto de los archivos que lleva el prefijo.

## Contrato

Las nueve reglas están mecanizadas, y las que no producen un error de compilación corren en CI; por
eso el registro es **Accepted**.

| Aspecto                                 | Ubicación                                                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El build (segundo emisor)               | [`packages/tokens/scripts/build.mjs`](../../packages/tokens/scripts/build.mjs), `buildTokensDart`, ejecutado por `pnpm build`                                             |
| El paquete generado                     | [`packages/tokens_dart/`](../../packages/tokens_dart/README.md); lo generado es todo `lib/`                                                                               |
| Aplicación de la regla 2                | `pnpm tokens-dart:check` (`build.mjs --check`), en `pnpm verify` y en el job `verify` de [`.github/workflows/verify.yml`](../../.github/workflows/verify.yml)             |
| Aplicación de las reglas 3 a 7          | [`tests/tokens-build.test.mjs`](../../tests/tokens-build.test.mjs), "Dart output"                                                                                         |
| Aplicación de la regla 8                | El job `dart` de [`.github/workflows/verify.yml`](../../.github/workflows/verify.yml): `flutter pub get` y `flutter analyze` sobre el paquete                             |
| Aplicación de la regla 9                | [`scripts/init-ds.mjs`](../../scripts/init-ds.mjs), su prueba [`tests/init-ds.test.mjs`](../../tests/init-ds.test.mjs), y el job `init-ds` de CI con la matriz de nombres |
| Qué queda sin decidir de la salida Dart | [`packages/tokens/README.md`](../../packages/tokens/README.md), "What is not decided"                                                                                     |

## Consecuencias

**Positivas**

- La app deja de copiar valores: un cambio de token llega a Flutter por el mismo build que llega a la
  web, y el check de la regla 2 impide que la salida Dart quede vieja.
- Los dos niveles del ADR 0008 se mantienen en Dart: un rol sigue apuntando a su primitivo.
- La app puede consumir el paquete por `path:` mientras se desarrolla, y por `git:` con un tag cuando
  se estabilice, sin publicar en ningún registro.

**Negativas / compromisos**

- El paquete depende de `material_ui` (^1.1.0), donde vive hoy `ThemeExtension`, y por eso exige Flutter
  3.47 o posterior. La app ya depende de la misma versión; una app que use otra no puede consumirlo.
- El repositorio pasa a ser multilenguaje: CI necesita el SDK de Dart, y quien trabaje en tokens
  necesita entender dos salidas.
- El script propio crece: cada tipo DTCG nuevo ahora exige saber imprimirlo en CSS y en Dart.
- Los archivos generados en git suman diffs y conflictos en cada cambio de token.
- Cierra el uso de los primitivos desde Dart: la escena del juego no puede referenciarlos y sigue con
  sus propios colores. Si el arte del juego quisiera la misma paleta, hace falta otro registro.
- Se publican colecciones sin un equivalente claro en Flutter (`breakpoint`, `z-index`,
  `panel-width`); nada indica cuáles usar.
- "1 px = 1 px lógico" es una equivalencia, no una medición: si la web pasa a `rem` (consecuencia del
  ADR 0009), las dos salidas dejan de expresar lo mismo.
- No se decide aquí cómo se versiona el paquete Dart (versión en `pubspec.yaml`, tags).
- **Fallo silencioso:** si `pnpm init-ds` no se amplía (regla 9), el branding deja el paquete Dart con
  el nombre viejo, todo compila, y la app sigue importando `ds_tokens`. Y nada obliga a la app a usar
  el paquete: una constante copiada a mano en la app pasa todos los gates de los dos repositorios.

## Alternativas consideradas

**Style Dictionary u otra herramienta con salida Flutter**: la ruta habitual para varias plataformas.
No se adoptó por la misma razón que en el ADR 0009: ninguna lee el documento del resolver, y el build
propio ya resuelve sets y modifiers.

**Que la app lea el JSON de tokens en tiempo de compilación** (por ejemplo, con `build_runner`): la
generación quedaría en la app. Se descartó porque cada consumidor tendría que reimplementar el resolver
y sus reglas de fallo, y la fuente de verdad dejaría de producir su propia salida verificada.

**Exponer también los primitivos**: permitiría que la escena del juego use la paleta. El responsable
lo descartó: el paquete alimenta componentes de UI, y un primitivo público invita a saltarse el rol,
como ya advierte el ADR 0009 para la web.
