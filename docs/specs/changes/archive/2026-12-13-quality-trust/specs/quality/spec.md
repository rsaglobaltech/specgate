# Delta — quality

## ADDED Requirements

### Requirement: REQ-930 — A volume is a named volume on every platform

The system SHALL accept, in a check's `volumes`, only `name:/path`, optionally followed by `:ro` or `:rw`, where `name` is a Docker volume name of at least two characters — a letter or digit, then letters, digits, `_`, `.` or `-` — and SHALL refuse anything else as a host folder with `config_value_invalid` from `config set` and as a problem of the file when it is read, so that a Windows drive path such as `c:/Users:/data` is not mounted as a host folder.

#### Scenario: SCN-930a — Windows drive paths are refused

- GIVEN checks whose `volumes` list, one each, `c:/Users:/data`, `C:\x:/y`, `/host:/y` and `cc:/x:/y`
- WHEN the configuration is read
- THEN each is refused as a host folder, and `specgate-m2:/root/.m2` and `cache:/data:ro` are accepted

<!-- specgate:trace status=Implemented feature=features/quality/REQ-930.feature actor=Developer kind=functional -->

### Requirement: REQ-931 — SonarQube's credentials never reach a command line

The system SHALL pass the login and the token it uses to talk to the local SonarQube to its HTTP helper through the standard input, never as an argument, so no other process can read them from the process list.

#### Scenario: SCN-931a — The helper's arguments hold no credential

- GIVEN a call to the local SonarQube with the login `admin:admin`
- WHEN the helper process is prepared
- THEN no argument contains `admin:admin`, and its standard input does

<!-- specgate:trace status=Implemented feature=features/quality/REQ-931.feature actor=Developer kind=functional -->

### Requirement: REQ-932 — SonarQube's token is kept outside the project

The system SHALL keep the analysis token it creates in the person's home folder (`~/.specgate/sonar/`, one file per project), outside the project that every check container mounts, and SHALL move a token kept in the project's `.specgate/sonar.local` by an earlier version there the first time it reads it, deleting the old file.

#### Scenario: SCN-932a — A token kept in the project moves out

- GIVEN a project whose `.specgate/sonar.local` holds the token `t-1`
- WHEN the kept token is read
- THEN it is `t-1`, the project's `.specgate/sonar.local` is gone, and the token is kept in a file outside the project

<!-- specgate:trace status=Implemented feature=features/quality/REQ-932.feature actor=Developer kind=functional -->

## MODIFIED Requirements

### Requirement: REQ-226 — SonarQube Community in Docker, without an account

The system SHALL provide a built-in check, `run: builtin:sonar`, that starts SonarQube Community in a named container on a private Docker network, published on 127.0.0.1 only, when it is not running; creates an analysis token once with the server's default login and keeps it outside the project, as REQ-932 says — never changing the person's password, and taking `SONAR_TOKEN` from the environment first; analyses the project with the scanner image (Java sources, tests and classes when the project has them); and writes the open issues as SARIF with SonarQube's line hash as the fingerprint, so the baseline and the change's files judge them like any other check's. The strict preset SHALL list it commented, saying it needs about 2 GB of memory. Snyk and Aikido wait for an account.

> Amended by quality-trust: the token was kept inside the project, which every check container mounts (#620).

#### Scenario: SCN-226a — SonarQube's issues as SARIF

- GIVEN two SonarQube issues, one BLOCKER on line 5 of src/main/java/com/shop/Repo.java with a line hash, one MINOR without a line
- WHEN they are written as SARIF
- THEN they are an error and a note, in the repository's paths, the first fingerprinted by its hash

#### Scenario: SCN-226b — What the scanner is told

- GIVEN a Maven project with src/main/java, src/test/java and target/classes, and a Node project with neither
- WHEN their scanner properties are built
- THEN the first names the Java sources, tests and classes, the second the whole folder without node_modules, dist, coverage or .specgate

#### Scenario: SCN-226c — A real analysis judged against the baseline

- GIVEN SPECGATE_TEST_SONAR set and Docker answering, the Maven fixture with its baseline taken by the sonar check, and a change comparing Strings with ==
- WHEN the end checks run
- THEN sonar fails on Discount.java:5 only, the fixture's own issues held back

<!-- specgate:trace actor=Developer feature=features/quality/REQ-226.feature kind=functional status=Implemented test=tests/unit/quality-sonar.test.ts -->
