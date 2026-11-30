package com.rsaglobaltech.specgate.ui

import com.intellij.ui.JBColor
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.UIUtil
import java.awt.Color
import java.awt.Dimension
import java.awt.Graphics
import java.awt.Graphics2D
import java.awt.RenderingHints
import java.awt.geom.RoundRectangle2D
import javax.swing.JComponent

/**
 * specgate's colours (studio/src and docs/assets: the site and the studio), light
 * and dark, the same the icons use: the brand's orange for what to do now, its
 * green, amber and red for how things stand. Only accents: the backgrounds and
 * the text stay the IDE theme's, whichever it is.
 */
object Palette {
    /** The brand orange. On a light background, its darker text shade (--brand-text), to read. */
    val brand = JBColor(0xD9480F, 0xFF5B1F)
    /** The orange a filled shape takes, the same on both: the primary button, the hexagon. */
    val brandFill = JBColor(0xFF5B1F, 0xFF5B1F)
    val brandHover = JBColor(0xE6501A, 0xFF7A45)
    val brandPressed = JBColor(0xB93D0B, 0xE04E17)
    /** Text on the orange (--on-brand). */
    val onBrand = JBColor(0x160600, 0x160600)
    val green = JBColor(0x2C6B47, 0x8FD4A8)
    val amber = JBColor(0x855600, 0xE9BB5F)
    val red = JBColor(0xB42318, 0xFF8F7A)
    /** Changes and the archive: a colour of their own, outside the brand's. */
    val purple = JBColor(0x834DF0, 0xA571E6)
    val grey = JBColor(0xA8ADBD, 0x5A5D63)
    val track = JBColor(0xEBECF0, 0x393B40)
    /** The "next" block: the studio's cream in a light theme (--soft), its graphite in a dark one. */
    val nextBg = JBColor(0xEBE6DC, 0x1A1C21)
    val nextFg = JBColor(0x15161A, 0xF3EFE8)

    /** A tinted background behind a banner of this colour. */
    fun tint(c: Color): Color = JBColor(
        Color(c.red, c.green, c.blue, 28),
        Color(c.red, c.green, c.blue, 46),
    )

    fun of(kind: Kind): Color = when (kind) {
        Kind.DONE -> green
        Kind.APPLY -> brand
        Kind.WAITING -> amber
        else -> grey
    }
}

/**
 * A rounded bar cut into segments, one per kind of requirement, in the order
 * the work goes backwards: delivered first, so the bar fills from the left.
 */
class SegmentBar : JComponent() {
    private var segments: List<Pair<Color, Int>> = emptyList()

    fun set(values: List<Pair<Color, Int>>) {
        segments = values.filter { it.second > 0 }
        repaint()
    }

    override fun getPreferredSize() = Dimension(JBUI.scale(200), JBUI.scale(8))
    override fun getMinimumSize() = Dimension(JBUI.scale(40), JBUI.scale(8))

    override fun paintComponent(g: Graphics) {
        val g2 = g.create() as Graphics2D
        try {
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
            val h = JBUI.scale(8).toFloat()
            val y = (height - h) / 2
            val arc = h
            val w = width.toFloat()
            g2.color = Palette.track
            g2.fill(RoundRectangle2D.Float(0f, y, w, h, arc, arc))
            val total = segments.sumOf { it.second }
            if (total == 0) return
            val clip = RoundRectangle2D.Float(0f, y, w, h, arc, arc)
            g2.clip(clip)
            var x = 0f
            val gap = JBUI.scale(2).toFloat()
            segments.forEachIndexed { i, (color, n) ->
                val sw = w * n / total
                g2.color = color
                val last = i == segments.lastIndex
                g2.fill(java.awt.geom.Rectangle2D.Float(x, y, if (last) w - x else sw - gap, h))
                x += sw
            }
        } finally {
            g2.dispose()
        }
    }
}

/** A small coloured dot, for a legend. */
class Dot(private val color: Color) : javax.swing.Icon {
    override fun getIconWidth() = JBUI.scale(8)
    override fun getIconHeight() = JBUI.scale(8)
    override fun paintIcon(c: java.awt.Component?, g: Graphics, x: Int, y: Int) {
        val g2 = g.create() as Graphics2D
        try {
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
            g2.color = color
            g2.fillOval(x, y, iconWidth, iconHeight)
        } finally {
            g2.dispose()
        }
    }
}

/** A panel with a rounded, tinted background: the banners of the detail views. */
open class Card(private val accent: Color?) : javax.swing.JPanel(java.awt.BorderLayout()) {
    init {
        isOpaque = false
        border = JBUI.Borders.empty(8, 10)
    }

    override fun paintComponent(g: Graphics) {
        val g2 = g.create() as Graphics2D
        try {
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
            val arc = JBUI.scale(10).toFloat()
            g2.color = accent?.let(Palette::tint) ?: JBColor(Color(0, 0, 0, 10), Color(255, 255, 255, 14))
            g2.fill(RoundRectangle2D.Float(0f, 0f, width.toFloat(), height.toFloat(), arc, arc))
            if (accent != null) {
                g2.color = accent
                g2.fill(RoundRectangle2D.Float(0f, 0f, JBUI.scale(3).toFloat(), height.toFloat(), arc / 2, arc / 2))
            }
        } finally {
            g2.dispose()
        }
        super.paintComponent(g)
    }
}

/**
 * IBM Plex Mono, specgate's monospace (OFL, studio/fonts), for what a person
 * reads as one word: a command, a branch, a hash. It carries Latin only, so
 * whatever a tool prints (✔, ✖, →) goes in [consoleFont].
 */
fun monoFont(): java.awt.Font = (PlexMono.regular ?: java.awt.Font(java.awt.Font.MONOSPACED, java.awt.Font.PLAIN, 12))
    .deriveFont(UIUtil.getLabelFont().size2D)

/** The IDE's own monospace, for output: it falls back for any character. */
fun consoleFont() = JBUI.Fonts.create(java.awt.Font.MONOSPACED, UIUtil.getLabelFont().size)

private object PlexMono {
    val regular: java.awt.Font? by lazy {
        try {
            PlexMono::class.java.getResourceAsStream("/fonts/IBMPlexMono-400.ttf")?.use {
                java.awt.Font.createFont(java.awt.Font.TRUETYPE_FONT, it)
            }
        } catch (e: Exception) {
            null
        }
    }
}

/**
 * The primary button in the brand's orange, with dark text, as on the site:
 * plain Swing (BasicButtonUI), so no IDE internals; the IDE theme keeps every
 * other button. It sits in the same 3px margin the IDE's buttons keep for their
 * focus ring, so a row of both lines up.
 */
class BrandButtonUI : javax.swing.plaf.basic.BasicButtonUI() {
    override fun installDefaults(b: javax.swing.AbstractButton) {
        super.installDefaults(b)
        b.isOpaque = false
        b.isContentAreaFilled = false
        b.isRolloverEnabled = true
        b.isFocusPainted = false
        b.foreground = Palette.onBrand
        b.font = com.intellij.util.ui.JBFont.label().asBold()
        // 2px of margin all round, as the IDE's buttons paint theirs, and 4px more on
        // the right: the next button's margin is transparent too, and they touched.
        b.border = JBUI.Borders.empty(2 + 3, 2 + 14, 2 + 3, 2 + 14 + 4)
        b.iconTextGap = JBUI.scale(6)
    }

    override fun getPreferredSize(c: JComponent): Dimension {
        val d = super.getPreferredSize(c)
        return Dimension(maxOf(d.width, JBUI.scale(72)), maxOf(d.height, ideButtonHeight()))
    }

    override fun paint(g: Graphics, c: JComponent) {
        val b = c as javax.swing.AbstractButton
        val g2 = g.create() as Graphics2D
        try {
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
            val m = JBUI.scale(2).toFloat()
            val gap = JBUI.scale(4).toFloat()
            val arc = JBUI.scale(8).toFloat()
            val shape = RoundRectangle2D.Float(m, m, c.width - 2 * m - gap, c.height - 2 * m, arc, arc)
            g2.color = when {
                !b.isEnabled -> Palette.track
                b.model.isPressed -> Palette.brandPressed
                b.model.isRollover -> Palette.brandHover
                else -> Palette.brandFill
            }
            g2.fill(shape)
            if (b.isFocusOwner) {
                g2.color = Palette.brand
                g2.stroke = java.awt.BasicStroke(JBUI.scale(2).toFloat())
                g2.draw(RoundRectangle2D.Float(m / 2, m / 2, c.width - m - gap, c.height - m, arc + m, arc + m))
            }
        } finally {
            g2.dispose()
        }
        b.foreground = if (b.isEnabled) Palette.onBrand else UIUtil.getLabelDisabledForeground()
        super.paint(g, c)
    }

    private fun ideButtonHeight(): Int = javax.swing.JButton("X").preferredSize.height

    companion object {
        /** Gives a button the brand's look, and gives it back after a theme change resets its UI. */
        fun install(b: javax.swing.AbstractButton) {
            b.setUI(BrandButtonUI())
            // The UI DSL lays buttons out by the IDE button's invisible margins
            // unless told the real ones; without this the next one overlapped it.
            b.putClientProperty(
                com.intellij.ui.dsl.builder.DslComponentProperty.VISUAL_PADDINGS,
                com.intellij.ui.dsl.gridLayout.UnscaledGaps(2, 2, 2, 6),
            )
            if (b.getClientProperty(KEY) == null) {
                b.putClientProperty(KEY, true)
                b.addPropertyChangeListener("UI") { if (b.ui !is BrandButtonUI) b.setUI(BrandButtonUI()) }
            }
        }

        private const val KEY = "specgate.brandButton"
    }
}

/** The studio's "next" block: cream or graphite with the theme, the brand's orange on its edge. */
class NextCard : javax.swing.JPanel(java.awt.BorderLayout()) {
    init {
        isOpaque = false
        border = JBUI.Borders.empty(8, 12, 8, 10)
    }

    override fun paintComponent(g: Graphics) {
        val g2 = g.create() as Graphics2D
        try {
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
            val arc = JBUI.scale(10).toFloat()
            g2.color = Palette.nextBg
            g2.fill(RoundRectangle2D.Float(0f, 0f, width.toFloat(), height.toFloat(), arc, arc))
            g2.color = Palette.brandFill
            g2.fill(RoundRectangle2D.Float(0f, 0f, JBUI.scale(3).toFloat(), height.toFloat(), arc / 2, arc / 2))
        } finally {
            g2.dispose()
        }
        super.paintComponent(g)
    }
}

/** A tinted card around a small UI DSL panel. Top level, so `panel` here is never a nested sub-panel. */
fun card(accent: Color?, content: com.intellij.ui.dsl.builder.Panel.() -> Unit): JComponent = Card(accent).apply {
    add(com.intellij.ui.dsl.builder.panel(content).apply { isOpaque = false }, java.awt.BorderLayout.CENTER)
}


/** specgate's mark, drawn (no font carries ⬡ everywhere): an outlined hexagon with its dot. */
class HexIcon(private val color: Color, private val size: Int = 12) : javax.swing.Icon {
    override fun getIconWidth() = JBUI.scale(size)
    override fun getIconHeight() = JBUI.scale(size)
    override fun paintIcon(c: java.awt.Component?, g: Graphics, x: Int, y: Int) {
        val g2 = g.create() as Graphics2D
        try {
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
            val s = iconWidth.toDouble()
            val cx = x + s / 2
            val cy = y + s / 2
            val r = s / 2 - JBUI.scale(1)
            val hex = java.awt.geom.Path2D.Double()
            for (i in 0 until 6) {
                val a = Math.toRadians(-90.0 + 60 * i)
                val px = cx + r * Math.cos(a)
                val py = cy + r * Math.sin(a)
                if (i == 0) hex.moveTo(px, py) else hex.lineTo(px, py)
            }
            hex.closePath()
            g2.color = color
            g2.stroke = java.awt.BasicStroke(com.intellij.ui.scale.JBUIScale.scale(1.6f), java.awt.BasicStroke.CAP_ROUND, java.awt.BasicStroke.JOIN_ROUND)
            g2.draw(hex)
            val d = s / 4.5
            g2.fill(java.awt.geom.Ellipse2D.Double(cx - d / 2, cy - d / 2, d, d))
        } finally {
            g2.dispose()
        }
    }
}
