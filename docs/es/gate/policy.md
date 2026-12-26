<!-- translation-of: 78b15d112b71 -->

# Configurar el gate

No todos los equipos quieren que cada regla haga fallar un pull request desde
el primer día. Al terminar esta página tu repositorio dice qué exige su gate
—regla por regla: fallar, reportar u omitir— y el gate lo aplica igual en un
portátil y en cualquier CI, con una fecha desde la que cuentan los errores.

**Necesitas:** el gate en marcha ([El gate](index.md)).

## El archivo de política

`.specgate/gate.yaml`, en el repositorio junto al código. `specgate init` y
`specgate adopt` lo escriben con el preset `standard`:

```yaml
preset: standard
rules:
  tdd: error
  scenarios: error
  requirements: error
  links: error
  coverage: warning
  ids: error
  quality: error
  use_cases: warning
  state_machines: error
  scope: warning
  controls: weakened
  acceptance: error
# enforce_from: 2026-12-31
# bdd: required
# link: strict
# evidence: required
# usage_signal: ...   # apagada si no se escribe: usage-signal.md
```

Cada regla tiene uno de estos niveles:

| Nivel | El gate |
| --- | --- |
| `error` | falla con los hallazgos de la regla |
| `warning` | los reporta, con `gate_rule_reported`, y pasa |
| `off` | no ejecuta la regla |
| `weakened` | solo de `controls`: falla con un cambio que deja pasar más y reporta el resto |

**Sin archivo, el gate usa el preset `strict`**, que es lo que
`validate --strict` siempre significó: todas las reglas en `error` salvo
`use_cases`, que también en `strict` es un warning. Un proyecto
que nunca escribe una política conserva el gate que tenía.

## Las reglas

| Regla | Falla con | Flag |
| --- | --- | --- |
| `tdd` | Un requisito entregado sin un test que lo nombre | `--strict-tdd` |
| `scenarios` | Un escenario que no puede fallar: placeholders, palabras clave en minúscula, sin pasos | `--strict-scenarios` |
| `requirements` | Un requisito sin obligación, o todavía con la frase que escribió Specgate | `--strict-requirements` |
| `links` | Una ruta que declara la matriz y que no existe | `--strict-links` |
| `coverage` | Un escenario de un archivo feature declarado que ningún test nombra | `--strict-coverage` |
| `ids` | Un id de requisito que significa otra cosa en la rama base | — |
| `quality` | Los checks de calidad de `harness.config.yaml` | — |
| `use_cases` | Un requisito que no nombra ningún caso de uso de `docs/specs/use-cases.md`, o un caso de uso que nada entrega | `--strict-use-cases` |
| `state_machines` | Una máquina de estados de `docs/specs/state-machines/` sin inicio, con un estado o requisito que no existe, o con una transición prohibida | — |
| `scope` | Un archivo de código nuevo que el diseño de un change aprobado no nombra, cuando un diseño nombra archivos | — |
| `controls` | Un requisito entregado, o un control, que la rama cambia sin un change aprobado ([abajo](#lo-que-una-rama-no-puede-cambiar-sola)) | — |
| `acceptance` | Un test de aceptación que una persona aprobó y que ya no es como se aprobó, o que no pasa con `acceptance_cmd` | — |

`coverage` como warning es para lo que se entregó antes. Un requisito que se
entrega debe tener demostrado cada escenario: si no, `apply` lo rechaza, y
`check --base` falla con los que entrega la rama, salvo que `coverage` sea
`off`. Un test omitido no demuestra nada con ninguna regla.

Un flag individual siempre falla con su regla, diga lo que diga la política:
un archivo de CI que ejecuta `validate --strict-tdd` sigue significando lo que
significaba.

## Los presets

| Regla | `minimal` | `standard` | `strict` |
| --- | --- | --- | --- |
| `tdd` | error | error | error |
| `scenarios` | error | error | error |
| `requirements` | warning | error | error |
| `links` | error | error | error |
| `coverage` | off | warning | error |
| `ids` | warning | error | error |
| `quality` | warning | error | error |
| `use_cases` | off | warning | warning |
| `state_machines` | warning | error | error |
| `scope` | warning | warning | error |
| `controls` | warning | weakened | error |
| `acceptance` | warning | error | error |

`minimal` falla con lo que deja un requisito sin probar y reporta el resto: un
equipo que está adoptando el gate. `standard` reporta la cobertura, que es una
coincidencia de nombres y no una ejecución de la suite, y los archivos nuevos
fuera del diseño (`scope`). `use_cases` sigue siendo un warning hasta que el
proyecto escribe su catálogo. `controls` en `standard` detiene lo que
deja pasar más y reporta lo que el propio trabajo suele necesitar, como un
alias de rutas en la configuración del runner. `state_machines`, `scope` y `acceptance` no dicen
nada en un proyecto sin máquinas de estados, sin un diseño aprobado que nombre
archivos o sin tests de aceptación sellados. `scope` juzga solo los archivos
que git ve como nuevos — sin seguimiento, o añadidos y aún sin commit: una vez
hecho el commit, `scope` ya no los nombra, así que ejecuta `check` antes del
commit. `rules:` sobrescribe cualquier regla del preset.

**Cambiar solo `preset:` no relaja nada de lo que escribió `init`.**
`specgate init` escribe todas las reglas bajo `rules:`, y una regla escrita
ahí gana al preset. Para pasar a `minimal`, borra las líneas de `rules:` que
quieras que decida el preset, o pon cada regla en el nivel que quieras.

## Lo que una rama no puede cambiar sola

`check --base` compara la rama con el punto en que salió de su base y, según la
regla `controls`, nombra cada cambio en:

- **un requisito entregado** —su título, su texto o sus escenarios, en la
  especificación o en `features/`— (`contract_changed_on_branch`);
- **los controles** (`controls_changed_on_branch`): el guard, esta política, la
  evidencia; los comandos, checks y umbrales de `harness.config.yaml`; la deuda
  aceptada en un baseline; cómo se ejecutan los tests: el script de test, la
  configuración del runner, `node-options` en `.npmrc`; y el gate en el CI.

Con `weakened` falla lo siguiente, y el resto se reporta:

- un requisito, su texto o un escenario que ya no está, o un id con otro
  significado;
- el guard apagado, una regla rebajada, `enforce_from` retrasado, un aprobador
  añadido, evidencia eliminada;
- un check o un comando eliminado, un umbral rebajado, un secreto aceptado como
  deuda;
- un script de test que no ejecuta nada, o una opción que deja tests fuera;
- un gate que ya no detiene el CI: `continue-on-error`, `allow_failure`,
  `catchError`, `|| true`, una condición que nunca se cumple, o ningún gate. Ese
  job continúa por diseño, así que en el propio CI quizá solo lo leas en el log:
  haz que los archivos de CI también tengan code owners.

**Un change aprobado de la rama lo permite.** Para un requisito, el change lo
modifica o lo elimina y, una vez archivado, la especificación dice lo que dice
su delta. Para un control, su delta o su diseño nombra el archivo: entonces se
reporta y no falla.

El nivel es el que tiene la política en la base, así que una rama no puede
rebajar la regla que la juzga; y si la base no tiene `.specgate/gate.yaml`, no
hay nada que comparar. Un proyecto cuyo archivo dice `controls: warning` lo
conserva: `specgate config set gate.rules.controls weakened` lo cambia.

Specgate lee los ajustes, no lo que hacen: una configuración del runner que deja
tests fuera de una forma que no conoce se reporta, pero no falla.

## Las otras claves

| Clave | Qué hace |
| --- | --- |
| `preset` | `minimal`, `standard` o `strict`; `strict` si falta |
| `rules` | Un nivel por regla, por encima del preset |
| `enforce_from` | Una fecha, `YYYY-MM-DD`: hasta entonces cada `error` es un warning (abajo) |
| `bdd: required` | Los escenarios son ejecutables: el gate los ejecuta con `bdd_cmd` de `harness.config.yaml` (la etapa Scenarios). `specgate init` la escribe cuando el proyecto tiene un runner para sus archivos feature; si no, `specgate migrate bdd`, que además marca `@skip` el escenario de línea base de un proyecto adoptado: ningún step lo ejecuta, lo cumple el comando de tests (`bdd_baseline_runs` hasta entonces) |
| `link: strict` | Un test vincula un requisito, o un escenario, solo donde nombra su id fuera de un comentario: en el nombre de un test, un tag, un string o el código. Un comentario `// REQ-007` ya no hace del archivo el test de REQ-007, y `apply` lo dice cuando lo rechaza. `test=` en la traza sigue vinculando. Sin ella, o con `link: mention`, cualquier mención vincula |
| `evidence: required` | `specgate archive` rechaza un change con un requisito entregado sin antes (`archive_no_before`); `--force` lo archiva tal cual. Sin ella, o con `evidence: optional`, el archive nombra ese requisito y sigue. En ambos casos, cuando los escenarios se ejecutan, `archive` escribe el `EVIDENCE.md` del change ([Evidencia antes y después](../evidence.md)) |
| `usage_signal` | Cada escenario entregado sale con un evento de uso que lleva su nombre: `required: true` o `warn`, las `calls:` que lo emiten, los `paths:` del código. Apagada en todos los presets hasta que se escribe ([Señales de uso](usage-signal.md)) |
| `trust` | El nivel de confianza de cada módulo, de 1 a 5, para el harness: `trust: { pagos: 2, catalogo: 4 }`. Cada clave debe ser una capability de `docs/specs/capabilities/`; cualquier otra hace fallar el gate (`pagos is not a capability of this project`). `specgate trust` muestra lo que se ha ganado cada módulo. Un proyecto sin `trust:` no cambia |
| `approval` | Quién puede aprobar un change, comprobado en el CI de un pull request: `approval: { via: github_review, approvers: [ana, luis] }` (más abajo). Un proyecto sin `approval:` no cambia |

| `branches` | Una política más estricta por rama o patrón (abajo) |
| `waivers` | Hallazgos aceptados por nombre, con un motivo, un responsable y una caducidad (abajo) |

Cualquier otra clave hace fallar el gate: en la terminal `check` nombra la
clave (`` `foo` is not a key of the gate policy ``) y falla con
`check_validate_failed`; con `--json`, el hallazgo es `gate_policy_invalid`.

## Aprobaciones que respalda un revisor

`change approve` pide una terminal, y el studio su propia página; un proceso
que miente a propósito puede falsificar ambas. Con `approval:`, una aprobación
cuenta en CI solo cuando un aprobador de la lista ha aprobado, en GitHub, el
pull request que la lleva: el agente puede escribir `approvals.json`, no puede
revisar con tu cuenta.

```yaml
approval:
  via: github_review
  approvers: [ana, luis]   # logins de GitHub
```

`check` toma como llevado cada change cuya aprobación la rama añade o cambia
respecto al merge base, incluido uno archivado en la rama; una aprobación que
ya está en la base no se vuelve a pedir. En el CI del pull request
(`on: pull_request`, con `GITHUB_TOKEN` y `permissions: pull-requests: read`)
lee las revisiones; decide la última revisión de cada aprobador que aprueba,
pide cambios o se descarta.

| Hallazgo | Cuándo | El gate |
| --- | --- | --- |
| `approval_review_missing` | Ningún aprobador de la lista aprobó el pull request; nombra el change y quién puede | falla |
| `approval_review_unavailable` | En un pull request, sin token, o GitHub lo rechazó | falla |
| `approval_review_not_checked` | Sin pull request: un portátil, o el push a main tras el merge | avisa, pasa |

Hazlo un check obligatorio, y activa "Dismiss stale pull request approvals"
en la protección de la rama si una revisión debe cubrir el último commit.

## Endurécelo en una fecha

```yaml
preset: strict
enforce_from: 2026-12-15
```

Hasta esa fecha cada `error` se reporta como warning, y el gate dice hasta
cuándo. A partir de la fecha, los errores lo hacen fallar. El equipo ve
exactamente qué va a fallar, durante el tiempo que necesite para corregirlo, y
nadie tiene que acordarse de editar el archivo de CI.

## Una política más estricta por rama

Relajada en las ramas de feature, estricta donde se entrega el código:

```yaml
preset: standard
rules:
  coverage: off
branches:
  main:
    preset: strict
  "release/*":
    preset: strict
    enforce_from: 2027-01-15
```

Cada entrada admite `preset`, `rules` y `enforce_from`. Se aplica la primera
entrada, en el orden del archivo, que coincide con la rama. Una entrada con
`preset:` parte de ese preset —`main` arriba es el gate `strict` entero,
coverage incluido—; una sin él parte de las reglas del propio archivo y cambia
las que lista. En un patrón, `*` es cualquier carácter salvo `/`
(`release/*` coincide con `release/1.10`, no con `release/1.10/hotfix`) y `**`
es cualquier carácter.

**Qué rama.** En GitHub Actions, un pull request se juzga por la rama en la
que se fusiona (`GITHUB_BASE_REF`): un pull request hacia `main` cumple la
política de `main`, se llame como se llame su rama. Si no, la rama en la que
corre la ejecución (`GITHUB_REF_NAME`), y en un portátil la rama que git tiene
activa. Todas las entradas se comprueban en cualquier rama, así que una errata
en `release/*` también hace fallar el gate en una rama de feature, como
`gate_policy_invalid`. La forma `{ … }` de YAML no se lee aquí: escribe cada
entrada como un bloque indentado.

## Dispensar un hallazgo

Cuando el equipo decide convivir un tiempo con un hallazgo, lo dice por su
nombre en vez de bajar la regla entera:

```yaml
waivers:
  - rule: tdd                 # o code: strict_tdd_1
    requirement: REQ-003      # o file: src/legacy/** (ambos: deben coincidir los dos)
    reason: importación heredada; los tests llegan con la reescritura
    owner: ana
    expires: 2027-01-31       # el último día que vale
```

Un hallazgo que coincide se reporta como `gate_finding_waived` —el hallazgo,
el motivo, el responsable y la fecha— y no hace fallar el gate. Desde el día
siguiente a `expires`, el propio waiver hace fallar el gate con
`gate_waiver_expired`, coincida aún con un hallazgo o no: renuévalo, con una
fecha nueva y el motivo por el que sigue valiendo, o corrige el hallazgo y
quítalo.

Un waiver nombra una `rule` o un `code`, un `requirement` o un `file`, y los
tres `reason`, `owner` y `expires`; uno que no lo hace hace fallar el gate con
`gate_policy_invalid`, nombrándolo (`waivers[2]: has no owner`). Los waivers
cubren las reglas de `validate --strict` —`tdd`, `scenarios`, `requirements`,
`links`, `coverage`, `use_cases`, `state_machines`—; las etapas de `check`
(`ids`, `quality`, `controls`, `scope`, `acceptance`) se fijan con su nivel.
A diferencia de una [línea base](baselines.md), que acepta en bloque los
hallazgos de hoy, un waiver tiene nombre, motivo y fin.

## Cámbialo sin abrir el archivo

```bash
specgate config set gate.preset minimal
specgate config set gate.rules.coverage off
specgate config set gate.enforce_from 2026-12-15
```

Un valor que la política no podría leer se rechaza antes de escribir el
archivo, con `config_value_invalid` y los valores que se pueden usar.
`specgate config keys` lista las claves.

## Lo que dice el gate

`check` nombra la política vigente y lo que relaja, bajo su cabecera:

```text
  ·  Policy         .specgate/gate.yaml (strict): tdd warning
  ✔  Specification   validate --strict
  ▲  1 tdd finding(s) reported, not failed: .specgate/gate.yaml sets tdd to warning.
```

Con `--json`, los hallazgos reportados están en `status` como warnings, cada
uno con su propio código, más un `gate_rule_reported` por regla. Una política
que no se puede leer hace fallar el gate con `gate_policy_invalid` y todos sus
problemas.

Con `branches:`, la línea nombra la rama y la entrada que se aplicó, y
`validate --strict` dice lo mismo en una nota `gate_policy_branch`:

```text
  ·  Policy         .specgate/gate.yaml (strict, branch main → main)
  ·  Policy         .specgate/gate.yaml (standard, branch feat/cancel, no entry of branches: matches)
```

Para ver los hallazgos en las líneas del pull request y en code scanning, ve
[En CI](ci.md#anotaciones-y-sarif).

## Siguiente

- [Leer un fallo](failures.md)
- [En CI](ci.md)
