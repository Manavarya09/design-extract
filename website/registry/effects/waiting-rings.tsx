"use client"

// Written for this library by the designlang author; no third-party code.
// designlang effects: Waiting rings. Reworked from one of our own apps.
// A "hold it near the reader" waiting state. Four rings leave a centre mark
// one after the other and fade as they spread, the mark floats a little and a
// soft glow breathes behind it. When the state turns to done the rings slow
// into four still circles, the mark shows a tick and a row of dots fills in
// one at a time.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type WaitingRingsProps = {
  /** What it shows: still waiting, or finished. */
  state?: "waiting" | "done"
  /** Width of the rings, in pixels. It never grows wider than its box. */
  size?: number
  /** Seconds one ring takes to travel from the mark to the edge. */
  speed?: number
  /** How many dots sit in the row under the rings. 0 leaves the row out. */
  dots?: number
  /** How many of those dots fill when the state is done. */
  filled?: number
  /** Show the soft light behind the mark. */
  glow?: boolean
  /** Colour of the rings and the empty dots. Any CSS colour. */
  color?: string
  /** Colour of the mark, the light and the filled dots. */
  accent?: string
  /** Read to screen readers while waiting. */
  label?: string
  /** Read to screen readers when done. */
  doneLabel?: string
  className?: string
}

const RINGS = [0, 1, 2, 3]
/** The mark's share of the width; a ring starts at this size. */
const INNER = 0.34
/** Seconds the rings take to change between moving and still. */
const SETTLE = 0.7
/** Where each ring comes to rest, and how strong it is there. */
const REST = RINGS.map((i) => ({ scale: lerp(INNER, 1, (i + 1) / RINGS.length) * 0.98, opacity: 0.5 - i * 0.11 }))

const smooth = (u: number) => u * u * (3 - 2 * u)
// Past the end and back: the small bounce of a dot arriving.
const pop = (u: number) => 1 + 3.2 * Math.pow(u - 1, 3) + 2.2 * Math.pow(u - 1, 2)

export function WaitingRings({
  state = "waiting",
  size = 260,
  speed = 2.4,
  dots = 6,
  filled = 4,
  glow = true,
  color = "var(--foreground)",
  accent = "var(--primary)",
  label = "Waiting for the reader",
  doneLabel = "Done",
  className,
}: WaitingRingsProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const light = React.useRef<HTMLDivElement>(null)
  const rings = React.useRef<(HTMLSpanElement | null)[]>([])
  const mark = React.useRef<HTMLDivElement>(null)
  const waves = React.useRef<SVGSVGElement>(null)
  const tick = React.useRef<SVGSVGElement>(null)
  const fills = React.useRef<(HTMLSpanElement | null)[]>([])
  const reduced = useReducedMotion()
  const total = clamp(Math.round(dots), 0, 12)
  const on = clamp(Math.round(filled), 0, total)
  const done = state === "done"
  // The markup always carries the picture it was first drawn with; after that
  // only the frame loop (or `still`, with reduced motion) touches these styles.
  const first = React.useRef(done).current

  // What the loop remembers between frames.
  const memo = React.useRef({
    was: "" as string,
    flipAt: -10,
    clock: 0,
    since: 0,
    settle: 0,
    from: RINGS.map(() => ({ scale: INNER, opacity: 0 })),
    now: RINGS.map(() => ({ scale: INNER, opacity: 0 })),
    fill: [] as number[],
  })

  // One frame. `time` is seconds on screen, `delta` seconds since the last frame.
  const paint = (time: number, delta: number) => {
    const m = memo.current
    if (m.was !== state) {
      // The first frame of a waiting state has nothing to blend from.
      m.flipAt = m.was === "" && !done ? -10 : time
      m.from = m.now.map((ring) => ({ ...ring }))
      if (!done) m.clock = time
      m.was = state
    }
    m.settle = clamp(m.settle + ((done ? 1 : -1) * delta) / SETTLE)
    m.since = done ? m.since + delta : 0
    const s = smooth(m.settle)
    const k = smooth(clamp((time - m.flipAt) / SETTLE))
    const cycle = Math.max(speed, 0.4)

    RINGS.forEach((i) => {
      const phase = ((time - m.clock) / cycle + i / RINGS.length) % 1
      const to = done
        ? REST[i]
        : { scale: lerp(INNER, 1, 1 - (1 - phase) * (1 - phase)), opacity: Math.min(1, phase * 6) * Math.pow(1 - phase, 1.4) * 0.72 }
      const ring = { scale: lerp(m.from[i].scale, to.scale, k), opacity: lerp(m.from[i].opacity, to.opacity, k) }
      m.now[i] = ring
      const el = rings.current[i]
      if (!el) return
      el.style.transform = `scale(${ring.scale.toFixed(4)})`
      el.style.opacity = ring.opacity.toFixed(3)
    })

    const wave = Math.sin((time * Math.PI * 2) / cycle)
    if (mark.current) {
      const lift = wave * size * 0.022 * (1 - s)
      const bump = done ? Math.sin(Math.PI * clamp(m.since / 0.45)) * 0.09 : 0
      mark.current.style.transform = `translateY(${lift.toFixed(2)}px) scale(${(1 + bump).toFixed(4)})`
    }
    if (light.current) {
      light.current.style.opacity = lerp(0.72 + 0.28 * wave, 0.95, s).toFixed(3)
      light.current.style.transform = `scale(${lerp(0.97 + 0.05 * wave, 1.02, s).toFixed(4)})`
    }
    if (waves.current) {
      waves.current.style.opacity = (1 - s).toFixed(3)
      waves.current.style.transform = `scale(${lerp(1, 0.6, s).toFixed(3)})`
    }
    if (tick.current) {
      tick.current.style.opacity = s.toFixed(3)
      tick.current.style.transform = `scale(${lerp(0.5, 1, s).toFixed(3)})`
    }
    for (let i = 0; i < on; i++) {
      const el = fills.current[i]
      const arrive = clamp((m.since - 0.25 - i * 0.09) / 0.42)
      const value = done ? pop(arrive) * Math.min(1, arrive * 4) : Math.min(m.fill[i] ?? 0, s)
      m.fill[i] = value
      if (!el) continue
      el.style.transform = `scale(${Math.max(0, value).toFixed(4)})`
      el.style.opacity = value > 0.01 ? "1" : "0"
    }
  }

  const live = React.useRef(paint)
  live.current = paint
  useFrame(root, (time, delta) => live.current(time, delta), !reduced)

  // Reduced motion: the finished picture of whichever state it is in, set at once.
  React.useEffect(() => {
    if (!reduced) return
    RINGS.forEach((i) => {
      const el = rings.current[i]
      if (!el) return
      el.style.transform = `scale(${REST[i].scale})`
      el.style.opacity = String(REST[i].opacity)
    })
    if (mark.current) mark.current.style.transform = "none"
    if (light.current) {
      light.current.style.opacity = "0.95"
      light.current.style.transform = "none"
    }
    if (waves.current) {
      waves.current.style.opacity = done ? "0" : "1"
      waves.current.style.transform = "none"
    }
    if (tick.current) {
      tick.current.style.opacity = done ? "1" : "0"
      tick.current.style.transform = "none"
    }
    fills.current.forEach((el, i) => {
      if (!el) return
      el.style.transform = "none"
      el.style.opacity = done && i < on ? "1" : "0"
    })
  }, [reduced, done, on, total, glow])

  const glyph = "col-start-1 row-start-1 size-[52%] will-change-transform"

  return (
    <div ref={root} className={cn("relative inline-grid max-w-full justify-items-center", className)} style={{ width: size }}>
      <p role="status" className="sr-only">
        {done ? doneLabel : label}
      </p>
      <div aria-hidden="true" className="relative aspect-square w-full">
        {glow ? (
          <div
            ref={light}
            className="pointer-events-none absolute -inset-[14%] rounded-full will-change-transform"
            style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${accent} 36%, transparent), color-mix(in oklab, ${accent} 12%, transparent) 55%, transparent)`, opacity: 0.95 }}
          />
        ) : null}
        {RINGS.map((i) => (
          <span
            key={i}
            ref={(el) => void (rings.current[i] = el)}
            className="pointer-events-none absolute inset-0 rounded-full will-change-transform"
            style={{ border: `2.5px solid ${color}`, transform: `scale(${REST[i].scale})`, opacity: REST[i].opacity }}
          />
        ))}
        <div
          ref={mark}
          className="absolute top-1/2 left-1/2 -mt-[17%] -ml-[17%] grid size-[34%] place-items-center rounded-full will-change-transform"
          style={{
            background: accent,
            color: "var(--primary-foreground)",
            boxShadow: `0 0.9rem 2rem -0.8rem color-mix(in oklab, ${accent} 80%, transparent), inset 0 0 0 1px color-mix(in oklab, var(--primary-foreground) 18%, transparent)`,
          }}
        >
          {/* Waiting: the sign for holding something near a reader. */}
          <svg ref={waves} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" className={glyph} style={{ opacity: first ? 0 : 1 }}>
            <circle cx="13" cy="24" r="3.2" fill="currentColor" stroke="none" />
            <path d="M21 15.5a12 12 0 0 1 0 17" />
            <path d="M28.5 9.5a20.5 20.5 0 0 1 0 29" />
            <path d="M36 4a28.5 28.5 0 0 1 0 40" />
          </svg>
          {/* Done: a tick. */}
          <svg ref={tick} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" className={glyph} style={{ opacity: first ? 1 : 0 }}>
            <path d="m10 25.5 9.5 9.5L38 14" />
          </svg>
        </div>
      </div>
      {total ? (
        <div aria-hidden="true" className="mt-6 flex max-w-full flex-wrap justify-center gap-2.5">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className="relative size-3.5 rounded-full" style={{ boxShadow: `inset 0 0 0 1.5px color-mix(in oklab, ${color} 34%, transparent)` }}>
              {i < on ? (
                <span
                  ref={(el) => void (fills.current[i] = el)}
                  className="absolute inset-0 rounded-full will-change-transform"
                  style={{ background: accent, boxShadow: `0 0 0.7rem color-mix(in oklab, ${accent} 60%, transparent)`, opacity: first ? 1 : 0 }}
                />
              ) : null}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}
