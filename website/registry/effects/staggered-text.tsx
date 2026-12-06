"use client"

// designlang effects: Staggered reveal.
// Written for the library; no third-party code.
// A heading that arrives piece by piece: letter by letter, word by word or
// line by line. Each piece rises out of the baseline, comes into focus, fades
// or drops into place, on a long ease-out so it lands instead of stopping.
// Each piece arrives lit in an accent colour and cools to the text colour.

import * as React from "react"

import { cn } from "@/lib/utils"

import { prefersReducedMotion, useInView, useReducedMotion } from "./lib/fx"

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

type Entrance = "rise" | "blur" | "fade" | "drop"

// What one piece does on its way in, and the curve it follows.
function entrance(kind: Entrance, index: number): { frames: Keyframe[]; easing: string } {
  if (kind === "blur")
    return {
      frames: [
        { opacity: 0, filter: "blur(0.35em)", transform: "translateY(0.14em) scale(1.04)" },
        { opacity: 1, filter: "blur(0)", transform: "translateY(0) scale(1)" },
      ],
      easing: "cubic-bezier(0.2, 0.6, 0.2, 1)",
    }
  if (kind === "fade") return { frames: [{ opacity: 0 }, { opacity: 1 }], easing: "cubic-bezier(0.3, 0, 0.2, 1)" }
  if (kind === "drop") {
    // Neighbours lean opposite ways, and the curve runs a little past the
    // line before it settles.
    const lean = index % 2 ? 9 : -9
    return {
      frames: [
        { opacity: 0, transform: `translateY(-0.75em) rotate(${lean}deg)` },
        { opacity: 1, offset: 0.4 },
        { opacity: 1, transform: "translateY(0) rotate(0deg)" },
      ],
      easing: "cubic-bezier(0.2, 1.3, 0.35, 1)",
    }
  }
  return {
    frames: [{ transform: "translateY(130%)" }, { transform: "translateY(0)" }],
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  }
}

// Words and lines are bigger pieces, so they wait longer for each other.
const WAIT = { letter: 1, word: 2.5, line: 4 }

export type StaggeredTextProps = {
  text?: string
  /** The pieces that arrive one after another. Lines only break between words. */
  by?: "letter" | "word" | "line"
  /** How a piece arrives: up from the baseline, into focus, a plain fade, or dropped with a slight turn. */
  style?: Entrance
  /** Seconds between one letter and the next. Words wait 2.5 times as long, lines 4 times. */
  stagger?: number
  /** Seconds one piece takes to land. */
  duration?: number
  /** When it runs: once it is on screen, or as soon as it is on the page. */
  trigger?: "view" | "mount"
  /** The colour a piece is lit in as it lands, before it cools to the text colour. Any CSS colour. */
  glow?: string
  /** Seconds the finished line stays before it leaves and arrives again. 0 runs it once. */
  repeat?: number
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

export function StaggeredText({
  text = "Fewer no-shows, fuller days",
  by = "letter",
  style = "rise",
  stagger = 0.03,
  duration = 0.9,
  trigger = "view",
  glow = "var(--ring)",
  repeat = 0,
  as: Tag = "span",
  className,
}: StaggeredTextProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const visible = useInView(ref)
  const [started, setStarted] = React.useState(false)
  const [round, setRound] = React.useState(0)
  // A line that repeats rests while it is off screen.
  const live = repeat > 0 ? visible : true
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean), [text])

  const go = trigger === "mount" || inView
  React.useEffect(() => {
    if (go) setStarted(true)
  }, [go])

  useIsoEffect(() => {
    const el = ref.current
    if (!el || !started || reduced || prefersReducedMotion()) return
    const units = Array.from(el.querySelectorAll<HTMLElement>("[data-fx-unit]"))
    // In line mode every word on one line shares a place in the queue.
    let place = units.map((_, i) => i)
    if (by === "line") {
      const tops = units.map((unit) => Math.round(unit.getBoundingClientRect().top))
      const lines = [...new Set(tops)].sort((a, b) => a - b)
      place = tops.map((top) => lines.indexOf(top))
    }
    const gap = Math.max(stagger, 0) * WAIT[by] * 1000
    const length = Math.max(duration, 0.05) * 1000
    // A tighter halo for the rise, so the mask does not cut it off square.
    const halo = `0 0 ${style === "rise" ? 0.22 : 0.5}em color-mix(in oklab, ${glow} 70%, transparent)`
    const running: Animation[] = []
    units.forEach((unit, i) => {
      const { frames, easing } = entrance(style, by === "line" ? place[i] : i)
      running.push(unit.animate(frames, { duration: length, delay: place[i] * gap, easing, fill: "backwards" }))
      // Lit on the way in, then cooling to whatever colour the text has.
      running.push(
        unit.animate(
          [
            { color: glow, textShadow: halo },
            { color: glow, textShadow: halo, offset: 0.4 },
            { textShadow: "0 0 0.5em transparent" },
          ],
          { duration: length * 1.7, delay: place[i] * gap, easing: "ease-out", fill: "backwards" }
        )
      )
    })
    let timer = 0
    if (repeat > 0 && live) {
      const last = Math.max(0, ...place)
      const leaveGap = Math.min(gap, 14)
      timer = window.setTimeout(() => {
        units.forEach((unit, i) =>
          running.push(
            unit.animate(
              [
                { opacity: 1, filter: "blur(0)", transform: "translateY(0)" },
                { opacity: 0, filter: "blur(0.18em)", transform: "translateY(-0.18em)" },
              ],
              { duration: 420, delay: place[i] * leaveGap, easing: "cubic-bezier(0.5, 0, 0.8, 0.4)", fill: "forwards" }
            )
          )
        )
        timer = window.setTimeout(() => setRound((n) => n + 1), 420 + last * leaveGap + 260)
      }, last * gap + length * 1.7 + repeat * 1000)
    }
    return () => {
      window.clearTimeout(timer)
      running.forEach((animation) => animation.cancel())
    }
  }, [started, reduced, by, style, stagger, duration, text, glow, repeat, live, round])

  // Hidden until it starts, and only for people who have not asked for less motion.
  const unit = cn("inline-block", !started && "motion-safe:opacity-0")
  // The rise comes up through a mask that ends just under the baseline.
  const mask = style === "rise" ? { clipPath: "inset(-0.5em -0.3em -0.16em -0.3em)" } : undefined

  return (
    <Tag ref={ref} className={cn("inline-block", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <React.Fragment key={w}>
            {w > 0 ? " " : null}
            <span className="inline-block whitespace-nowrap" style={mask}>
              {by === "letter" ? (
                Array.from(word).map((char, c) => (
                  <span key={c} data-fx-unit="" className={unit}>
                    {char}
                  </span>
                ))
              ) : (
                <span data-fx-unit="" className={unit}>
                  {word}
                </span>
              )}
            </span>
          </React.Fragment>
        ))}
      </span>
    </Tag>
  )
}
