<!-- translation-of: cf6754c07f48 -->

# Carriles, roles y límites

Lo que puede hacer el agente del harness, y quién decide: divide el trabajo en carriles para
que ninguna sesión califique sus propios tests, limita lo que puede costar un requisito, mantén
al agente lejos de los archivos que definen su contrato y espera a que las personas que
ocupan cada rol aprueben.

**Necesitas:** un proyecto donde `specgate harness run` ya funcione
([El harness](harness.md), [Configurar el agente](agent-setup.md)).

## Un tester y un implementador

Un agente que escribe a la vez el código y los tests que lo juzgan puede hacer que los
tests coincidan con lo que haya escrito. `lanes:` divide cada intento en dos
sesiones, en este orden:

```yaml
# harness.config.yaml
lanes: [tester, implementer]
```

1. El **tester** escribe los tests que fallan que piden los escenarios del requisito,
   y nada de código de producción.
2. El **implementador** escribe el código que los hace pasar, y no cambia ningún
   test.

Cada rol se queda en su carril. Después del tester, cualquier archivo que escribió que no sea
un test se restaura; después del implementador, cualquier test que cambió se restaura. Cada
uno se informa como `lane_crossed`, nombrando el rol y el archivo. Los manifiestos de build
(`package.json`, `pom.xml`, `build.gradle`) quedan para cualquiera de los dos. Un
test es un archivo que la matriz derivada cuenta como tal: un nombre como `a.test.ts`,
`test_a.py`, `a_test.go` o `ATest.java`, o un archivo bajo `test/`, `tests/`,
`src/test/` o `e2e/`.

Cada sesión recibe `SPECGATE_LANE` (`tester` o `implementer`) en su
entorno, así que un solo comando de agente sirve para ambos. El registro de la ejecución nombra ambos
carriles en cada intento. `lanes:` se combina con `attempt_profiles`, y el
perfil del intento ejecuta ambos carriles. También se combina con `review_profile`,
cuyo revisor sigue ejecutándose primero en un reintento. El único valor aceptado es
`[tester, implementer]`. La 0.35 llamaba a esta clave `roles:`; la 1.0 rechaza la grafía
antigua y `specgate migrate 1.0` la renombra, porque `roles:` ahora nombra
personas (más abajo).

## Un presupuesto por requisito

```yaml
# harness.config.yaml
max_cost_usd: 5
```

El harness suma el `cost` que cada sesión informa en su línea final de uso,
que `specgate harness events` escribe para Claude Code. Cuando el total de un requisito
alcanza el límite, no empieza ninguna sesión más para él, sea el
implementador después del tester o un reintento. Si el límite se alcanza entre el
tester y el implementador, el implementador no empieza y el requisito
falla con `budget_exceeded`, lo que gastó y el límite, sin pasar por el gate.
Si lo alcanza la última sesión de un intento, el gate sigue juzgando ese
intento; después no empieza ningún reintento. Un agente que no informa de coste cuenta como gratuito, y
la ejecución avisa con `cost_unknown` una vez por requisito. `--budget-seconds` y
`--max-requirements` limitan la ejecución entera; esto limita un requisito.

El agente conoce sus límites (REQ-858): su prompt tiene una sección
`## Your limits` con los segundos que puede durar su sesión (`timeouts.agent`),
qué intento es de cuántos y, cuando están puestos, `max_cost_usd` y
`max_tokens` con lo que ya gastaron las sesiones anteriores del requisito.

La ejecución entera, y los tokens, también tienen techo (REQ-585):

```yaml
max_run_cost_usd: 20      # no requirement starts once the run's sessions reported $20
max_tokens: 2000000       # one requirement's input, output and cache tokens
require_known_cost: true  # a session that reports no cost fails (cost_unknown)
timeouts: { agent: 1800, setup: 600, tests: 300, review: 600 }   # seconds; else --timeout
```

Un agente que no puede ejecutarse ahora (sin cuota) cede el paso al siguiente perfil de
`attempt_profiles` (REQ-586).

## Lo que el agente no puede tocar

El agente trabaja contra un contrato, y editar el contrato haría que un gate en verde
no significara nada. Por defecto no puede cambiar `spec.md`, `AGENTS.md`,
`AI_RULES.md`, `features/**/*.feature`, `docs/specs/**`, `.specops.lock` ni
`harness.config.yaml`. Tampoco los archivos que dirigen a un agente:
`CLAUDE.md`, `.claude/**`, `.cursor/**`, `.mcp.json` y el archivo de CI de cada
proveedor que escribe `ci init`: `.github/**`, `.gitlab-ci.yml`,
`azure-pipelines.yml` y `Jenkinsfile`. Un intento que lo hace falla con `agent_touched_protected_path`, y al siguiente
intento se le muestran los archivos, con el diff de los que editó. Un archivo nuevo bajo
las rutas del contrato está permitido —un archivo feature, un archivo bajo `docs/specs/`—
porque un requisito puede necesitarlo; editar o borrar uno existente no lo está.
Tampoco se permite un archivo de instrucciones nuevo: un `CLAUDE.md` o un hook que crea el
agente dirige la siguiente sesión tanto como uno editado.
`protected_paths_extra:` añade rutas a la lista, `protected_paths:` la
sustituye —`specgate harness doctor` nombra las que deja fuera— y
`allow_paths:` nombra excepciones.

Un agente puede hacer commit de su trabajo o no: al terminar su sesión, el harness
deshace sus commits, conserva los archivos y juzga todo lo que cambió. Lo que pasa es
un solo commit del harness. Una sesión que cambia lo que git ve o ejecuta — hooks,
`info/exclude`, ajustes `core.*` o `filter.*` — detiene la ejecución con
`git_settings_changed`: tu copia de trabajo los comparte, así que se dejan como están
para que los mires, y también el worktree. Instala los hooks de git en `setup_cmd:`,
no en la sesión.

Tampoco puede torcer el test de un requisito entregado antes. Cuando un intento
cambia o borra un archivo de tests que nombraba uno, el comando de tests se ejecuta
otra vez con ese archivo como estaba; si falla, el intento también, con
`old_test_bent`. Si no puede cargarse porque se movió un archivo, solo se avisa:
`old_test_not_tried`. Añadir tests está permitido, y también un requisito que modifica un
change aprobado. No se compara un test que no nombra ningún requisito, ni un archivo
auxiliar o un snapshot.

Sin sandbox, un agente aún puede escribir en tu copia de trabajo. Si cambió durante
una sesión, la ejecución dice qué archivos, `working_copy_changed`, y sigue: puedes
haber sido tú. Los archivos que git ignora no se miran.

**Su entorno.** El agente hereda las variables de la shell, credenciales
incluidas; cada ejecución nombra las que parecen secretos. `agent_env:` lista
lo que recibe en su lugar —esas, más `PATH`, las carpetas home y temporal, el locale
y las `SPECGATE_*` propias del harness (REQ-587):

```yaml
agent_env: [ANTHROPIC_API_KEY]
```

**En un contenedor.** `sandbox:` ejecuta el agente, su revisor y su adversario
en una imagen que contiene la CLI del agente, como tú, viendo el worktree, el prompt
y la carpeta de eventos en sus propias rutas y nada más, sin red
salvo con `network: default` (REQ-588). `dependency_cache: true` apunta la caché de descargas
de cada gestor de paquetes a `.harness/cache/`, así que un segundo worktree
instala desde disco (REQ-589):

```yaml
sandbox: { image: ghcr.io/acme/claude-agent:1, network: none, engine: docker }
dependency_cache: true
```

**También los comandos del proyecto.** Los tests ejecutan código que el agente
acaba de escribir y, por defecto, se ejecutan en tu máquina. `runs: all` los
ejecuta donde se ejecuta el agente (REQ-975), con cualquiera de los motores:

```yaml
sandbox: { image: ghcr.io/acme/claude-agent:1, network: default, runs: all }
```

| Qué | Sin `runs: all` | Con él |
| --- | --- | --- |
| El agente, su revisor y su adversario | sandbox | sandbox |
| `setup_cmd`, `arch_cmd`, `test_cmd`, `bdd_cmd`, principios con `run=` | tu máquina | sandbox |
| Checks de calidad | su imagen, o tu máquina | su imagen, o el sandbox |
| specgate, git, el veredicto, `pr_cmd` | tu máquina | tu máquina |

Un comando no recibe tus variables, solo las que un check nombra en `env:`, así
que la imagen o `setup` deben traer lo que los tests necesitan: las
herramientas, y `network: default` si descargan. Con `--chain`, el commit
fusionado se comprueba en un worktree propio, no en tu copia de trabajo. Si
falta el sandbox, el requisito se detiene con el motivo y nada se ejecuta en tu
máquina en su lugar (REQ-976).

## Aprobaciones y paquetes de rol

Un requisito de un change 1.0 se construye una vez aprobado el change, cada
capa por su responsable ([revisar changes](reviewing-changes.md#a-person-approves-the-draft));
hasta entonces el harness lo omite con `harness_not_approved`.

Lo que un rol pide al trabajo va en `harness/<role>.md`, escrito una vez
(ADR-0045):

```markdown
---
role: security
owner: sec@acme.eu
version: 2
applies-to:
  capability: [payments]
---
Never log a card number. Validate every amount on the server.
```

Se aplica cuando todas las dimensiones que lista (`kind`, `capability`, `tag`)
coinciden con el requisito. El prompt lo recibe bajo "Role constraints", el
check de revisión da una línea de consejo por paquete, y la vista en directo, el
registro de la ejecución y `harness report` nombran cada paquete como `role@version`.

## El agente comprueba su propio trabajo

El agente puede comprobar su trabajo antes de parar. Su prompt nombra
`specgate harness gate REQ-NNN` como el specgate que corre el harness:
`specgate` a secas cuando es el del PATH, y si no `node` con la ruta de su
`bin/specgate.js`. Una lista de permisos que admite `specgate` o `node` lo
deja pasar. Corre el gate que el
harness corre tras el intento, con los mismos ajustes, salvo los checks que
arrancan otro agente (`builtin:review`, `builtin:adversary`). No marca nada,
no hace commit y deja el worktree como estaba. El gate del propio harness
sigue decidiendo. Claude Code tiene permiso para ese comando junto a los
tests. Un agente en un sandbox no llega a esa ruta, así que su prompt no
nombra el comando.

## Perfiles de prompt

`prompt_profile` en `harness.config.yaml` elige cómo habla el harness a su
agente (REQ-870). Lo que debe cumplirse no cambia; solo cuánto se dice:

| Perfil | El prompt |
| --- | --- |
| `guided` (por defecto) | Como siempre: AGENTS.md citado con su cabecera, la Definition of done con sus razones, un precedente cuando `prompt_precedents: true` |
| `lean` | Del bloque de Specgate en AGENTS.md solo `## Never` y `## Project rules` (tu propio texto fuera del bloque se queda), la Definition of done como sus reglas duras, una línea cada una, sin precedente |

`specgate harness prompt REQ-007` nombra el perfil encima del prompt. Un modelo
de frontera puede rendir mejor con `lean`, uno más pequeño peor; mídelo con tus
modelos antes de cambiar. Los mantenedores de Specgate los comparan con el
examen de compatibilidad: `specgate compat run --level H --prompt-profile lean`,
y `compat report` da tasa de aprobados, intentos, tokens, coste y tiempo por
modelo, nivel y perfil.

El dinero calculado a partir de tokens es un *coste equivalente de API*: lo que
costarían los tokens a los precios de la API del proveedor. Una suscripción no
lo paga. El examen toma la cifra de la propia herramienta, o pone precio a los
tokens desde `.specgate/prices.json` (dólares por millón de tokens; los precios
de caché valen por defecto el de entrada); sin precio para el modelo el coste es
desconocido, nunca supuesto (REQ-873):

```json
{ "gpt-5.6-terra": { "input": 1.25, "output": 10, "cacheRead": 0.125 } }
```

## Lo que recibe el siguiente intento

El siguiente intento recibe lo que dijo el gate: entero cuando es corto, y
cuando es largo, su comienzo, la primera línea que apunta al código y el archivo
del worktree que lo guarda entero, `.specops/harness-feedback/REQ-NNN-gate.txt`.
Los hallazgos de un revisor van igual, y un check `builtin:review` lee el cambio
de `REQ-NNN-review.diff` en esa carpeta. Git ignora esa carpeta: ningún commit
la lleva y ningún check de carriles o de alcance de escritura la cuenta.

## Siguiente

- [El harness](harness.md): un turno en secuencia, worktrees y cadenas
- [Configurar el agente](agent-setup.md): perfiles, escaleras y revisores
