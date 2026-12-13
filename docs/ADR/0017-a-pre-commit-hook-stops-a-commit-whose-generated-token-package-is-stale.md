# ADR 0017 — Un hook pre-commit frena el commit cuyo paquete de tokens generado quedó desactualizado

- **Status:** Accepted
- **Fecha:** 2026-12-13
- **Responsables:** Manuel Aguilar
- **Etiquetas:** tokens, governance, tooling
- **Relacionados:** [ADR 0013 — Los tokens también se compilan en un paquete Dart, generado y versionado, que solo alimenta componentes de UI](./0013-tokens-also-build-to-a-dart-package-for-ui-components.md)

## Contexto

Cuando cambia un token en `packages/tokens/tokens/*.json`, alguien tiene que acordarse de correr
`pnpm build`. Lo que es cierto hoy, relevado en el repositorio el 2026-12-13:

- El build de tokens es un solo script de Node sin dependencias
  ([`packages/tokens/scripts/build.mjs`](../../packages/tokens/scripts/build.mjs)). Lee el resolver,
  17 archivos `*.tokens.json` y `ds.config.json`, y escribe `build/tokens.css` y
  `packages/tokens_dart/lib/**`. Es determinista: ordena por code point y no escribe rutas ni fechas.
- `tokens.css` no se versiona (`build/` está en `.gitignore`). Lo único generado que entra a git es el
  paquete Dart, porque pub instala una dependencia `git:` sin ejecutar Node (ADR 0013). Por eso, el
  único olvido que llega a un commit es el paquete Dart desactualizado.
- `pnpm tokens-dart:check` (`build.mjs --check`) genera en memoria y falla si lo versionado difiere.
  Corre en CI, en los jobs `verify` e `init-ds`. Hoy el olvido se detecta recién ahí, después del push.
- Medido localmente: `pnpm --filter @ds/tokens build` tarda unos 2,8 s, casi todo en el arranque de
  pnpm. `node packages/tokens/scripts/build.mjs --check` tarda unos 0,5 s.
- El repositorio no tiene herramientas de hooks (husky, lefthook, simple-git-hooks, lint-staged), ni
  script `prepare`, ni `core.hooksPath`. Tampoco tiene un watcher de archivos. Node es `>=20` y
  `.nvmrc` fija 24.
- `pnpm init-ds` reescribe archivos `.mjs`, `.json`, `.yaml` y `.dart`, entre otros, y salta `build/`
  ([`scripts/init-ds.mjs`](../../scripts/init-ds.mjs)). El job `init-ds` de CI lo corre y después
  `pnpm verify`, que incluye `tokens-dart:check`.

La restricción: la red tiene que actuar antes del commit, sin cambiar lo que la persona revisó. Un
robot que regenera y commitea en CI quedó descartado por el responsable, porque lo que se mergea
dejaría de ser exactamente lo revisado.

## Decisión

1. Un hook `pre-commit` versionado en el repositorio corre cuando el commit incluye un cambio en las
   fuentes de los tokens, en su build o en el paquete Dart generado.
2. Si el paquete Dart versionado no coincide con lo que generaría el build, el hook lo regenera,
   **frena el commit** y avisa qué archivos cambiaron. Nunca agrega archivos al commit por su cuenta:
   la persona revisa lo regenerado, lo suma y vuelve a commitear.
3. El hook es un script propio de Node, sin dependencias nuevas. Se instala con el script `prepare`
   de la raíz, que apunta `core.hooksPath` a la carpeta de hooks versionada. Quien clona el
   repositorio lo recibe con `pnpm install`. Si la carpeta no es un repositorio git, la instalación no
   hace nada y no falla.
4. `pnpm tokens-dart:check` en CI sigue siendo la barrera final. El hook es una comodidad local y no
   reemplaza ese chequeo.

Corolario: todo archivo generado y versionado que se sume en el futuro entra en la regla 1, o queda
cubierto solo por CI. Hay que elegir eso en el momento de sumarlo, no dejarlo implícito.

## Contrato

Las cuatro reglas están mecanizadas y la barrera final corre en CI; por eso el registro es **Accepted**.

| Aspecto          | Ubicación                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| El hook          | [`.githooks/pre-commit`](../../.githooks/pre-commit), que llama a [`scripts/pre-commit.mjs`](../../scripts/pre-commit.mjs)              |
| La instalación   | [`scripts/install-git-hooks.mjs`](../../scripts/install-git-hooks.mjs), ejecutado por `prepare` en [`package.json`](../../package.json) |
| La comparación   | [`packages/tokens/scripts/build.mjs`](../../packages/tokens/scripts/build.mjs) `--check`                                                |
| La barrera final | `pnpm tokens-dart:check`, en los jobs `verify` e `init-ds` de [`verify.yml`](../../.github/workflows/verify.yml)                        |

## Consecuencias

**Positivas**

- El olvido de `pnpm build` se detecta en la máquina, antes del push, y no en CI.
- Lo que se commitea es siempre lo que la persona vio: el hook nunca escribe en el commit.
- No suma dependencias: es Node, que el repositorio ya exige.

**Negativas / compromisos**

- **Commits más lentos.** Medido el 2026-12-13: todo commit suma unos 0,6 s, lo que tarda en arrancar
  Node para mirar qué se preparó, aunque no toque tokens. Un commit que toca tokens suma alrededor de
  1,1 s, y unos 3 s más cuando hay que regenerar. Cuando el paquete estaba desactualizado, hay que
  hacer un paso más: revisar, sumar y commitear de nuevo.
- **Se puede saltear.** `git commit --no-verify` lo omite, y también una herramienta que commitea sin
  hooks. Eso falla en silencio en la máquina; lo ataja recién CI.
- **Compara el disco, no lo preparado.** El build lee los JSON tal como están en el disco. Si hay un
  cambio de token sin preparar para el commit, el hook compara contra esa versión y puede dejar pasar
  un paquete que no coincide con lo commiteado. Esto también lo ataja recién CI.
- **Instalación implícita.** Si alguien instala sin correr scripts (`pnpm install --ignore-scripts`) o
  ya usa su propio `core.hooksPath`, el hook no corre y nada lo avisa.
- **Código propio que mantener.** Un script de hook propio es código del repositorio, con sus casos
  borde. Una herramienta de hooks los resolvería por nosotros.

## Alternativas consideradas

**Una herramienta de hooks (husky, lefthook, simple-git-hooks)**: resuelven la instalación y varios
hooks a la vez. Para un solo hook que llama a un script de Node, suman una dependencia sin aportar
nada que `core.hooksPath` no haga.

**Que el hook sume los archivos regenerados al commit**: es más cómodo, pero si hay cambios de tokens
sin preparar, el paquete Dart entraría al commit generado desde una versión que no se commitea. El
responsable eligió frenar y avisar.

**Que CI regenere y commitee en la rama**: descartado por el responsable, porque lo mergeado dejaría
de ser exactamente lo revisado.
