# Design: java-parity

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/quality-presets.ts`: `gradle()` gains spotbugs, pmd and mutation; `IMAGES` and the Java images exact; `OWNED` loses the thresholds.
- `packages/core/src/domain/QualityChecks.ts`: `builtin:sonar` defaults to docker; `changedClasses` reads Kotlin; `isNamedVolume` shared with config.
- `scripts/lib/config-keys.ts`: `checks.<name>.volumes`.
- `tests/fixtures/quality-gradle-strict/`: the Gradle fixture with the plugins.

## Mechanisms

- AC-1 — `./gradlew` when the folder has one, else the image's Gradle. SpotBugs: `spotbugsMain`, SARIF at `build/reports/spotbugs/main.sarif`. PMD: `pmdMain`, `build/reports/pmd/main.sarif.json`, needing Gradle 9.4 (read from the wrapper's distributionUrl; the image's 9.9.4 otherwise). PIT has no command-line targets: an init script written to /tmp inside the container sets `targetClasses` from `-PspecgateTargets={changed_classes}` after the project's own configuration, with XML output and no timestamped folder. Each is commented, naming what to add, when its plugin is absent. Verified by hand in `gradle:9.9.4-jdk21` before writing.
- AC-2 — `maven:3.9.16-eclipse-temurin-<v>`, `gradle:9.9.4-jdk<v>` (Gradle 8 has no JDK 25 image), `node:22.24.0`.
- AC-3 — `OWNED` is `quality` and `checks`; the threshold lines stay where they are.
- AC-4 — `runner` defaults to docker for `builtin:sonar`; `volumes` is a `names` key checked with the REQ-930 rule; `src/main/kotlin/**.kt` joins `changedClasses`.

## Channels

None.

## Decisions

- Jest needs nothing for coverage (it ships istanbul), so the audit's Jest item needs no change.
- The Gradle fixture at strict runs in Docker in the suite like Maven's: parity is proven, not claimed.
