package com.rsaglobaltech.specgate.cli

import java.io.File

/**
 * Where the specgate CLI is, in the order a team expects: the path set in the
 * IDE's settings, the project's own install (`node_modules/.bin`, in the
 * project or a folder above it, as in a monorepo), then `PATH`.
 */
object SpecgateLocator {
    fun locate(
        projectRoot: File?,
        configured: String?,
        path: String?,
        windows: Boolean,
        pathSeparator: Char = File.pathSeparatorChar,
        exists: (File) -> Boolean = { it.isFile },
    ): File? {
        configured?.trim()?.takeIf { it.isNotEmpty() }?.let { return File(it) }
        val names = if (windows) listOf("specgate.cmd", "specgate.exe", "specgate") else listOf("specgate")
        var dir = projectRoot
        while (dir != null) {
            names.map { File(dir, "node_modules/.bin/$it") }.firstOrNull(exists)?.let { return it }
            dir = dir.parentFile
        }
        for (entry in (path ?: "").split(pathSeparator).filter { it.isNotBlank() }) {
            names.map { File(entry, it) }.firstOrNull(exists)?.let { return it }
        }
        return null
    }
}
