package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.util.IconLoader
import javax.swing.Icon

/**
 * The plugin's icons, all from the specgate hexagon. Each has a `_dark`
 * twin that the IDE picks in a dark theme.
 */
object SpecgateIcons {
    private fun load(name: String): Icon = IconLoader.getIcon("/icons/$name.svg", SpecgateIcons::class.java)

    @JvmField val ToolWindow = load("specgate")
    @JvmField val ToolWindowDot = load("specgate_dot")

    @JvmField val Question = load("question")
    @JvmField val Review = load("review")
    @JvmField val Ask = load("ask")

    @JvmField val ReqDone = load("req_done")
    @JvmField val ReqApply = load("req_apply")
    @JvmField val ReqTodo = load("req_todo")
    @JvmField val ReqPartial = load("req_partial")
    @JvmField val ReqWaiting = load("req_waiting")

    @JvmField val Change = load("change")
    @JvmField val Archive = load("archive")
    @JvmField val GatePassed = load("gate_passed")
    @JvmField val GateFailed = load("gate_failed")
    @JvmField val GateSkipped = load("gate_skipped")
    @JvmField val Run = load("run")
    @JvmField val Branch = load("branch")
    @JvmField val Merged = load("merged")
    @JvmField val Conflict = load("conflict")

    /** Every icon by its file name, for the icon sheet test. */
    val all: Map<String, Icon> get() = mapOf(
        "specgate" to ToolWindow, "specgate_dot" to ToolWindowDot,
        "question" to Question, "review" to Review, "ask" to Ask,
        "req_done" to ReqDone, "req_apply" to ReqApply, "req_todo" to ReqTodo,
        "req_partial" to ReqPartial, "req_waiting" to ReqWaiting,
        "change" to Change, "archive" to Archive,
        "gate_passed" to GatePassed, "gate_failed" to GateFailed, "gate_skipped" to GateSkipped, "run" to Run,
        "branch" to Branch, "merged" to Merged, "conflict" to Conflict,
    )
}
