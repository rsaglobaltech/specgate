package com.rsaglobaltech.specgate.settings

import com.intellij.util.messages.Topic

/** The CLI's path changed: the tool window asks again. */
fun interface SpecgateListener {
    fun settingsChanged()

    companion object {
        @JvmField
        val TOPIC: Topic<SpecgateListener> = Topic.create("Specgate settings", SpecgateListener::class.java)
    }
}
