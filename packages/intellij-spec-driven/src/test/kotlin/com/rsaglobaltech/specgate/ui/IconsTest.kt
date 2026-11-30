package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.util.IconLoader
import com.intellij.openapi.util.ScalableIcon
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.UIUtil
import java.awt.Color
import java.awt.image.BufferedImage
import java.io.File
import javax.imageio.ImageIO

class IconsTest : BasePlatformTestCase() {
    override fun setUp() {
        super.setUp()
        // A headless test application (a CI runner, no display) leaves icon
        // loading off and hands out a 1x1 empty icon; the IDE turns it on at start.
        IconLoader.activate()
    }

    /** The new UI's stripe button casts the tool window's icon to ScalableIcon. */
    fun testEveryIconScalesAndLoads() {
        for ((name, icon) in SpecgateIcons.all) {
            assertTrue("$name is not a ScalableIcon", icon is ScalableIcon)
            assertEquals("$name did not load at 16px", JBUI.scale(16), icon.iconWidth)
            for (suffix in listOf("", "_dark")) {
                assertNotNull("$name$suffix.svg is missing", javaClass.getResource("/icons/$name$suffix.svg"))
            }
        }
    }

    /** build/snapshots/icons.png: every icon at 4x, light row then dark row, as the IDE renders them. */
    fun testPaintsTheIconSheet() {
        val names = SpecgateIcons.all.keys.toList()
        val cell = 80
        val image = UIUtil.createImage(null, cell * names.size, cell * 2, BufferedImage.TYPE_INT_ARGB)
        val g = image.createGraphics()
        for ((row, pair) in listOf("" to Color(0xF7F8FA), "_dark" to Color(0x2B2D30)).withIndex()) {
            g.color = pair.second
            g.fillRect(0, row * cell, image.width, cell)
            names.forEachIndexed { i, name ->
                val icon = (IconLoader.getIcon("/icons/$name${pair.first}.svg", javaClass) as ScalableIcon).scale(4f)
                icon.paintIcon(null, g, i * cell + 8, row * cell + 8)
            }
        }
        g.dispose()
        File("build/snapshots").mkdirs()
        ImageIO.write(image, "png", File("build/snapshots/icons.png"))
        val plugin = (IconLoader.getIcon("/META-INF/pluginIcon.svg", javaClass) as ScalableIcon).scale(4f)
        val p = UIUtil.createImage(null, 340, 170, BufferedImage.TYPE_INT_ARGB)
        val pg = p.createGraphics()
        pg.color = Color.WHITE; pg.fillRect(0, 0, 170, 170)
        pg.color = Color(0x2B2D30); pg.fillRect(170, 0, 170, 170)
        plugin.paintIcon(null, pg, 5, 5)
        (IconLoader.getIcon("/META-INF/pluginIcon_dark.svg", javaClass) as ScalableIcon).scale(4f).paintIcon(null, pg, 175, 5)
        pg.dispose()
        ImageIO.write(p, "png", File("build/snapshots/pluginIcon.png"))
    }
}
