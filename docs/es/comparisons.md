<!-- translation-of: b2e6659e671f -->
# Comparación: `specgate` frente a las alternativas

Todas las herramientas de esta página ayudan a un agente a construir a partir
de una especificación. Se diferencian en lo que pasa cuando el agente dice que
ha terminado. **OpenSpec**, GitHub `spec-kit` y **Kiro** se aseguran de que un
change quede escrito y planificado; la diferencia de Specgate es que la entrega
se comprueba con reglas fijas, en tu CI: un test tiene que nombrar cada
requisito, el gate tiene que pasar y, en el nivel strict, un test que ejecuta el
código sin comprobarlo falla.

> **Aviso de sesgo.** Esto lo escriben los mantenedores de `specgate`. Donde
> perdemos, lo decimos. Las demás columnas salen de la documentación de cada
> herramienta, revisada en diciembre de 2026; las correcciones son bienvenidas.

## 1. La matriz de un vistazo

| Capacidad | `specgate` | OpenSpec | GitHub `spec-kit` | Kiro | Archivos de reglas (`AGENTS.md`, reglas de Cursor) |
|---|:-:|:-:|:-:|:-:|:-:|
| La spec antes que el código, como archivos en el repo | ✅ | ✅ | ✅ | ✅ | ⚠️ solo prosa |
| Ciclo de un change (propose → apply → archive) | ✅ | ✅ **la idea fue suya** | ⚠️ specify → plan → tasks → implement | ⚠️ requirements → design → tasks | ❌ |
| Una persona aprueba antes de que el agente entregue | ✅ `change approve`, solo en una terminal | ❌ | ❌ | ⚠️ aprobación entre fases, en el IDE | ❌ |
| Entrega rechazada hasta que un test nombra el requisito y pasa | ✅ `apply`, `check` en CI | ❌ las tareas sin marcar preguntan, `--yes` se las salta | ❌ | ⚠️ con tu propio hook | ❌ |
| **Un test que no prueba nada falla** (mutación en las líneas cambiadas) | ✅ en el nivel strict, en Java y en Node con Vitest o Jest: PIT, Stryker, puntuado por change | ❌ | ❌ | ⚠️ con tu propio hook | ❌ |
| Cobertura de las líneas cambiadas, con umbral | ✅ | ❌ | ❌ | ⚠️ con tu propio hook | ❌ |
| La deuda existente como baseline que solo encoge | ✅ | ❌ | ❌ | ❌ | ❌ |
| Guards en la sesión del agente; tests de aceptación sellados | ⚠️ hooks del plugin, sellados por hash; no son una barrera: [los ataques](what-was-measured.md#cuando-se-le-pide-a-un-agente-que-haga-trampas) | ❌ | ❌ | ⚠️ hooks, editables por quien usa el agente | ❌ |
| Matriz de trazabilidad generada a partir de los tests | ✅ | ❌ | ❌ | ❌ | ❌ |
| Desde un ticket de Jira o el brief de un cliente | ✅ `propose --from-ticket`, `--from-brief` | ❌ | ❌ | ❌ | ❌ |
| Checks de calidad y seguridad en Docker, sin cuenta | ✅ secretos, dependencias, SpotBugs, Semgrep, SonarQube | ❌ | ❌ | ❌ | ❌ |
| Funciona con cualquier agente | ✅ Claude Code, Codex, Cursor, Copilot, OpenCode y más | ✅ más de 30 asistentes | ✅ | ❌ el IDE y la CLI de Kiro | ✅ |
| Resultados que publican sus autores | ⚠️ mixtos: 16 → 33 de 36 frente a agentes que solo recibieron la tarea; 17 → 15 de 30 frente a agentes con buenas instrucciones escritas ([los dos exámenes](what-was-measured.md)) | no encontrados | no encontrados | no encontrados | — |
| Comandos que aprender antes del primer pull request | ⚠️ 7 | ✅ unos pocos comandos slash | ✅ unos pocos comandos slash | ✅ ninguno: es el IDE | ✅ ninguno |

✅ soportado · ⚠️ parcial, o posible con trabajo propio · ❌ no lo ofrece

## 2. Cuándo gana cada herramienta

### `specgate` gana cuando…

- un agente escribe la mayor parte del código y necesitas algo más que su
  palabra de que un requisito está entregado;
- los builds en verde han escondido tests que no comprueban nada, y quieres que
  el gate los cace en las líneas que toca cada change;
- una persona tiene que aprobar el alcance antes de la entrega, y quien revisa el
  pull request debe saber si cambió una aprobación o un control;
- el trabajo llega como tickets de Jira o briefs de clientes, y necesitas una
  matriz de trazabilidad o un rastro de auditoría.

### OpenSpec gana cuando…

- quieres el ciclo de changes y los deltas con la superficie más pequeña, y sin
  gate: OpenSpec es más ligero, tiene unos pocos comandos slash y funciona con
  más asistentes. Si no quieres un gate que se haga cumplir, encaja mejor. El
  detalle: [Specgate u OpenSpec](vs-openspec.md).

### GitHub `spec-kit` gana cuando…

- quieres un flujo guiado specify → plan → tasks → implement para funcionalidades
  nuevas, de GitHub, con comprobaciones de coherencia entre la spec, el plan y
  las tareas, y los tests y los gates de calidad los ejecutarás tú.

### Kiro gana cuando…

- tu equipo trabaja en un solo IDE con IA y quiere que la spec, el diseño y las
  tareas se generen en él, con hooks que escribes para tus propias
  comprobaciones.

### Los archivos de reglas ganan cuando…

- el proyecto es pequeño o de corta vida, y una página de convenciones que lee
  el agente es toda la estructura que necesita.

## 3. Cuándo pierde `specgate`

| Escenario | Qué duele | Recomendación |
|---|---|---|
| **Desarrollador en solitario, un prototipo de usar y tirar** | El gate cuesta más de lo que vale el proyecto | Archivos de reglas, u OpenSpec |
| **Solo quieres las specs escritas, no exigidas** | Las aprobaciones, los tests por requisito y el gate son una fricción que no quieres | OpenSpec |
| **No hay Docker** | Los checks de calidad se ejecutan en Docker | El gate de la spec sigue funcionando; checks de calidad con `runner: local` y las herramientas instaladas |
| **No se permite Node.js** | La CLI necesita Node 22 o posterior | La imagen de Docker, o el plugin de Maven / Gradle |
| **Un IDE para todo el equipo, sin preocupación por la portabilidad** | La CLI duplica parte de lo que hace el IDE | Kiro |

## 4. Caminos de migración

### De OpenSpec → `specgate`

El formato delta es el mismo a propósito, así que las especificaciones pasan tal
cual.

1. `specgate init` en el repositorio: lo adopta y nunca sobrescribe un archivo existente.
2. Mueve `openspec/changes/<id>/` a `docs/specs/changes/<id>/` y añade un
   `change.yaml` (`specgate propose <id>` escribe uno que puedes copiar).
3. Mueve `openspec/specs/<capability>/spec.md` a
   `docs/specs/capabilities/<capability>/spec.md`.
4. `specgate change validate`: la gramática `ADDED`/`MODIFIED`/`REMOVED` es
   compatible; lo que marcará son las palabras clave RFC-2119 que falten y los
   pasos de escenario que sean prosa en lugar de viñetas `- GIVEN`.
5. Añade un comentario `<!-- specgate:trace kind=functional -->` a cada
   requisito (`functional`, `non-functional` o `business-rule`):
   `change approve` rechaza un requisito sin `kind=`. `uc=… cmd=…` en el mismo
   comentario son opcionales; sin ellos un requisito se archiva igualmente, con
   `-` en esas columnas de la matriz.
6. Para cada change abierto: una persona lo aprueba (`specgate change approve
   <id>`, en un terminal), después un test que nombre cada uno de sus
   requisitos, `specgate apply` hasta que cada uno esté Implemented, y luego
   `specgate archive <id>`. Un change abierto que OpenSpec archivaría con tareas
   sin marcar sigue abierto aquí hasta que sus tests pasen.

**No migres** si lo que valorabas era la superficie más pequeña. Los pasos 4 y 5
son el peaje de la matriz y del gate de CI; si no quieres eso, no quieres esta
herramienta.

### De `spec-kit` → `specgate`

1. Ejecuta `npx @rsaglobaltech/specgate@latest init --config specgate.yaml --out ./next`
   (un archivo YAML con las respuestas del asistente; sin `--config` el asistente pregunta).
2. Copia tus artefactos de `spec-kit` en el `docs/specs/` generado.
3. Ejecuta `specgate check`: te dirá lo que falta en la matriz de trazabilidad.
4. Mantén `spec-kit` funcionando durante 1 ciclo de versión como comprobador en paralelo.

### De `.cursorrules` → `specgate`

1. Genera un proyecto con `specgate init`.
2. Mueve tus reglas de Cursor a `AGENTS.md`, debajo del bloque que Specgate mantiene ahí.
3. Referencia la matriz de trazabilidad generada desde tus reglas para que Cursor
   la lea en cada prompt.

### De `README.md` sin más → `specgate`

1. Genera un proyecto como arriba.
2. Copia el README existente en `docs/specs/glossary.md`.
3. Opcionalmente, `specgate pack init --out ./domain-packs --name "<your domain>"`
   escribe un esqueleto de pack de dominio vacío; rellénalo con los requisitos de
   tu lista de módulos.

## 5. Referencias

- [OpenSpec](https://github.com/Fission-AI/OpenSpec) — revisado en 2026-12 (1.13): el ciclo de changes y los deltas en los que se basa el ciclo de esta herramienta.
- [GitHub spec-kit](https://github.com/github/spec-kit) — revisado en 2026-12.
- [Specs de Kiro](https://kiro.dev/docs/specs/) — revisado en 2026-12.
- [Reglas de Cursor](https://docs.cursor.com/context/rules-for-ai), [AGENTS.md](https://agents.md/).

Las pull requests con correcciones son bienvenidas: consulta
[CONTRIBUTING.md](../../CONTRIBUTING.md).

## Siguiente

- [Specgate u OpenSpec](vs-openspec.md) — la comparación más cercana, en detalle
- [Un test que no prueba nada falla](quality.md) — el gate de calidad del que trata esta página
- [Empezar](start.md) — instálalo y elige tu camino
