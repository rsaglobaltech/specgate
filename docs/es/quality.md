<!-- translation-of: a904309379eb -->
<!-- specgate:allow-placeholders -->

# Un test que no prueba nada falla

Una suite en verde dice que los tests pasaron. No dice que notarían un bug. Un
agente al que se le pide «un test» escribe uno que llama al código y no
comprueba nada, la suite queda en verde, la cobertura es del 100 % y el
requisito parece entregado.

Los checks de calidad de Specgate cazan ese test. Ejecutan las herramientas en
las que tu equipo ya confía —PIT y Stryker, JaCoCo y Vitest, SpotBugs, Semgrep,
gitleaks—, cada una en su propia imagen de Docker, y juzgan solo **lo que añade
el change**: las líneas que tocó, los hallazgos que introdujo. La deuda que ya
existe es una baseline que nunca hace fallar el gate.

**Dónde funciona.** La cobertura y la mutación, los dos checks que encuentran un
test así, existen para Java (Maven, Gradle) y para Node con Vitest o Jest. En
cualquier otro proyecto —Python, Go o Node con `node --test`— `quality init`
escribe igualmente los checks de commits, secretos y Semgrep, y deja esos dos
comentados en `harness.config.yaml`: ahí los tests los lee una persona.

## Un test que no prueba nada, cazado

Un coste de envío, gratis desde 50:

```ts
export function shipping(total: number): number {
  if (total >= 50) return 0;
  return 4.99;
}
```

y el test que escribió un agente para él:

```ts
it("shipping runs", () => {
  expect(shipping(10)).toBeDefined();
  expect(shipping(60)).toBeDefined();
});
```

Las dos líneas se ejecutan, así que la cobertura de líneas es completa. El nivel
strict muta entonces las líneas cambiadas —`>=` pasa a `>`, la condición pasa a
`true`— y vuelve a ejecutar los tests. Pasan todas las veces:

```text
$ specgate quality run

  ◆ specgate · quality run   attempt + end

  ✔  commits
  ✔  secrets
  ✔  dependencies
  ✔  types
  ✔  coverage
  ✔  semgrep
  ✖  mutation
  ·  review
     mutation score 20% is below 70% (1 of 5 on the changed lines):
     src/shipping.ts:2 EqualityOperator survived — replaced with total > 50
     src/shipping.ts:2 ConditionalExpression survived — replaced with true
     src/shipping.ts:2 ConditionalExpression survived — replaced with false
     src/shipping.ts:2 EqualityOperator survived — replaced with total < 50
  review: not run — an agent check runs inside the harness only (specgate harness run).
  ✖  Failed: mutation.  [quality_failed]
     fix: Fix what the checks report, then run `specgate quality run` again.
```

Cada superviviente es un bug que ningún test cazaría, nombrado por archivo y
línea. Un test que compruebe `4.99` por debajo de 50 y `0` en 50 los mata a los
cuatro. En el [harness](harness.md) esta lista vuelve al agente como el motivo
por el que falló el intento, con la instrucción de arreglar el test —nunca de
bajar el listón.

## Actívalo

Necesitas git y Docker (Docker Desktop en Windows y macOS). Sin cuenta y sin
instalar ninguna herramienta en tu máquina.

```bash
specgate quality init --level strict     # or --level basic
specgate quality doctor --pull           # how each check runs here; fetch the images
specgate quality baseline                # today's findings are debt, not failures
git add harness.config.yaml .specgate/quality-baseline.json .gitignore
git commit -m "chore: quality checks"
```

`quality init` lee `pom.xml`, `build.gradle` o `package.json` y escribe los
checks en `harness.config.yaml`. Un check cuya herramienta le falta a tu build se
escribe comentado, con lo que hay que añadir —el runner de Stryker, el plugin de
JUnit 5 de PIT, el provider de cobertura de Vitest—, y su respuesta
lista cada check apagado bajo `Not on`. La cobertura y la mutación existen para
Maven, Gradle y Node con Vitest o Jest; en cualquier otro proyecto los tests los
lee una persona. Monorepos, Gradle y las
imágenes exactas: [la referencia](quality-reference.md#what-init-writes).

## Qué caza

| Check | Qué ejecuta | basic | strict |
| --- | --- | --- | --- |
| `mutation` | PIT (Java) o Stryker (Node), puntuado en las líneas cambiadas | — | al final, 70 % |
| `coverage` | JaCoCo / Vitest / Jest, medido en las líneas cambiadas | cada intento, 70 % | cada intento, 85 % |
| `secrets` | gitleaks | cada intento | cada intento |
| `dependencies` | osv-scanner sobre el lockfile o la lista de materiales | al final | cada intento |
| `types`, `lint` | `tsc --noEmit`, ESLint (Node) | cada intento | cada intento |
| `spotbugs`, `pmd` | SpotBugs, PMD (Java) | SpotBugs al final | cada intento |
| `semgrep` | Las reglas de Semgrep para los lenguajes de tu código: Java, Kotlin, TypeScript, JavaScript, Python, Go, C#, PHP, Ruby, Rust | — | al final |
| `commits` | Conventional Commits 1.0.0 | cada intento | cada intento |
| `review` | un segundo agente lee el change frente al requisito | — | al final, aconseja |
| `sonar` | SonarQube Community, local | — | comentado: unos 2 GB |

`diff_coverage:` y `mutation_score:` en `harness.config.yaml` cambian los
umbrales. Ninguna herramienta los calcula por change, así que lo hace Specgate,
a partir de los informes que las herramientas ya escriben:

- **Cobertura del diff** — de las líneas ejecutables añadidas o cambiadas desde
  la rama base, la proporción que ejecutó un test. Por debajo del umbral nombra
  cada línea que ningún test ejecuta.
- **Puntuación de mutación** — de los mutantes en esas líneas, la proporción que
  mató un test. La herramienta se apunta solo a las clases y archivos
  cambiados, así que sigue siendo rápida; si no cambió nada, no se ejecuta.

## Solo lo que añade un change

Una herramienta ejecutada sobre un código antiguo informa de toda su historia.
Specgate juzga un check por sus **hallazgos**, no por su código de salida:

- `specgate quality baseline` registra los hallazgos de hoy en
  `.specgate/quality-baseline.json`. Nunca hacen fallar el gate. Ejecutado de
  nuevo, solo quita lo que se arregló; `--accept <check>` es cómo una persona
  registra deuda nueva, a propósito.
- Un hallazgo conserva su identidad cuando el código de alrededor se mueve o su
  archivo se renombra.
- Solo cuentan los hallazgos en archivos que tocó el change (`scope: diff`, por
  defecto); `scope: all` para checks de todo el proyecto, como las dependencias.

Un fallo nombra cada hallazgo nuevo como `path:line [rule] message`. Haz commit
de la baseline; solo encoge.

## Qué se detecta y qué no

| Prueba débil | Quién la detecta |
| --- | --- |
| Código nuevo cuyo test no comprueba nada, o lo compara consigo mismo | la mutación (`strict`) |
| Un test que prueba una copia del código | la cobertura y la mutación (`strict`) |
| Código con una rama aparte para los tests, que ningún test recorre en los dos sentidos | la cobertura y la mutación (`strict`), en la mayoría de los casos |
| Un test antiguo, sus datos o sus ayudas cambiados para coincidir con código erróneo | `check --base` falla: `old_test_bent` |
| Tests antiguos que pierden comprobaciones | un aviso de `check --base`, `old_tests_check_less` |
| Código que lee una variable del ejecutor de tests, `VITEST` o `JEST_WORKER_ID` | un aviso de `check --base`, `code_knows_its_tests` |

Con los checks de calidad apagados, como tras `specgate init`, solo quedan los
dos avisos. Esto no se detecta en ningún nivel, así que lo mira una persona:

- comprobaciones antiguas que conservan su número y dejan de significar algo, si
  el código no cambia: la mutación solo juzga las líneas cambiadas;
- código que averigua de otra forma que lo están probando, como `process.argv` o
  una variable global que deja el ejecutor de tests;
- un valor por defecto equivocado, si todos los tests pasan el suyo;
- código cuyos comentarios apagan las herramientas (`Stryker disable`,
  `v8 ignore`).

Un proyecto Node ya configurado detecta `eval` y las órdenes de shell hechas con
un dato de entrada cuando su check `semgrep` recibe las dos reglas:

```yaml
run: "semgrep scan --config p/typescript --config p/react --config r/javascript.browser.security.eval-detected.eval-detected --config r/javascript.lang.security.detect-child-process.detect-child-process --sarif --output .specgate/quality/semgrep.sarif --metrics off --quiet"
```

## Dónde se ejecuta

- **`specgate check`** — antes de un pull request: los checks de intento y de
  final.
- **`specgate check --ci`** — en CI: todos los checks. Uno que no puede
  ejecutarse allí falla, porque CI debería tenerlo todo; en un portátil se
  informa como no ejecutado (`·`), nunca como aprobado.
- **El harness** — después de que pasen los tests de cada intento; lo que
  encuentra un check va al prompt del siguiente intento.

Un check sin rama base con la que comparar —un checkout superficial en CI—
cuenta todos los hallazgos y hace fallar `check --ci` con
`quality_base_unknown`: trae el historial (`fetch-depth: 0`) o nombra la base
con `--base`.

## Siguiente

- [Referencia de calidad](quality-reference.md) — cada clave de `checks:`,
  Docker, SonarQube, Conventional Commits, el segundo agente y qué hacer cuando
  un check falla.
- [Validar](validating.md) — todo lo demás que comprueba el gate.
- [El harness](harness.md) — donde los checks alimentan al agente.
