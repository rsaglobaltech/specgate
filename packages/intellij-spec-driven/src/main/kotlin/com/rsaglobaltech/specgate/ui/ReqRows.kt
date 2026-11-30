package com.rsaglobaltech.specgate.ui

import com.rsaglobaltech.specgate.cli.ProjectStatus
import com.rsaglobaltech.specgate.cli.Requirement
import javax.swing.Icon

/** A line of the requirements list: a group's title, or a requirement. */
sealed interface ReqRow {
    val key: String

    data class Header(val title: String) : ReqRow {
        override val key get() = "header:$title"
    }

    data class Item(val requirement: Requirement) : ReqRow {
        override val key get() = "req:${requirement.id}"
    }
}

/** How each `status` category reads and in which order the work goes. */
enum class Kind(val category: String, val group: String, val label: String) {
    APPLY("NEEDS_STATUS_UPDATE", "Ready to apply", "ready to apply"),
    WAITING("WAITING_FOR_ANSWER", "Waiting for an answer", "waiting for an answer"),
    TEST("NEEDS_TEST", "Needs its test", "needs its test"),
    CODE("NEEDS_IMPLEMENTATION", "Needs its code", "needs its code"),
    FEATURE("NEEDS_FEATURE", "Needs its scenario", "needs its scenario"),
    EVERYTHING("NEEDS_EVERYTHING", "Needs a test and code", "needs a test and code"),
    DONE("DONE", "Delivered", "delivered"),
    OTHER("", "Other", "");

    val icon: Icon
        get() = when (this) {
            APPLY -> SpecgateIcons.ReqApply
            WAITING -> SpecgateIcons.ReqWaiting
            TEST, CODE, FEATURE -> SpecgateIcons.ReqPartial
            EVERYTHING, OTHER -> SpecgateIcons.ReqTodo
            DONE -> SpecgateIcons.ReqDone
        }

    companion object {
        fun of(r: Requirement): Kind = entries.firstOrNull { it.category == r.category } ?: OTHER
    }
}

object ReqRows {
    /** Groups in the order the work goes; an empty one is left out. */
    fun of(s: ProjectStatus, change: String? = null): List<ReqRow> = buildList {
        val shown = s.requirements.filter { change == null || it.change == change }
        for (kind in Kind.entries) {
            val items = shown.filter { Kind.of(it) == kind }
            if (items.isEmpty()) continue
            add(ReqRow.Header("${kind.group} (${items.size})"))
            items.forEach { add(ReqRow.Item(it)) }
        }
    }

    /** How many requirements of each kind: the summary bar's segments. */
    fun counts(s: ProjectStatus): Map<Kind, Int> = s.requirements.groupingBy { Kind.of(it) }.eachCount()

    /** The tab: delivered of total. */
    fun title(s: ProjectStatus?): String =
        if (s == null || s.total == 0) "Requirements" else "Requirements ${s.done}/${s.total}"

    /**
     * Where the requirement's text is: its change's delta while the change
     * is open, the capability's spec once archived. Paths from the layout
     * `propose` and `archive` write; the caller checks the file exists.
     */
    fun specFiles(r: Requirement): List<String> = buildList {
        val cap = r.capability
        if (r.change != null) {
            if (cap != null) add("docs/specs/changes/${r.change}/specs/$cap/spec.md")
            add("docs/specs/changes/${r.change}/specs/${r.change}/spec.md")
        }
        if (cap != null) add("docs/specs/capabilities/$cap/spec.md")
        add("spec.md")
    }.distinct()

    /** The commands the plugin runs itself when `status` names them as next. */
    fun runnable(argv: List<String>): Boolean = argv.firstOrNull() in setOf("apply", "archive", "check")
}
