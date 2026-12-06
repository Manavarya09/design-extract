"use client"

// designlang effects: Filling headline.
// Written for the library; no third-party code.
// A very large headline drawn as outlined letters. As it is scrolled through
// view the letters fill, line by line, with a gradient whose bright leading
// edge travels through them, and alternate lines slide sideways against each
// other. It follows whatever scrolls it. With reduced motion it is filled.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type FillingHeadlineProps = {
  /** The headline. A | starts a new line. */
  text?: string
  /** Colour the fill starts with. Any CSS colour. */
  fillFrom?: string
  /** Colour of the fill's leading edge, and of its glow. */
  fillTo?: string
  /** Colour of the outlined letters. */
  outlineColor?: string
  /** Colour inside the letters before they fill: the colour of what is behind the headline. */
  backColor?: string
  /** Thickness of the outline, in pixels. */
  outline?: number
  /** Share of the scrolling area's height the headline crosses while it fills, from 0.2 to 0.9. */
  range?: number
  /** Pixels each line slides sideways while it fills; alternate lines go opposite ways. */
  slide?: number
  /** Largest letter size, in pixels. The headline shrinks to fit its box. */
  size?: number
  /** Where the lines sit in the box. */
  align?: "left" | "centre"
  /** Fill and empty on a loop instead of following the scrolling. */
  autoplay?: boolean
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

const wave = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(p))
// How much of each line's time is shared with the line after it.
const SHARED = 0.4

export function FillingHeadline({
  text = "Slow work|sharp ideas|long view",
  fillFrom = "var(--primary)",
  fillTo = "var(--ring)",
  outlineColor = "var(--muted-foreground)",
  backColor = "var(--background)",
  outline = 1.5,
  range = 0.5,
  slide = 60,
  size = 150,
  align = "left",
  autoplay = false,
  as: Tag = "h2",
  className,
}: FillingHeadlineProps) {
  const root = React.useRef<HTMLElement>(null)
  const rows = React.useRef<(HTMLSpanElement | null)[]>([])
  const reduced = useReducedMotion()
  const lines = React.useMemo(() => text.split("|").map((line) => line.trim()).filter(Boolean), [text])
  const longest = Math.max(1, ...lines.map((line) => line.length))
  // Letter size in pixels once measured; a guess from the line length before.
  const [fit, setFit] = React.useState<number | null>(null)
  const state = React.useRef({ at: -1, clock: 0 })

  // Shrink the letters until the widest line, and its slide, fit the box.
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const measure = () => {
      const now = parseFloat(getComputedStyle(el).fontSize) || size
      const widest = Math.max(1, ...rows.current.map((row) => (row ? row.offsetWidth : 0)))
      const room = Math.max(el.clientWidth - Math.min(slide, el.clientWidth * 0.2), 40)
      const next = Math.max(18, Math.min(size, (now * room) / widest))
      setFit((was) => (was !== null && Math.abs(was - next) < 0.5 ? was : next))
    }
    measure()
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    watch?.observe(el)
    const fonts = document.fonts
    let alive = true
    fonts?.ready.then(() => alive && measure())
    return () => {
      alive = false
      watch?.disconnect()
    }
  }, [text, size, slide])

  const place = React.useCallback(
    (progress: number, moving: boolean) => {
      const el = root.current
      if (!el) return
      const n = rows.current.length || 1
      const each = 1 / (1 + (n - 1) * (1 - SHARED))
      const reach = Math.min(slide, el.clientWidth * 0.2)
      rows.current.forEach((row, i) => {
        if (!row) return
        const filled = clamp((progress - i * (1 - SHARED) * each) / each)
        row.style.setProperty("--fill", filled.toFixed(4))
        const way = i % 2 ? -1 : 1
        const rest = align === "centre" ? 0 : reach / 2
        row.style.transform = moving ? `translate3d(${(rest + way * (progress - 0.5) * reach).toFixed(2)}px,0,0)` : ""
      })
    },
    [slide, align]
  )

  // Filled and still with reduced motion, and whenever the lines change.
  React.useLayoutEffect(() => {
    if (reduced) place(1, false)
    else state.current.at = -1
  }, [reduced, place, lines.length, fit])

  useFrame(
    root,
    (_, delta) => {
      const el = root.current
      if (!el) return
      const s = state.current
      let goal: number
      if (autoplay) {
        // Fill, hold, empty, hold.
        s.clock = (s.clock + delta) % 5.4
        const t = s.clock
        goal = t < 2.5 ? wave(t / 2.5) : t < 3.4 ? 1 : t < 4.9 ? 1 - wave((t - 3.4) / 1.5) : 0
        s.at = goal
      } else {
        const scroller = scrollParent(el)
        const frame = scroller ? scroller.getBoundingClientRect() : { top: 0, height: window.innerHeight }
        const box = el.getBoundingClientRect()
        const travelled = 1 - (box.top + box.height / 2 - frame.top) / Math.max(frame.height, 1)
        goal = clamp((travelled - 0.12) / clamp(range, 0.05, 1))
        s.at = s.at < 0 ? goal : s.at + (goal - s.at) * (1 - Math.exp(-delta / 0.09))
      }
      place(s.at, true)
    },
    !reduced
  )

  // The outline is drawn at twice its width behind a fill in the page's
  // colour, so only its outer half shows and the joins inside letters do not.
  const stroke = `${outline * 2}px ${outlineColor}`
  const edge = "calc(var(--fill) * (100% + 0.5em) - 0.5em)"

  return (
    <Tag
      ref={root}
      className={cn("relative block w-full overflow-x-clip pt-[0.08em] pb-[0.24em] font-pack-display leading-[0.98] tracking-display", className)}
      style={{ fontSize: fit === null ? `min(${size}px, ${(150 / longest).toFixed(2)}vw)` : `${fit.toFixed(1)}px` }}
    >
      <span className="sr-only">{lines.join(" ")}</span>
      {lines.map((line, i) => (
        <span
          key={`${i}-${line}`}
          ref={(el) => {
            rows.current[i] = el
          }}
          aria-hidden="true"
          className={cn("relative -mb-[0.2em] block w-max pb-[0.2em] whitespace-nowrap will-change-transform", align === "centre" ? "mx-auto" : "")}
          style={{ "--fill": 1 } as React.CSSProperties}
        >
          <span style={{ color: backColor, WebkitTextStroke: stroke, paintOrder: "stroke fill" }}>{line}</span>
          <span
            className="absolute inset-0 bg-clip-text"
            style={{
              color: "transparent",
              backgroundImage: `linear-gradient(90deg, ${fillFrom}, color-mix(in oklch, ${fillFrom} 45%, ${fillTo}) calc(${edge} - 1.6em), ${fillTo} ${edge}, transparent calc(${edge} + 0.5em))`,
              filter: `drop-shadow(0 0 0.14em color-mix(in oklab, ${fillTo} 32%, transparent))`,
            }}
          >
            {line}
          </span>
        </span>
      ))}
    </Tag>
  )
}
