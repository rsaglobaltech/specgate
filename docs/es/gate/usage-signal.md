<!-- translation-of: 5d21efa763a3 -->
# Señales de uso

El gate demuestra que un comportamiento entregado tiene un escenario, un test
que lo nombra y una ejecución en verde. No dice nada de si alguien lo usa, y
una funcionalidad que nadie usa se ve igual que una que funciona. Al terminar
esta página cada escenario entregado sale con su propio evento de uso, con el
nombre del escenario, y el gate comprueba que está ahí.

**Necesitas:** el gate en marcha ([El gate](index.md)) y código que ya envía
eventos de producto o telemetría.

specgate se ejecuta en el repositorio y en CI, nunca en producción. No lee
analítica, no instala ningún SDK ni envía nada: solo comprueba que el evento
está conectado y nombrado, igual que comprueba que un test nombra un
requisito.

## Activarla

La regla está apagada en todos los presets, `strict` incluido. Escríbela en
`.specgate/gate.yaml`:

```yaml
usage_signal:
  required: warn            # o true: una señal que falta hace fallar el gate
  calls: ["analytics.track(", "posthog.capture("]
  paths: ["src/**"]
```

| Clave | Qué dice |
| --- | --- |
| `required` | `warn` reporta un escenario entregado sin señal y deja pasar; `true` hace fallar el gate. Antes de `enforce_from`, `true` también solo reporta |
| `calls` | Las llamadas que emiten un evento de uso en tu código: las de tu herramienta o tu propio wrapper (`track(`) |
| `paths` | Dónde está tu código, como globs. Los archivos de test nunca cuentan, diga lo que diga `paths` |

Empieza con `warn`, lee los hallazgos y después pon `true`.

## Nombra el evento como el escenario

Un escenario entregado (su fila `Implemented`, `Verified` o `Released`) tiene
señal cuando una llamada de `calls` en un archivo bajo `paths` nombra su id en
sus argumentos:

```ts
analytics.track("SCN-142a", { plan });
posthog.capture("checkout_completed", { scenario: "SCN-142a" });
```

La forma de propiedad mantiene legibles los dashboards y aun así une
"entregado" (la matriz) con "usado" (tu analítica) por una misma clave. El id
de un requisito cubre todos sus escenarios cuando ninguno tiene su propia
llamada: de esos escenarios se dice que comparten la señal del requisito
(`usage_signal_shared`). Usa un id de escenario para cada comportamiento que
quieras medir por separado.

| Herramienta | La llamada |
| --- | --- |
| PostHog | `posthog.capture("note_saved", { scenario: "SCN-142a" })` |
| Mixpanel, Amplitude | `mixpanel.track("note_saved", { scenario: "SCN-142a" })` |
| Segment | `analytics.track("note_saved", { scenario: "SCN-142a" })` |
| OpenTelemetry | `counter.add(1, { scenario: "SCN-142a" })` |
| Una línea de log | `logger.info({ event: "note_saved", scenario: "SCN-142a" })` |

## Qué cuenta como llamada

- La llamada y sus argumentos hasta su paréntesis de cierre, a través de
  saltos de línea: un formateador que parte la llamada no la esconde.
- `posthog?.capture(` cuenta como `posthog.capture(`.
- Una llamada dentro de un comentario o de un string no cuenta. El id dentro
  de los strings de los argumentos de la llamada sí.
- Un archivo de test, tal como lo entiende la matriz de trazabilidad
  (`*.test.ts`, `test_*.py`, `*Test.java`, archivos bajo `test/` o `tests/`),
  nunca cuenta.
- El hallazgo apunta a la línea donde empieza la llamada. Si el evento se
  dispara en el momento correcto es cosa del test del propio escenario:
  compruébalo contra un tracker falso si quieres que se verifique.

## Un escenario sin nada que observar

Una regla interna, una migración, un camino de error: etiqueta el escenario
`@no-usage-signal` y di por qué en su descripción, bajo su título:

```gherkin
  @REQ-142 @SCN-142c @no-usage-signal
  Scenario: A replayed save writes nothing
    A retry of the same request: nothing a person does.

    Given a save already accepted
```

El gate lo lista como exento con ese motivo, nunca lo esconde. Sin motivo
avisa con `usage_signal_exempt_no_reason`.

## Qué dice el gate

`check` da el recuento bajo la etapa de especificación, y cada señal que
falta:

```text
  ✔  Specification   validate --strict
  ▲  SCN-142b (REQ-142) is delivered and has no usage signal: no call of `analytics.track(` under `src/**` names SCN-142b or REQ-142.
  ·  Usage signal (warn): 3 found, 1 shared, 1 exempt, 1 missing — `analytics.track(` under `src/**`.
```

| Código | Severidad | Qué dice |
| --- | --- | --- |
| `usage_signal_found` | info | La llamada del propio escenario: `file` y `line` |
| `usage_signal_shared` | info | La llamada del requisito cubre el escenario: `file` y `line` |
| `usage_signal_exempt` | info | Etiquetado `@no-usage-signal`, con su motivo |
| `usage_signal_exempt_no_reason` | warning | Etiquetado, sin motivo escrito |
| `usage_signal_missing` | error con `required: true`, si no warning | Ninguna llamada nombra el escenario; el mensaje nombra `calls` y `paths`, la corrección la llamada que añadir, y `file` el código del requisito bajo `paths` cuando lo tiene |
| `usage_signal_summary` | info | Cuántos encontrados, compartidos, exentos y que faltan |

Con `--json` (`validate --strict --json`, `check --json`), cada uno está en
`status`, con el id del escenario como `target`. Un `usage_signal:` que el gate
no puede leer lo hace fallar con `gate_policy_invalid`, diciendo qué escribir.

## Cuando el uso no coincide con un escenario

Tu analítica muestra que nadie llega a SCN-142a, o que se llega de una forma
que el escenario no esperaba. No es un bug del código: lo que está mal es la
especificación. Abre un change —un escenario nuevo o modificado, o un
requisito retirado— con `specgate change new`, y deja que el gate sujete el
código a él.

## Siguiente

- [Configurar el gate](policy.md)
- [Lee un fallo](failures.md)
