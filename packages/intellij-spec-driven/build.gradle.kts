// JetBrains plugin build. Requires a JDK 21 and Gradle; built by its own CI job,
// not by the Node pipeline (see README). The plugin calls the specgate CLI with
// --json and never reads the Markdown itself: the CLI stays the only owner of
// the format.
import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmDefaultMode
import org.jetbrains.kotlin.gradle.dsl.KotlinVersion

plugins {
    id("java")
    id("org.jetbrains.kotlin.jvm") version "2.3.21"
    id("org.jetbrains.intellij.platform") version "2.20.1"
}

group = "com.rsaglobaltech"
version = providers.gradleProperty("pluginVersion").get()

repositories {
    mavenCentral()
    intellijPlatform {
        defaultRepositories()
    }
}

dependencies {
    intellijPlatform {
        // The oldest platform supported: what the plugin compiles against.
        intellijIdeaCommunity(providers.gradleProperty("platformVersion"))
        // Optional at run time (specgate-git.xml): the Branches tab.
        bundledPlugin("Git4Idea")
        pluginVerifier()
        zipSigner()
        testFramework(TestFrameworkType.Platform)
    }
    testImplementation("junit:junit:4.13.2")
}

intellijPlatform {
    pluginConfiguration {
        version = providers.gradleProperty("pluginVersion")
        // What's new, on the Marketplace page and in the IDE's plugin manager.
        changeNotes = """
            <p><b>0.1.0</b> — first release.</p>
            <ul>
              <li>Requirements, Changes, Questions and Gate tabs over the specgate CLI.</li>
              <li>Answer questions and review assumptions from <code>questions.md</code> and
                  <code>assumptions.md</code>: a gutter icon on each line, or Alt+Enter.</li>
              <li>Harness tab: implement a requirement with your coding agent and follow each attempt
                  and gate stage live, with tokens and cost when the agent reports them.</li>
              <li>Branches tab: each <code>harness/REQ-NNN</code> branch, its diffs and log, merged with
                  the IDE's own merge and conflict resolver.</li>
              <li>Connect agents: Claude Code, Codex, OpenCode, JetBrains Air and the AI Assistant's chat to
                  specgate's MCP server in one step; the Harness tab shows whether the Docker sandbox holds
                  each agent's credential.</li>
            </ul>
        """.trimIndent()
        ideaVersion {
            sinceBuild = providers.gradleProperty("sinceBuild")
            untilBuild = provider { null }
        }
    }
    pluginVerification {
        ides {
            recommended()
        }
    }
    signing {
        certificateChain = providers.environmentVariable("CERTIFICATE_CHAIN")
        privateKey = providers.environmentVariable("PRIVATE_KEY")
        password = providers.environmentVariable("PRIVATE_KEY_PASSWORD")
    }
    publishing {
        token = providers.environmentVariable("PUBLISH_TOKEN")
    }
    buildSearchableOptions = false
}

kotlin {
    jvmToolchain(21)
    compilerOptions {
        // 2024.3 bundles Kotlin 2.0's standard library: use nothing newer.
        apiVersion = KotlinVersion.KOTLIN_2_0
        languageVersion = KotlinVersion.KOTLIN_2_0
        // Inherit the platform interfaces' default methods instead of copying
        // bridges to them, which the Plugin Verifier reports as internal API use.
        jvmDefault = JvmDefaultMode.NO_COMPATIBILITY
    }
}

// `./gradlew runWebStorm`: the plugin in a sandboxed copy of a local WebStorm
// (its settings untouched). -PwebstormPath=… when it is not in /Applications.
val webstorm = providers.gradleProperty("webstormPath").orElse("/Applications/WebStorm.app").get()
if (file(webstorm).exists()) {
    intellijPlatformTesting {
        runIde {
            register("runWebStorm") {
                localPath = file(webstorm)
                task {
                    providers.gradleProperty("openProject").orNull?.let { args(it) }
                }
            }
            // The same, driven over HTTP by JetBrains' Robot server on :8580,
            // with first-run dialogs off: for looking at the plugin unattended.
            register("runWebStormForUiTests") {
                localPath = file(webstorm)
                task {
                    providers.gradleProperty("openProject").orNull?.let { args(it) }
                    // -PuserHome=…: a home of its own, so what it connects (~/.jetbrains) is not yours.
                    providers.gradleProperty("userHome").orNull?.let { home ->
                        environment("HOME", home)
                        systemProperty("user.home", home)
                    }
                    jvmArgumentProviders += CommandLineArgumentProvider {
                        listOf(
                            "-Drobot-server.port=8580",
                            "-Dide.mac.message.dialogs.as.sheets=false",
                            "-Djb.privacy.policy.text=<!--999.999-->",
                            "-Djb.consents.confirmation.enabled=false",
                            "-Didea.trust.all.projects=true",
                            "-Dide.show.tips.on.startup.default.value=false",
                            "-Didea.initially.ask.config=never",
                        )
                    }
                }
                plugins {
                    robotServerPlugin()
                }
            }
        }
    }
}

// A failed test says why in the build's own output: CI keeps no test reports.
tasks.withType<Test>().configureEach {
    testLogging {
        events("failed")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
}
