<!-- translation-of: a00f455065b5 -->
# El gate en tu máquina

Ejecuta el gate antes de hacer push y un pull request en rojo será raro. Al
final de esta página `specgate check` ejecuta tus tests, sabes cómo ejecutar
solo lo que toca un change, y un hook de git lo ejecuta por ti.

## Dile cuáles son tus tests

`init` y `adopt` guardan el comando de tests que encuentran (`npm test`,
`mvn test`, `gradle test`…) como `test_cmd:` en `harness.config.yaml`.
Defínelo o cámbialo, y también tu check de arquitectura si tienes uno:

```bash
specgate config set test_cmd "npm test"
specgate config set arch_cmd "npx depcruise src"
```

`--test-cmd` lo reemplaza para una sola ejecución:

```bash
specgate check --test-cmd "npm run test:unit"
```

## Ejecútalo

```bash
specgate check
```

Imprime una línea por etapa y, cuando falla, el hallazgo con su corrección.
El check de arquitectura y los tests se ejecutan en paralelo;
`specgate config set gate_parallel false` los ejecuta uno tras otro.

Compara los ids de requisito con la rama en la que harás merge, como hace CI:

```bash
specgate check --base origin/main
```

Dos ramas que añaden cada una un `REQ-012` con un título distinto fallan
aquí, antes del merge, con el siguiente id libre en ambos lados.

### La rama base

Todo comando que compara con una base —la comprobación de ids,
`check --affected`, los checks de calidad, `drift`, la evidencia— toma la
primera de:

1. `--base`, luego `SPECGATE_BASE`;
2. la rama a la que apunta una pull request en CI (`GITHUB_BASE_REF`,
   `CI_MERGE_REQUEST_TARGET_BRANCH_NAME`, `SYSTEM_PULLREQUEST_TARGETBRANCH`,
   `CHANGE_TARGET`);
3. `pr: base:` en `alm.config.yaml`;
4. gitflow: `develop` para una rama `feature/…` o `bugfix/…`, `main` (si no,
   `master`) para una `release/…` o `hotfix/…`;
5. la rama por defecto de origin, luego `main`, `master` o `develop`.

De ellas se queda con la primera que existe y comparte historia con HEAD, y
prefiere `origin/<rama>` a una copia local que va por detrás. Una base que
nombras (pasos 1 y 2) nunca se cambia por otra: si no está aquí, el gate lo
dice. Sin ninguna base, `check --ci` falla con `quality_base_unknown`: trae el
historial (`fetch-depth: 0`) o nombra la base.

Frente a la base, el gate también nombra lo que la rama cambia en un requisito
entregado (`contract_changed_on_branch`) y en los controles —el guard,
`.specgate/gate.yaml`, la evidencia, los ajustes de calidad, cómo se ejecutan
los tests— (`controls_changed_on_branch`). Sin un change aprobado, lo que deja
pasar más hace fallar el gate
([Política](policy.md#lo-que-una-rama-no-puede-cambiar-sola)). [Lee un fallo](failures.md#lo-que-aprobo-una-persona) tiene la corrección.

## Solo lo que toca el change

En un proyecto grande la suite completa es lenta. `--affected` ejecuta los
tests que el change puede romper y omite los que pasaron sobre el mismo
código:

```bash
specgate check --affected
```

Qué selecciona, y cuándo lo ejecuta todo de todos modos: [Un gate más rápido](../fast-gate.md).
CI siempre ejecuta la suite completa.

## Lee el último resultado

Cada ejecución se guarda en la carpeta git del repositorio. Léela sin ejecutar
nada:

```bash
specgate check --last
```

```text
  ◆ specgate · check --last   shop

  ▲  The last gate failed.
     2026-11-18T12:30:32.026Z · bdd95406e212 on main with uncommitted changes

  ids                       skipped
  changes                   skipped
  validate                  failed
  architecture              skipped
  tests                     not run
```

`--json` da cada etapa con su comando, resultado, tiempo y hallazgos: lo que
lee un editor o un script.

## Antes de cada commit

Un hook detiene un requisito sin escenario o sin test antes de que el commit
salga de tu máquina. El hook de git puro, y el mismo con husky, están en
[Automatización](../automation.md#run-the-gate-in-a-pre-commit-hook). Ejecutan
`validate . --strict`, que omite tus tests: déjalo así si tus tests son
lentos, y deja que CI los ejecute. Cualquiera puede saltarse un hook con
`git commit --no-verify`, así que CI también ejecuta el gate.

## Sin Node

La imagen Docker ejecuta el mismo gate sin nada instalado salvo Docker:

```bash
docker run --rm -v "$PWD:/workspace" \
  ghcr.io/rsaglobaltech/specgate:1.11.0 validate . --strict
```

Los plugins de Maven y Gradle lo enlazan a `mvn verify`:
[Ejecuta el gate sin Node](../automation.md#run-the-gate-without-node).

## Siguiente

- [En CI](ci.md)
