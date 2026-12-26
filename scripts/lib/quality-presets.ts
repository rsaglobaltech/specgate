import * as fs from "node:fs";
import * as path from "node:path";
import { sourceLanguages } from "./source-files";

/**
 * The checks of a level for the stack a project uses (REQ-225, ADR-0040).
 *
 * Every preset runs in Docker (REQ-232: the person's decision for the first
 * delivery), with tools that need no account. Each command here was run
 * against a real project in its image before it was written down; the
 * versions are pinned so a preset does not change under a team.
 */

export type Level = "basic" | "strict";
export type Stack = "maven" | "gradle" | "node";

/** Images, pinned. Refreshed with the presets, in a release. */
export const IMAGES = {
  gitleaks: "ghcr.io/gitleaks/gitleaks:v8.24.3",
  semgrep: "semgrep/semgrep:1.99.0",
  osv: "ghcr.io/google/osv-scanner:v2.2.4",
  // REQ-944: exact versions, so a laptop and CI run the same tools.
  node: "node:22.24.0",
  maven: (jdk: number) => `maven:3.9.16-eclipse-temurin-${jdk}`,
  // Gradle 8 has no JDK 25 image; the project's wrapper picks its own Gradle.
  gradle: (jdk: number) => `gradle:9.9.4-jdk${jdk}`,
};

const read = (dir: string, rel: string) => {
  try {
    return fs.readFileSync(path.join(dir, rel), "utf8");
  } catch {
    return "";
  }
};

/** A stack and the folder its build file is in, relative to the root ("" for the root). */
export interface App {
  stack: Stack;
  dir: string;
}

const STACKS: Stack[] = ["maven", "gradle", "node"];
const BUILD_FILES: Record<Stack, string[]> = {
  maven: ["pom.xml"],
  gradle: ["build.gradle", "build.gradle.kts", "settings.gradle", "settings.gradle.kts"],
  node: ["package.json"],
};
const NOT_APPS = new Set(["node_modules", "target", "build", "dist", "docs", "features", "infra"]);

/** Folders one level down, and in apps/, packages/ and services/: where a monorepo keeps its apps. */
function appFolders(projectDir: string): string[] {
  const children = (rel: string) => {
    try {
      return fs
        .readdirSync(path.join(projectDir, rel), { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith(".") && !NOT_APPS.has(e.name))
        .map((e) => (rel ? `${rel}/${e.name}` : e.name))
        .sort();
    } catch {
      return [];
    }
  };
  const top = children("");
  const nested = ["apps", "packages", "services"].flatMap((d) =>
    top.includes(d) ? children(d) : []
  );
  return [...top, ...nested];
}

/**
 * Each stack with the folder it is built in (REQ-235). The root wins: a stack
 * whose build file is at the root covers the whole repository (a Maven
 * reactor, npm workspaces); otherwise each folder with that build file is an
 * app of its own, such as forja's `apps/api`.
 */
export function detectApps(projectDir: string): App[] {
  const has = (rel: string) => fs.existsSync(path.join(projectDir, rel));
  const out: App[] = [];
  const folders = appFolders(projectDir);
  for (const stack of STACKS) {
    const at = (dir: string) => BUILD_FILES[stack].some((f) => has(dir ? `${dir}/${f}` : f));
    if (at("")) out.push({ stack, dir: "" });
    else for (const dir of folders) if (at(dir)) out.push({ stack, dir });
  }
  return out;
}

/** The stacks a project's build files give away, in the order presets are written. */
export function detectStacks(projectDir: string): Stack[] {
  return [...new Set(detectApps(projectDir).map((a) => a.stack))];
}

/** The JDK a Java build declares (release, source or java.version), 21 when it says none. */
export function javaVersion(projectDir: string): number {
  const text = `${read(projectDir, "pom.xml")}\n${read(projectDir, "build.gradle")}\n${read(projectDir, "build.gradle.kts")}`;
  const m =
    /<maven\.compiler\.(?:release|source)>(\d+)</.exec(text) ||
    /<java\.version>(\d+)</.exec(text) ||
    /languageVersion\s*(?:=|\.set\()\s*JavaLanguageVersion\.of\((\d+)\)/.exec(text) ||
    /sourceCompatibility\s*=\s*(?:JavaVersion\.VERSION_)?['"]?(\d+)/.exec(text);
  const v = m ? Number(m[1]) : 21;
  return [17, 21, 25].includes(v) ? v : v < 17 ? 17 : 21;
}

/** The lockfile and how to install in a node container. */
function nodeInstall(projectDir: string): { lock: string; install: string } {
  const has = (rel: string) => fs.existsSync(path.join(projectDir, rel));
  if (has("pnpm-lock.yaml"))
    return {
      lock: "pnpm-lock.yaml",
      // REQ-952: errors only, never silent — a failed install says why.
      install: "corepack enable && pnpm install --frozen-lockfile --loglevel=error",
    };
  if (has("yarn.lock"))
    return {
      lock: "yarn.lock",
      install: "corepack enable && yarn install --frozen-lockfile",
    };
  return { lock: "package-lock.json", install: "npm ci --no-audit --no-fund --loglevel=error" };
}

interface PresetCheck {
  name: string;
  run: string;
  when: "attempt" | "end" | "ci";
  image: string;
  sarif?: string;
  report?: string;
  network?: boolean;
  volumes?: string[];
  gate?: boolean;
  timeout?: number;
  /** The host's Docker, for tests that start containers (REQ-238). */
  docker?: boolean;
  /** The earlier check whose output it reads (REQ-240). */
  needs?: string;
  /** Written commented, with why, when the build lacks what it needs. */
  missing?: string;
  /** Said to be off (REQ-1021), and not written: there is no command to uncomment. */
  unwritten?: boolean;
  scope?: "diff" | "all";
}

const q = (s: string) => JSON.stringify(s);

function render(c: PresetCheck): string[] {
  const lines = [
    `  - name: ${c.name}`,
    `    run: ${q(c.run)}`,
    `    when: ${c.when}`,
    ...(c.gate === false ? ["    gate: false"] : []),
    "    runner: docker",
    `    image: ${c.image}`,
    ...(c.network === false ? ["    network: false"] : []),
    ...(c.volumes && c.volumes.length ? [`    volumes: [${c.volumes.join(", ")}]`] : []),
    ...(c.sarif ? [`    sarif: ${c.sarif}`] : []),
    ...(c.report ? [`    report: ${c.report}`] : []),
    ...(c.scope ? [`    scope: ${c.scope}`] : []),
    ...(c.timeout ? [`    timeout: ${c.timeout}`] : []),
    ...(c.docker ? ["    docker: true"] : []),
    ...(c.needs ? [`    needs: ${c.needs}`] : []),
  ];
  return c.missing ? [`  # ${c.missing}`, ...lines.map((l) => `  #${l.slice(1)}`)] : lines;
}

/**
 * The secrets and dependency checks every stack shares; `depsLock` is from the
 * root, and `generated` when a check before it writes it (Maven's bill of materials).
 */
function shared(
  projectDir: string,
  level: Level,
  depsLock: string,
  generated = false
): PresetCheck[] {
  // osv-scanner reads a lockfile (or pom.xml); without one it finds nothing to
  // scan and writes no SARIF, so the check would fail on every run.
  const lockMissing =
    !generated && !fs.existsSync(path.join(projectDir, depsLock))
      ? `Dependencies need ${depsLock}, which this project does not have yet; once it does, uncomment:`
      : undefined;
  return [
    {
      name: "secrets",
      run: "gitleaks dir . --no-banner --report-format sarif --report-path .specgate/quality/gitleaks.sarif",
      when: "attempt",
      image: IMAGES.gitleaks,
      network: false,
      sarif: ".specgate/quality/gitleaks.sarif",
    },
    {
      name: "dependencies",
      run: `/osv-scanner scan source -L ${depsLock} --format sarif --output .specgate/quality/osv.sarif`,
      when: level === "strict" ? "attempt" : "end",
      image: IMAGES.osv,
      sarif: ".specgate/quality/osv.sarif",
      scope: "all",
      missing: lockMissing,
    },
  ];
}

/** A path of an app, from the root. */
const inApp = (dir: string, rel: string) => (dir ? `${dir}/${rel}` : rel);
/** A command of an app, run in its folder. */
const cdApp = (dir: string, cmd: string) => (dir ? `cd ${dir} && ${cmd}` : cmd);

/** Semgrep's rules for a stack: one scan carries every stack's (REQ-235). */
const SEMGREP_RULES: Record<Stack, string[]> = {
  maven: ["p/java"],
  gradle: ["p/java"],
  // REQ-1008: these two rules are in neither pack.
  node: [
    "p/typescript",
    "p/react",
    "r/javascript.browser.security.eval-detected.eval-detected",
    "r/javascript.lang.security.detect-child-process.detect-child-process",
  ],
};

/** And for the languages of the source files, whatever builds them (REQ-1024). */
const LANGUAGE_RULES: Record<string, string[]> = {
  Java: ["p/java"],
  Kotlin: ["p/kotlin"],
  TypeScript: SEMGREP_RULES.node,
  JavaScript: SEMGREP_RULES.node,
  Python: ["p/python"],
  Go: ["p/golang"],
  "C#": ["p/csharp"],
  PHP: ["p/php"],
  Ruby: ["p/ruby"],
  Rust: ["p/rust"],
};

function semgrep(rules: string[]): PresetCheck {
  return {
    // With no rules it would read nothing and pass: said to be off instead.
    ...(rules.length
      ? {}
      : {
          missing: `Semgrep does not exist for this project's language: Specgate has its rules for ${Object.keys(LANGUAGE_RULES).join(", ")}`,
          unwritten: true,
        }),
    name: "semgrep",
    run: `semgrep scan ${rules.map((r) => `--config ${r}`).join(" ")} --sarif --output .specgate/quality/semgrep.sarif --metrics off --quiet`,
    when: "end",
    image: IMAGES.semgrep,
    sarif: ".specgate/quality/semgrep.sarif",
  };
}

/** The project's own group in a pom, its parent's and its dependencies' aside; "" when it names none. */
export function pomGroup(pom: string): string {
  const own = pom.replace(
    /<(parent|dependencies|dependencyManagement|build|profiles|reporting|plugins|pluginRepositories|repositories)\b[\s\S]*?<\/\1>/g,
    ""
  );
  return (/<groupId>\s*([\w.-]+)\s*<\/groupId>/.exec(own) || [])[1] || "";
}

/**
 * Coverage with JaCoCo's agent on the project's classes only (REQ-250). With
 * every class instrumented, Testcontainers' were too: its container stop ran
 * into JaCoCo's dump at shutdown and Surefire killed the JVM after 30 s, on
 * every run of a Spring Boot API (truck-flote, S36).
 */
function jacocoCoverage(mvn: string, group: string): string {
  const report = "org.jacoco:jacoco-maven-plugin:0.8.12:report";
  if (!group) return `${mvn} org.jacoco:jacoco-maven-plugin:0.8.12:prepare-agent test ${report}`;
  const agent =
    "org.apache.maven.plugins:maven-dependency-plugin:3.8.1:copy -Dartifact=org.jacoco:org.jacoco.agent:0.8.12:jar:runtime -DoutputDirectory=target/jacoco-agent -Dmdep.stripVersion=true";
  return `${mvn} ${agent} test ${report} '-DargLine=-javaagent:target/jacoco-agent/org.jacoco.agent-runtime.jar=destfile=target/jacoco.exec,includes=${group}.*'`;
}

function maven(projectDir: string, level: Level, dir = ""): PresetCheck[] {
  const appDir = path.join(projectDir, dir);
  const pom = read(appDir, "pom.xml");
  const image = IMAGES.maven(javaVersion(appDir));
  const m2 = ["specgate-m2:/root/.m2"];
  const mvn = "mvn -B -q";
  // REQ-238: the tests start containers; they need the host's Docker.
  const testcontainers = /org\.testcontainers/.test(pom);
  // REQ-237: Maven resolves what a parent POM or a BOM manages, with its own
  // repositories and cache; osv-scanner then reads that bill of materials.
  const [secrets, dependencies] = shared(projectDir, level, inApp(dir, "target/bom.json"), true);
  const checks: PresetCheck[] = [
    secrets,
    {
      name: "sbom",
      // REQ-276: an application whose pom skips deploy (Quarkus) still has
      // dependencies to scan; CycloneDX otherwise writes nothing for it.
      run: cdApp(
        dir,
        `${mvn} org.cyclonedx:cyclonedx-maven-plugin:2.9.1:makeBom -DoutputFormat=json -DoutputName=bom -Dcyclonedx.skipNotDeployed=false`
      ),
      when: dependencies.when,
      image,
      volumes: m2,
    },
    { ...dependencies, needs: "sbom" },
    {
      name: "coverage",
      run: cdApp(dir, jacocoCoverage(mvn, pomGroup(pom))),
      when: "attempt",
      image,
      volumes: m2,
      report: `jacoco:${inApp(dir, "target/site/jacoco/jacoco.xml")}`,
      timeout: 1800,
      docker: testcontainers,
    },
    {
      name: "spotbugs",
      run: cdApp(
        dir,
        `${mvn} compile com.github.spotbugs:spotbugs-maven-plugin:4.8.6.6:spotbugs -Dspotbugs.sarifOutput=true`
      ),
      when: level === "strict" ? "attempt" : "end",
      image,
      volumes: m2,
      sarif: inApp(dir, "target/spotbugsSarif.json"),
    },
  ];
  if (level === "strict") {
    checks.push(
      {
        name: "pmd",
        run: cdApp(
          dir,
          `${mvn} org.apache.maven.plugins:maven-pmd-plugin:3.26.0:pmd -Dformat=net.sourceforge.pmd.renderers.SarifRenderer -DlinkXRef=false`
        ),
        when: "attempt",
        image,
        volumes: m2,
        sarif: inApp(dir, "target/pmd.sarif.json"),
      },
      semgrep(SEMGREP_RULES.maven),
      {
        name: "mutation",
        run: cdApp(
          dir,
          `${mvn} test-compile org.pitest:pitest-maven:mutationCoverage -DtargetClasses=${dir ? `{changed_classes@${dir}}` : "{changed_classes}"} -DoutputFormats=XML -DtimestampedReports=false`
        ),
        when: "end",
        image,
        volumes: m2,
        report: `pit:${inApp(dir, "target/pit-reports/mutations.xml")}`,
        timeout: 3600,
        docker: testcontainers,
        missing: /pitest-maven/.test(pom)
          ? undefined
          : "Mutation needs pitest-maven with pitest-junit5-plugin declared in pom.xml (JUnit 5 cannot be added from the command line); add them and uncomment:",
      }
    );
  }
  return checks;
}

function gradle(projectDir: string, level: Level, dir = ""): PresetCheck[] {
  const appDir = path.join(projectDir, dir);
  const build = `${read(appDir, "build.gradle")}\n${read(appDir, "build.gradle.kts")}`;
  // osv-scanner reads Gradle's lockfile, not the build script: dependency locking must be on.
  const lock = inApp(dir, "gradle.lockfile");
  const image = IMAGES.gradle(javaVersion(appDir));
  const cache = ["specgate-gradle:/home/gradle/.gradle"];
  // REQ-943: the project's own Gradle through its wrapper; the image's otherwise.
  const wrapper = fs.existsSync(path.join(appDir, "gradlew"));
  const gw = `${wrapper ? "./gradlew" : "gradle"} --no-daemon -q`;
  const plugin = (id: string) => build.includes(`'${id}'`) || build.includes(`"${id}"`);
  const pmdPlugin = /\bid\s*\(?\s*['"]pmd['"]|apply\s+plugin:\s*['"]pmd['"]|^\s*pmd\s*$/m.test(
    build
  );
  const gradleOk =
    !wrapper || gradleAtLeast(read(appDir, "gradle/wrapper/gradle-wrapper.properties"), 9, 4);
  const checks: PresetCheck[] = [
    ...shared(projectDir, level, lock),
    {
      name: "coverage",
      run: cdApp(dir, `${gw} test jacocoTestReport`),
      when: "attempt",
      image,
      volumes: cache,
      report: `jacoco:${inApp(dir, "build/reports/jacoco/test/jacocoTestReport.xml")}`,
      docker: /org\.testcontainers/.test(build),
      timeout: 1800,
      missing: /\bjacoco\b/.test(build)
        ? undefined
        : "Coverage needs the jacoco plugin applied, with reports { xml.required = true }; add it and uncomment:",
    },
    {
      name: "spotbugs",
      run: cdApp(dir, `${gw} spotbugsMain`),
      when: level === "strict" ? "attempt" : "end",
      image,
      volumes: cache,
      sarif: inApp(dir, "build/reports/spotbugs/main.sarif"),
      missing: plugin("com.github.spotbugs")
        ? undefined
        : "SpotBugs needs the com.github.spotbugs plugin with spotbugsMain { reports { sarif { required = true } } }; add it and uncomment:",
    },
  ];
  if (level === "strict") {
    checks.push(
      {
        name: "pmd",
        run: cdApp(dir, `${gw} pmdMain`),
        when: "attempt",
        image,
        volumes: cache,
        sarif: inApp(dir, "build/reports/pmd/main.sarif.json"),
        missing:
          pmdPlugin && gradleOk
            ? undefined
            : "PMD needs the pmd plugin with tasks.named('pmdMain') { reports { sarif.required = true } }, on Gradle 9.4 or later; add it and uncomment:",
      },
      semgrep(SEMGREP_RULES.gradle),
      {
        name: "mutation",
        // gradle-pitest-plugin takes no targets on the command line: an init
        // script sets them, after the project's own configuration.
        run: cdApp(
          dir,
          `printf %s "${PITEST_INIT}" > /tmp/specgate-pitest.gradle && ${gw} -I /tmp/specgate-pitest.gradle pitest -PspecgateTargets=${dir ? `{changed_classes@${dir}}` : "{changed_classes}"}`
        ),
        when: "end",
        image,
        volumes: cache,
        report: `pit:${inApp(dir, "build/reports/pitest/mutations.xml")}`,
        timeout: 3600,
        docker: /org\.testcontainers/.test(build),
        missing: plugin("info.solidsoft.pitest")
          ? undefined
          : "Mutation needs the info.solidsoft.pitest plugin with pitest { junit5PluginVersion = '1.2.3' }; add it and uncomment:",
      }
    );
  }
  return checks;
}

/** The init script that points PIT at the changed classes (REQ-943). */
const PITEST_INIT =
  "allprojects{afterEvaluate{p->p.plugins.withId('info.solidsoft.pitest'){p.pitest{targetClasses.set(p.findProperty('specgateTargets').tokenize(','));outputFormats.set(['XML']);timestampedReports.set(false)}}}}";

/** Whether a wrapper's distributionUrl names Gradle major.minor or later. */
export function gradleAtLeast(properties: string, major: number, minor: number): boolean {
  const m = /gradle-(\d+)\.(\d+)/.exec(properties);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a > major || (a === major && b >= minor);
}

function node(projectDir: string, level: Level, dir = ""): PresetCheck[] {
  const appDir = path.join(projectDir, dir);
  let pkg: { devDependencies?: Record<string, string>; dependencies?: Record<string, string> } = {};
  try {
    pkg = JSON.parse(read(appDir, "package.json") || "{}");
  } catch {
    pkg = {};
  }
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const { lock, install } = nodeInstall(appDir);
  const slug =
    path
      .basename(appDir)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project";
  // node_modules lives in a volume: the host's may hold another platform's binaries.
  const volumes = [
    `specgate-nm-${slug}:/src/${inApp(dir, "node_modules")}`,
    "specgate-npm:/root/.npm",
  ];
  const inNode = (cmd: string) => cdApp(dir, `${install} && ${cmd}`);
  const tsconfig = fs.existsSync(path.join(appDir, "tsconfig.json"));
  const runner = deps.vitest ? "vitest" : deps.jest ? "jest" : "";
  const checks: PresetCheck[] = [...shared(projectDir, level, inApp(dir, lock))];
  checks.push(
    {
      name: "types",
      run: inNode("npx --no-install tsc --noEmit"),
      when: "attempt",
      image: IMAGES.node,
      volumes,
      missing: tsconfig ? undefined : "Types needs a tsconfig.json",
      unwritten: !tsconfig,
    },
    {
      name: "lint",
      run: inNode("npx --no-install eslint ."),
      when: "attempt",
      image: IMAGES.node,
      volumes,
      missing: deps.eslint ? undefined : "Lint needs eslint in devDependencies",
      unwritten: !deps.eslint,
    }
  );
  checks.push({
    name: "coverage",
    run: inNode(
      runner === "jest"
        ? "npx --no-install jest --coverage --coverageReporters=lcov"
        : "npx --no-install vitest run --coverage --coverage.reporter=lcov"
    ),
    when: "attempt",
    image: IMAGES.node,
    volumes,
    report: `lcov:${inApp(dir, "coverage/lcov.info")}`,
    timeout: 1800,
    missing: runner
      ? runner === "vitest" && !deps["@vitest/coverage-v8"] && !deps["@vitest/coverage-istanbul"]
        ? "Coverage needs @vitest/coverage-v8 in devDependencies; add it and uncomment:"
        : undefined
      : "Coverage needs Vitest or Jest; with one installed, uncomment:",
  });
  if (level === "strict") {
    // REQ-951: Stryker runs the project's own test runner, not its whole test command per mutant.
    const strykerRunner = runner === "jest" ? "jest" : "vitest";
    const runnerPlugin = `@stryker-mutator/${strykerRunner}-runner`;
    checks.push(semgrep(SEMGREP_RULES.node), {
      name: "mutation",
      run: inNode(
        `npx --no-install stryker run --testRunner ${strykerRunner} --mutate ${dir ? `{changed_src@${dir}}` : "{changed_src}"} --reporters json`
      ),
      when: "end",
      image: IMAGES.node,
      volumes,
      report: `stryker:${inApp(dir, "reports/mutation/mutation.json")}`,
      timeout: 3600,
      missing:
        deps["@stryker-mutator/core"] && deps[runnerPlugin]
          ? undefined
          : runner
            ? `Mutation needs @stryker-mutator/core and ${runnerPlugin} in devDependencies; add them and uncomment:`
            : "Mutation needs Vitest or Jest, with @stryker-mutator/core and its runner for it in devDependencies; add them and uncomment:",
    });
  }
  return checks;
}

/** A project whose build files Specgate does not know: what reads any text, and what is not there. */
function otherLanguage(projectDir: string, level: Level): PresetCheck[] {
  const [secrets, dependencies] = shared(projectDir, level, "package-lock.json");
  const none = (name: string): PresetCheck => ({
    ...dependencies,
    name,
    missing: `${name[0].toUpperCase()}${name.slice(1)} does not exist for this project: Specgate has it for Maven, Gradle and Node`,
    unwritten: true,
  });
  return level === "strict"
    ? [secrets, none("dependencies"), none("coverage"), semgrep([]), none("mutation")]
    : [secrets, none("dependencies"), none("coverage")];
}

/** The folders each stack's tools write, per application folder (REQ-258). */
const OUTPUTS: Record<Stack, string[]> = {
  node: ["coverage/", "reports/", ".stryker-tmp/"],
  maven: ["target/"],
  gradle: ["build/", ".gradle/"],
};

/** What `.gitignore` needs so a quality run leaves nothing untracked (REQ-258). */
export function toolOutputs(projectDir: string): string[] {
  const found = detectApps(projectDir);
  const apps: App[] = found.length ? found : [{ stack: "node", dir: "" }];
  const out = [".specgate/quality/"];
  for (const { stack, dir } of apps) {
    for (const o of OUTPUTS[stack]) out.push(dir ? `${dir.replace(/\\/g, "/")}/${o}` : o);
  }
  return [...new Set(out)];
}

/** Every check of a level for a project, named as it is written, those left off included. */
function presetChecks(projectDir: string, level: Level): PresetCheck[] {
  const found = detectApps(projectDir);
  // One Semgrep scan of the repository, with the rules of every stack in it.
  const rules = [
    ...new Set([
      ...found.flatMap((a) => SEMGREP_RULES[a.stack]),
      ...sourceLanguages(projectDir).flatMap((l) => LANGUAGE_RULES[l] ?? []),
    ]),
  ];
  const seen = new Set<string>(["commits"]);
  const out: PresetCheck[] = [];
  const add = (checks: PresetCheck[], stack: string, dir: string) => {
    for (const one of checks) {
      const c = one.name === "semgrep" ? semgrep(rules) : one;
      // One secrets and one Semgrep scan for the whole repository; per-app
      // checks get the stack's name, then the folder's when a stack repeats.
      if (seen.has(c.name) && (c.name === "secrets" || c.name === "semgrep")) continue;
      // One that is only said takes no name from those that are written.
      if (c.unwritten) {
        out.push(dir ? { ...c, missing: `${c.missing} (${dir})` } : c);
        continue;
      }
      let name = c.name;
      if (seen.has(name)) name = `${c.name}-${stack}`;
      if (seen.has(name) && dir) name = `${c.name}-${path.basename(dir)}`;
      seen.add(name);
      let check = { ...c, name };
      // A renamed check writes its own report: `osv.sarif` → `dependencies-node.sarif`.
      if (name !== c.name && check.sarif && check.sarif.startsWith(".specgate/quality/")) {
        const own = `.specgate/quality/${name}.sarif`;
        check = { ...check, run: check.run.split(check.sarif).join(own), sarif: own };
      }
      out.push(check);
    }
  };
  const of = { maven, gradle, node };
  for (const { stack, dir } of found) add(of[stack](projectDir, level, dir), stack, dir);
  if (!found.length) add(otherLanguage(projectDir, level), "", "");
  return out;
}

/** A check of the level that `quality init` did not turn on, and what the project lacks for it. */
export interface OffCheck {
  check: string;
  reason: string;
}

/** The checks of a level a project does not get (REQ-1021). */
export function offChecks(projectDir: string, level: Level): OffCheck[] {
  return presetChecks(projectDir, level)
    .filter((c) => c.missing)
    .map((c) => ({
      check: c.name,
      // `Coverage needs X; add it and uncomment:` is the file's comment: here, `needs X`.
      reason: c
        .missing!.replace(/; [^;]*\buncomment:$/, "")
        .replace(/^\S+ need(?= )/, "Dependencies needs")
        .replace(/^\S+ /, ""),
    }));
}

/** The `quality:` block a level writes for a project, as YAML lines. */
export function presetYaml(projectDir: string, level: Level): string {
  const lines = [
    "# Quality and security checks (ADR-0040), written by `specgate quality init`.",
    "# Every check runs in Docker, with tools that need no account. Take the",
    "# baseline once (`specgate quality baseline`) so only new findings fail.",
    `quality: ${level}`,
    "checks:",
    // REQ-234: Specgate checks this itself — no tool, so no container either.
    "  - name: commits",
    '    run: "builtin:commits"',
    "    when: attempt",
    "    runner: local",
  ];
  const sonar = [
    "  # SonarQube Community in Docker (REQ-226): starts a local server on first use",
    "  # (about 2 GB of memory) at http://127.0.0.1:9123, login admin/admin. Uncomment:",
    "  # - name: sonar",
    '  #   run: "builtin:sonar"',
    "  #   when: end",
    "  #   runner: docker",
    "  #   sarif: .specgate/quality/sonar.sarif",
    "  #   timeout: 1800",
    // REQ-227: a second agent reads the change against the requirement; it advises.
    "  - name: review",
    '    run: "builtin:review"',
    "    when: end",
    "    gate: false",
    "    runner: local",
  ];
  for (const c of presetChecks(projectDir, level)) if (!c.unwritten) lines.push(...render(c));
  if (level === "strict") lines.push(...sonar);
  return lines.join("\n") + "\n";
}

/** Keys the quality block owns in harness.config.yaml. */
// REQ-225: the thresholds are the person's; re-applying a level keeps them.
const OWNED = ["quality", "checks"];

/**
 * harness.config.yaml with its quality block replaced by this one: every
 * other line kept, the block's own comment lines dropped with it.
 */
export function withPreset(config: string, preset: string): string {
  const lines = config.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let skipping = false;
  for (const line of lines) {
    const top = /^([a-z_]+):/.exec(line);
    if (top) skipping = OWNED.includes(top[1]);
    else if (skipping && !/^(\s|#|$)/.test(line)) skipping = false;
    if (skipping) continue;
    if (/^# (Quality and security checks|Every check runs in Docker|baseline once)/.test(line))
      continue;
    out.push(line);
  }
  return `${out.join("\n").trimEnd()}\n\n${preset}`;
}
