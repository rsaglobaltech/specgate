package com.rsaglobaltech.specgate.settings

import com.intellij.openapi.fileChooser.FileChooserDescriptorFactory
import com.intellij.openapi.options.Configurable
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.TextFieldWithBrowseButton
import com.intellij.ui.components.JBLabel
import com.intellij.util.ui.FormBuilder
import javax.swing.JComponent

/** Settings | Tools | Specgate: the CLI's path, and which one would run. */
class SpecgateConfigurable(private val project: Project) : Configurable {
    private val path = TextFieldWithBrowseButton()
    private val found = JBLabel()

    override fun getDisplayName(): String = "Specgate"

    override fun createComponent(): JComponent {
        path.addBrowseFolderListener(
            project,
            FileChooserDescriptorFactory.createSingleFileNoJarsDescriptor()
                .withTitle("Specgate CLI")
                .withDescription("The specgate executable. Leave empty to use node_modules/.bin, then PATH."),
        )
        path.textField.document.addDocumentListener(object : com.intellij.ui.DocumentAdapter() {
            override fun textChanged(e: javax.swing.event.DocumentEvent) = showFound()
        })
        return FormBuilder.createFormBuilder()
            .addLabeledComponent("Specgate CLI:", path)
            .addComponentToRightColumn(found)
            .addVerticalGap(12)
            .addComponent(
                javax.swing.JButton("Connect Your Agents…").apply {
                    toolTipText = "Specgate's tools and skills for JetBrains Air and the AI Assistant's agents"
                    addActionListener { com.rsaglobaltech.specgate.ui.ConnectAgentsDialog(project).show() }
                },
            )
            .addComponentFillVertically(javax.swing.JPanel(), 0)
            .panel
    }

    private fun showFound() {
        val exe = SpecgateSettings.of(project).executable(path.text)
        found.text = if (exe == null) "Not found: install it with npm i -D @rsaglobaltech/specgate, or set the path."
        else "Runs ${exe.path}"
    }

    override fun isModified(): Boolean = path.text.trim() != SpecgateSettings.of(project).cliPath

    override fun apply() {
        SpecgateSettings.of(project).cliPath = path.text
        project.messageBus.syncPublisher(SpecgateListener.TOPIC).settingsChanged()
    }

    override fun reset() {
        path.text = SpecgateSettings.of(project).cliPath
        showFound()
    }
}
