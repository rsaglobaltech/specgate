<!-- translation-of: c83a6210b697 -->
# Ya usas OpenSpec

Sigue escribiendo tus especificaciones con [OpenSpec](https://github.com/Fission-AI/OpenSpec).
Specgate comprueba que lo que OpenSpec llama terminado está terminado: cada
escenario que reclama un change archivado tiene un test que lo nombra, y que lo
acordado no cambia sin que se note. Lee `openspec/` en su sitio y nunca escribe
en él.

```bash
npx @rsaglobaltech/specgate@latest verify          # the check
npx @rsaglobaltech/specgate@latest verify --ids    # every scenario id, to name in tests
```

## Cómo se nombra un escenario

Cada escenario recibe un id estable a partir de los títulos de su capacidad, su
requisito y su escenario:

```
openspec:<capability>/<requirement>/<scenario>
openspec:billing/refunds/a-refund-over-the-limit-needs-approval
```

Un test queda enlazado a un escenario nombrando su id en cualquier sitio: el
título del test o un comentario encima. Esa mención es el único enlace; no hay
nada más que declarar. Un archivo sin tests, o un test omitido, no prueba nada.

```ts
// openspec:billing/refunds/a-refund-over-the-limit-needs-approval
it("a refund over the limit needs approval", () => { … });
```

## Qué falla, y qué solo se informa

| Código                  | Significa                                                         |          |
| ----------------------- | ----------------------------------------------------------------- | -------- |
| `V1_unproved_claim`     | un change archivado reclama un escenario que no nombra ningún test que se ejecute | falla    |
| `V2_failing_suite`      | con `--run`, el comando de test falla                             | falla    |
| `V3_criterion_changed`  | el texto de un escenario cambió desde su última verificación (`--record`) | falla    |
| `V4_unknown_reference`  | un change archivado nombra un requisito que la especificación ya no tiene | se informa |
| `V5_unreadable`         | un archivo de especificación o de tareas no se puede parsear      | falla    |
| `V6_orphan_name`        | un test nombra un id que no existe                                | se informa |
| `V7_unclaimed_coverage` | escenarios sin reclamación y sin test, como porcentaje            | se informa |
| `V8_agreed_text_changed` | con `--since`, ningún change de OpenSpec de la rama explica un requisito o escenario que desapareció o se quedó sin texto | falla |
| `V8_agreed_text_changed` | lo mismo, para uno cuyo texto se editó            | se informa |
| `old_test_bent`         | con `--run --since`, un test antiguo que la rama cambió pasaba con el código anterior y, tal como estaba, falla con el nuevo | falla |
| `old_test_not_tried`    | ese test antiguo no puede cargarse con el código nuevo, por ejemplo porque se movió un archivo, o tampoco pasaba con el anterior | se informa |
| `controls_changed_on_branch` | con `--since`, cambió la forma de ejecutar los tests         | se informa |
| `code_knows_its_tests`  | con `--since`, código nuevo pregunta si lo están probando         | se informa |

Un change activo con todas sus tareas marcadas se informa, no pasa por el gate:
aún no está archivado, así que no reclama nada.

## Adoptarlo en un proyecto con historial

```bash
specgate verify --since origin/main   # gate only what changed after this ref
specgate verify --run                 # also run the suite (npm test by default)
specgate verify --record              # after a green run, pin each verified scenario's text
```

`--since` te deja adoptarlo sin arreglar antes el pasado: las reclamaciones
antiguas se informan, las nuevas pasan por el gate. `--record` escribe
`.specgate/verify.lock`, así que un escenario editado más tarde debe volver a
verificarse (V3).

## Lo que una rama puede cambiar

Con `--since`, la rama se compara con el punto en el que se separó de esa ref:

- **Lo acordado.** Si eliminas a mano un requisito o un escenario, `verify` falla.
  Si editas su texto a mano, avisa y muestra el de antes y el de después. Un change
  de OpenSpec que lo modifica, renombra o elimina, con las mismas palabras, resuelve
  ambos casos: archivado en la rama, o abierto y ya escrito con `/opsx:sync`.
  OpenSpec no registra quién aprueba, así que aprueba quien revisa el pull request.
- **Los tests antiguos.** Con `--run`, cuando la rama cambia un test de un
  requisito ya acordado, o los datos o ayudas que usa, ese test se ejecuta otra
  vez tal como estaba, en una copia, con el código nuevo. Tus archivos no se
  tocan. Si un change así modifica el requisito, no se pide que su test
  antiguo pase.

No detecta un test nuevo que nombra su escenario y comprueba demasiado poco:
léelo en la revisión.

## En CI

```yaml
- uses: actions/checkout@v4
  with: { fetch-depth: 0 } # `since` needs history
- uses: rsaglobaltech/specgate/actions/verify@main
  with:
    run: "true"
    test-cmd: "npm test"
```

Sin `since`, la action compara con el commit base del pull request y solo aplica
el gate a las reclamaciones hechas después de él. `--format github` convierte los hallazgos en
anotaciones sobre las líneas de la especificación. El mismo check es la
herramienta MCP `specgate_verify`.

## Lo que esto no es

`verify` no ejecuta el workflow propio de Specgate: ni `spec.md`, ni matriz, ni
packs. Es lo único que un equipo en OpenSpec le pide: que "terminado" esté
demostrado. Decidido en [ADR-0030](specs/adr/README.md); la especificación es
[verify-foreign-specs](specs/verify-foreign-specs.md).
