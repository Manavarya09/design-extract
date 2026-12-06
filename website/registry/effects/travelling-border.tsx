"use client"

// designlang effects: Travelling border.
// Written for the library; no third-party code.
// A card or button outline with a light going round it: a bright head with a
// fading tail, following the rounded corners. At rest, and with reduced
// motion, it is a plain border.
//
// How it is drawn: an SVG rectangle with the element's own size and corner
// radius, stroked with dashes whose offset is animated. A rotating conic
// gradient was the other choice, but it sweeps at a constant angle from the
// centre, so on anything that is not square the light speeds up along the
// long sides and stretches at the corners. A dash on the outline itself keeps
// one length and one speed at any shape. The tail is a stack of dashes of
// growing length that all end at the head, each faint, so they add up to a
// fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, onThemeChange, useReducedMotion } from "./lib/fx"

export type TravellingBorderProps = {
  /** Laps: 1 is one lap every four seconds, 2 is twice as fast. */
  speed?: number
  /** Length of one light with its tail, as a share of the whole outline. */
  length?: number
  /** Thickness of the light, in pixels. */
  thickness?: number
  /** How many lights go round, 1 to 3, evenly spaced. */
  count?: number
  /** Colour of the tail. Any CSS colour. */
  color?: string
  /** Colour of the bright head. */
  headColor?: string
  /** A soft glow round the head of the light. */
  glow?: boolean
  /** Run all the time, or only while pointed at or focused. */
  when?: "always" | "hover"
  /** The element to render: a div, a button, a link. */
  as?: React.ElementType
  className?: string
  children?: React.ReactNode
} & Omit<React.HTMLAttributes<HTMLElement>, "color"> &
  Record<string, unknown>

const TAIL = 12
const KEYFRAMES =
  "@media (prefers-reduced-motion: no-preference){@keyframes fx-travelling-border-run{to{stroke-dashoffset:-1}}}"

export function TravellingBorder({
  speed = 1,
  length = 0.28,
  thickness = 1.5,
  count = 1,
  color = "var(--primary)",
  headColor = "var(--ring)",
  glow = true,
  when = "always",
  as: Tag = "div",
  className,
  children,
  ...rest
}: TravellingBorderProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  // The element's border box, corner radius and border width, once measured.
  const [box, setBox] = React.useState<{ w: number; h: number; r: number; b: number } | null>(null)
  const [hot, setHot] = React.useState(false)

  React.useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    const measure = () => {
      const style = getComputedStyle(el)
      const w = el.offsetWidth
      const h = el.offsetHeight
      const raw = style.borderTopLeftRadius
      const r = clamp(raw.includes("%") ? (parseFloat(raw) / 100) * w : parseFloat(raw) || 0, 0, Math.min(w, h) / 2)
      const b = parseFloat(style.borderTopWidth) || 0
      setBox((old) => (old && old.w === w && old.h === h && old.r === r && old.b === b ? old : { w, h, r, b }))
    }
    measure()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    resize?.observe(el)
    const undoTheme = onThemeChange(measure)
    return () => {
      resize?.disconnect()
      undoTheme()
    }
  }, [reduced, className])

  React.useEffect(() => {
    const el = ref.current
    if (!el || when !== "hover") return
    const on = () => setHot(true)
    const off = () => setHot(el.matches(":focus-within"))
    const out = () => setHot(el.matches(":hover"))
    el.addEventListener("pointerenter", on)
    el.addEventListener("pointerleave", off)
    el.addEventListener("focusin", on)
    el.addEventListener("focusout", out)
    return () => {
      el.removeEventListener("pointerenter", on)
      el.removeEventListener("pointerleave", off)
      el.removeEventListener("focusin", on)
      el.removeEventListener("focusout", out)
      setHot(false)
    }
  }, [when])

  const n = Math.round(clamp(count, 1, 3))
  // Lengths below are in laps of one light: the outline is n of them long.
  const run = clamp(length, 0.02, 0.9 / n) * n
  const head = Math.min(run * 0.12, 0.04)
  const running = when === "always" || hot
  const lap = 4 / Math.max(speed, 0.01)
  const shape = box
    ? {
        x: box.b / 2,
        y: box.b / 2,
        width: Math.max(0, box.w - box.b),
        height: Math.max(0, box.h - box.b),
        rx: Math.max(0, box.r - box.b / 2),
        pathLength: n,
        fill: "none",
      }
    : null
  const moving: React.CSSProperties = {
    animation: `fx-travelling-border-run ${(lap / n).toFixed(3)}s linear infinite`,
    animationPlayState: running ? "running" : "paused",
  }

  return (
    <Tag ref={ref} className={cn("relative border border-border", className)} {...rest}>
      {children}
      {shape && box && !reduced ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute overflow-visible motion-reduce:hidden"
          width={box.w}
          height={box.h}
          style={{ left: -box.b, top: -box.b, opacity: running ? 1 : 0, transition: "opacity 400ms ease" }}
        >
          <style>{KEYFRAMES}</style>
          {glow ? (
            <g style={{ ...moving, filter: `blur(${(thickness * 3).toFixed(1)}px)` }} strokeWidth={thickness * 5}>
              <rect {...shape} style={{ stroke: color }} opacity={0.5} strokeDasharray={`0 ${run * 0.3} ${run * 0.7} ${1 - run}`} />
              <rect {...shape} style={{ stroke: headColor }} opacity={0.75} strokeDasharray={`0 ${run * 0.75} ${run * 0.25} ${1 - run}`} />
            </g>
          ) : null}
          <g style={moving} strokeWidth={thickness}>
            {Array.from({ length: TAIL }, (_, i) => {
              const part = (run * (i + 1)) / TAIL
              return <rect key={i} {...shape} style={{ stroke: color }} opacity={0.14} strokeDasharray={`0 ${run - part} ${part} ${1 - run}`} />
            })}
            {/* The same again over the leading third, in the head colour. */}
            {Array.from({ length: 5 }, (_, i) => {
              const part = (run * 0.36 * (i + 1)) / 5
              return <rect key={i} {...shape} style={{ stroke: headColor }} opacity={0.3} strokeDasharray={`0 ${run - part} ${part} ${1 - run}`} />
            })}
            <rect {...shape} style={{ stroke: headColor }} strokeDasharray={`0 ${run - head} ${head} ${1 - run}`} />
          </g>
        </svg>
      ) : null}
    </Tag>
  )
}
