"use client"

// designlang effects: Light sweep.
// Written for the library; no third-party code.
// A soft band of light that passes across a line of text now and then, like
// light catching metal: a bright core with a coloured fringe on either side
// and a bloom around it. The text is a readable colour the whole time; the
// light is painted through the letters, never as a layer over them.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, onThemeChange, readColor, useInView, useReducedMotion, type Rgb } from "./lib/fx"

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const light = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

// Two layers: the band, which slides, and the shading under it, which stays.
const START = "100% 0, 0 0"
const END = "0% 0, 0 0"
const CURVE = "cubic-bezier(0.45, 0, 0.3, 1)"

export type LightSweepProps = {
  text?: string
  /** How fast the band crosses. 1 is a little under two seconds. */
  speed?: number
  /** Seconds of rest between one sweep and the next. */
  pause?: number
  /** Width of the band, as a share of the width of the text. */
  width?: number
  /** Lean of the band, in degrees from upright. */
  angle?: number
  /** The text colour. Any CSS colour. */
  color?: string
  /**
   * The colour of the band's core. "auto" works it out from the page: on a
   * dark page the core is the full text colour over letters shaded a little
   * darker; on a light page it is a paler tint of the text colour.
   */
  band?: string
  /** The colour of the fringe on the band's leading edge. */
  lead?: string
  /** The colour of the fringe on the band's trailing edge. */
  trail?: string
  /** When it runs: over and over, or each time the text is pointed at. */
  trigger?: "repeat" | "hover"
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
  /** Used instead of `text` when given. Plain text works best. */
  children?: React.ReactNode
}

export function LightSweep({
  text = "Reminders that get read",
  speed = 1,
  pause = 2.2,
  width = 0.4,
  angle = 20,
  color = "var(--foreground)",
  band: bandColor = "auto",
  lead = "var(--ring)",
  trail = "var(--primary)",
  trigger = "repeat",
  as: Tag = "span",
  className,
  children,
}: LightSweepProps) {
  const ref = React.useRef<HTMLElement>(null)
  const face = React.useRef<HTMLSpanElement>(null)
  const bloom = React.useRef<HTMLSpanElement>(null)
  const single = React.useRef<Animation[]>([])
  const reduced = useReducedMotion()
  const inView = useInView(ref)

  // Is the text lighter than the page? Then light has to come from dimming the rest.
  const [onDark, setOnDark] = React.useState(false)
  useIsoEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setOnDark(light(readColor(el, color)) > light(readColor(el, "var(--background)")))
    read()
    return onThemeChange(read)
  }, [color])

  const auto = bandColor === "auto"
  // At rest the letters are shaded like metal lit from above, never flat.
  const rest = onDark
    ? `linear-gradient(180deg, color-mix(in oklab, ${color} 90%, var(--background)) 15%, color-mix(in oklab, ${color} 54%, var(--background)) 92%)`
    : `linear-gradient(180deg, color-mix(in oklab, ${color} 74%, var(--background)) 10%, ${color} 75%)`
  const core = auto ? (onDark ? color : `color-mix(in oklab, ${color} 28%, var(--background))`) : bandColor
  // The picture is three times the width of the text with the band in its
  // middle, so at either end of the slide the band is well clear of the letters.
  const half = (clamp(width, 0.05, 1) / 6) * 100
  const ground = "transparent"
  const band =
    `linear-gradient(${90 + angle}deg, ${ground} ${50 - half}%, ${trail} ${50 - half * 0.5}%, ${core} ${50 - half * 0.12}%, ${core} ${50 + half * 0.12}%, ${lead} ${50 + half * 0.5}%, ${ground} ${50 + half}%)`

  const cross = 1800 / Math.max(speed, 0.05)
  const layers = () => [face.current, bloom.current].filter(Boolean) as HTMLElement[]
  const sweep = React.useCallback(() => {
    if (single.current.some((animation) => animation.playState === "running")) return
    single.current = layers().map((el) =>
      el.animate([{ backgroundPosition: START }, { backgroundPosition: END }], { duration: cross, easing: CURVE })
    )
  }, [cross])

  React.useEffect(() => {
    if (reduced || !inView) return
    if (trigger === "hover") {
      // One pass by itself, so it is clear the text does something.
      const first = window.setTimeout(sweep, 500)
      return () => {
        window.clearTimeout(first)
        single.current.forEach((animation) => animation.cancel())
        single.current = []
      }
    }
    const whole = cross + Math.max(pause, 0) * 1000
    const loops = layers().map((el) =>
      el.animate(
        [
          { backgroundPosition: START, easing: CURVE },
          { backgroundPosition: END, offset: cross / whole },
          { backgroundPosition: END },
        ],
        { duration: whole, iterations: Infinity, delay: 350 }
      )
    )
    return () => loops.forEach((animation) => animation.cancel())
  }, [reduced, inView, trigger, cross, pause, sweep])

  const content = children ?? text
  // Both painted copies sit exactly over the real text; the padding lets
  // descenders and overhanging letters take the picture too.
  const copy = "pointer-events-none absolute inset-0 -mx-[0.08em] -mb-[0.18em] px-[0.08em] pb-[0.18em] select-none"
  const paint = (under?: string): React.CSSProperties => ({
    backgroundImage: under ? `${band}, ${under}` : band,
    backgroundSize: "300% 100%, 100% 100%",
    backgroundPosition: START,
    backgroundRepeat: "no-repeat",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
  })

  return (
    <Tag
      ref={ref}
      className={cn("relative inline-block", className)}
      onPointerEnter={trigger === "hover" && !reduced ? sweep : undefined}
    >
      {/* The real text: it keeps its place and its readable colour, and is painted by the copies below. */}
      <span style={{ color, WebkitTextFillColor: "transparent" }}>{content}</span>
      <span ref={bloom} aria-hidden="true" className={cn(copy, "opacity-70 blur-[0.14em]")} style={paint()}>
        {content}
      </span>
      <span ref={face} aria-hidden="true" className={copy} style={paint(rest)}>
        {content}
      </span>
    </Tag>
  )
}
