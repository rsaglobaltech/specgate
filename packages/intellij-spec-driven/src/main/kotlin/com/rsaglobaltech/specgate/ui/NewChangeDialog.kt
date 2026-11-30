package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.DialogWrapper
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.COLUMNS_MEDIUM
import com.intellij.ui.dsl.builder.bindItem
import com.intellij.ui.dsl.builder.bindText
import com.intellij.ui.dsl.builder.columns
import com.intellij.ui.dsl.builder.panel
import javax.swing.JComponent

/** `specgate propose <id> [--kind] [--capability]`, as a form. */
class NewChangeDialog(project: Project) : DialogWrapper(project) {
    var changeId = ""
        private set
    private var kindChoice = NONE
    private var capabilityText = ""

    val kind: String? get() = kindChoice.takeIf { it != NONE }
    val capability: String? get() = capabilityText.trim().ifEmpty { null }

    init {
        title = "New Change"
        setOKButtonText("Propose")
        init()
    }

    override fun createCenterPanel(): JComponent = panel {
        row("Change id:") {
            textField().bindText(::changeId).columns(COLUMNS_MEDIUM).align(AlignX.FILL)
                .focused()
                .comment("Lowercase letters, digits and hyphens, like <code>add-dynamic-pricing</code>.")
                .validationOnApply {
                    when {
                        it.text.isBlank() -> error("Name the change.")
                        !ID.matches(it.text.trim()) -> error("Lowercase letters, digits and hyphens only.")
                        else -> null
                    }
                }
        }
        row("Kind:") {
            comboBox(listOf(NONE, "enhancement", "bug")).bindItem({ kindChoice }, { kindChoice = it ?: NONE })
                .comment("Release notes group changes by it.")
        }
        row("Capability:") {
            textField().bindText(::capabilityText).columns(COLUMNS_MEDIUM)
                .comment("The capability its delta changes. Empty: named after the change.")
        }
        row {
            comment(
                "Opens docs/specs/changes/&lt;id&gt;/ with its tasks, a reserved range of requirement ids and a delta to write.",
            )
        }
    }

    override fun doOKAction() {
        super.doOKAction()
        changeId = changeId.trim()
    }

    private companion object {
        const val NONE = "—"
        val ID = Regex("^[a-z0-9][a-z0-9-]*$")
    }
}
