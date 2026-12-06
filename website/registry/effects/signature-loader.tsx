"use client"

// designlang effects: Signature loader.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A loading screen that signs its name. One pen stroke draws the mark with a
// lit tip running ahead of it, the name is typed underneath, a rule opens
// from the middle and a hairline fills as the work gets done. When the mark
// is finished the light keeps travelling round it.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

// The stock mark: an H whose crossbar is a wave, a second wave and a sun.
const DEFAULT_MARK =
  "M 34 80 L 34 20 M 34 52 C 48 36 66 68 80 52 M 80 20 L 80 80 M 104 58 C 114 40 126 40 136 58 C 146 76 158 76 168 58 M 158 28 a 7 7 0 1 0 0.1 0"

export type SignatureLoaderProps = {
  /** The name typed under the mark. */
  label?: string
  /** The mark, as SVG path data with absolute M commands. Each pen-down is drawn in turn. */
  path?: string
  /** The box the path was drawn in. */
  viewBox?: string
  /** Seconds the pen takes to draw the mark. */
  duration?: number
  /** Stroke width, in the path's own units. */
  thickness?: number
  /** Start again after a pause, for as long as it is on screen. */
  loop?: boolean
  /** Show the rule and the hairline under the name. */
  showProgress?: boolean
  /** 0 to 100. Leave it out and the hairline fills by itself. */
  progress?: number
  /** Colour of the stroke. Any CSS colour. */
  color?: string
  /** Colour of the lit tip and the caret. */
  accent?: string
  /** Colour of the glow under the stroke. */
  glow?: string
  /** Shows a quiet button under the bar and is called when it is pressed. */
  onSkip?: () => void
  /** The words on that button. */
  skipLabel?: string
  className?: string
}

const TIP = 0.07
const PER_LETTER = 0.062
const HOLD = 2.4
const FADE = 0.5
const inOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const out = (u: number) => 1 - Math.pow(1 - u, 3)

export function SignatureLoader({
  label = "Harbor",
  path = DEFAULT_MARK,
  viewBox = "0 0 200 100",
  duration = 2.2,
  thickness = 3,
  loop = true,
  showProgress = true,
  progress,
  color = "var(--foreground)",
  accent = "var(--ring)",
  glow = "var(--primary)",
  onSkip,
  skipLabel = "Skip",
  className,
}: SignatureLoaderProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const strokes = React.useRef<(SVGPathElement | null)[]>([])
  const unders = React.useRef<(SVGPathElement | null)[]>([])
  const tips = React.useRef<(SVGPathElement | null)[]>([])
  const typed = React.useRef<HTMLSpanElement>(null)
  const caret = React.useRef<HTMLSpanElement>(null)
  const rule = React.useRef<HTMLDivElement>(null)
  const bar = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const shown = React.useRef(-1)
  const started = React.useRef(0)

  // Each pen-down is its own piece, drawn one after the other. Where each
  // starts and ends along the whole stroke is measured once it is on the page.
  const pieces = React.useMemo(() => path.split(/(?=M)/).map((piece) => piece.trim()).filter(Boolean), [path])
  const spans = React.useRef<[number, number][]>([])
  React.useEffect(() => {
    const lengths = pieces.map((_, i) => strokes.current[i]?.getTotalLength?.() || 1)
    const whole = lengths.reduce((sum, n) => sum + n, 0) || 1
    let at = 0
    spans.current = lengths.map((n) => {
      const span: [number, number] = [at / whole, (at + n) / whole]
      at += n
      return span
    })
  }, [pieces])

  const filled = progress === undefined ? undefined : clamp(progress / 100)

  // Everything on screen for one moment of the run. `t` is seconds since the
  // pen went down; Infinity is the finished picture.
  const paint = (t: number) => {
    const draw = Math.max(0.2, duration)
    const typing = label.length * PER_LETTER
    const typeAt = draw * 0.72
    const total = Math.max(draw, typeAt + typing) + HOLD
    const done = !Number.isFinite(t)
    const p = done ? 1 : inOut(clamp(t / draw))
    // Where the lit tip's leading end is, along the whole stroke.
    const head = done ? 1 : t < draw ? p : (1 + (t - draw) * 0.22) % 1 || 1
    pieces.forEach((_, i) => {
      const [from, to] = spans.current[i] || [i / pieces.length, (i + 1) / pieces.length]
      const size = to - from || 1
      const local = clamp((p - from) / size)
      for (const el of [strokes.current[i], unders.current[i]]) {
        if (!el) continue
        el.style.strokeDashoffset = String(1 - local)
        el.style.opacity = local > 0 ? "1" : "0"
      }
      const tip = tips.current[i]
      if (!tip) return
      const end = clamp((head - from) / size)
      const start = clamp((head - TIP - from) / size)
      const on = head > from && head - TIP < to && end > start
      tip.style.strokeDasharray = `${Math.max(0.0001, end - start)} 3`
      tip.style.strokeDashoffset = String(-start)
      tip.style.opacity = on ? (done ? "1" : String(clamp(t * 8))) : "0"
    })
    const count = done ? label.length : Math.max(0, Math.min(label.length, Math.floor((t - typeAt) / PER_LETTER)))
    if (typed.current) {
      if (count !== shown.current) {
        typed.current.textContent = label.slice(0, count)
        shown.current = count
      }
      typed.current.style.opacity = "1"
    }
    if (caret.current) {
      const typingNow = !done && t > typeAt - 0.3 && count < label.length
      const resting = !done && count >= label.length && (t * 1.7) % 1 < 0.5
      caret.current.style.opacity = typingNow || resting ? "1" : "0"
    }
    const open = done ? 1 : out(clamp((t - draw * 0.6) / 0.7))
    if (rule.current) rule.current.style.scale = `${open} 1`
    if (bar.current) {
      const self = done ? 1 : clamp((t - draw * 0.6) / (total - draw * 0.6 - 0.5))
      bar.current.style.scale = `${filled === undefined ? self : filled} 1`
    }
    if (stage.current) stage.current.style.opacity = done || !loop ? "1" : String(clamp((total - t) / FADE))
    return total
  }

  const live = React.useRef(paint)
  live.current = paint

  useFrame(
    root,
    (time) => {
      const total = live.current(time - started.current)
      if (loop && time - started.current >= total) {
        started.current = time
        shown.current = -1
      }
    },
    !reduced
  )

  // With reduced motion, and whenever a prop changes while it is still, show
  // the finished picture.
  React.useEffect(() => {
    if (reduced) {
      shown.current = -1
      live.current(Infinity)
    }
  }, [reduced, label, duration, filled, loop, pieces])

  return (
    <div ref={root} className={cn("relative inline-grid w-64 max-w-full justify-items-center", className)} role="status">
      <span className="sr-only">{label ? `${label}: loading` : "Loading"}</span>
      <div ref={stage} className="grid w-full justify-items-center">
        <div className="relative w-full">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-[6%] -inset-y-[30%] rounded-full blur-2xl"
            style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${glow} 34%, transparent), transparent)` }}
          />
          <svg viewBox={viewBox} fill="none" aria-hidden="true" className="relative block w-full overflow-visible" strokeLinecap="round" strokeLinejoin="round">
            {pieces.map((piece, i) => (
              <path
                key={`under-${i}`}
                ref={(el) => void (unders.current[i] = el)}
                d={piece}
                pathLength={1}
                strokeDasharray="1 1"
                strokeWidth={thickness * 3.2}
                className="blur-[5px] motion-safe:opacity-0"
                style={{ stroke: `color-mix(in oklab, ${glow} 70%, transparent)` }}
              />
            ))}
            {pieces.map((piece, i) => (
              <path
                key={`stroke-${i}`}
                ref={(el) => void (strokes.current[i] = el)}
                d={piece}
                pathLength={1}
                strokeDasharray="1 1"
                strokeWidth={thickness}
                className="motion-safe:opacity-0"
                style={{ stroke: color }}
              />
            ))}
            {pieces.map((piece, i) => (
              <path
                key={`tip-${i}`}
                ref={(el) => void (tips.current[i] = el)}
                d={piece}
                pathLength={1}
                strokeDasharray="0.0001 3"
                strokeWidth={thickness}
                className="opacity-0"
                style={{ stroke: accent, filter: `drop-shadow(0 0 ${thickness * 1.6}px ${accent})` }}
              />
            ))}
          </svg>
        </div>
        {label ? (
          <p aria-hidden="true" className="relative mt-5 max-w-full overflow-hidden py-1 pl-[0.42em] text-[0.6875rem] leading-5 font-medium tracking-[0.42em] whitespace-nowrap text-muted-foreground uppercase">
            <span className="invisible">{label}</span>
            <span className="absolute inset-y-0 left-[0.42em]">
              <span ref={typed} className="motion-safe:opacity-0">
                {label}
              </span>
              <span
                ref={caret}
                className="-ml-[0.3em] inline-block h-[1.1em] w-px translate-y-[0.2em] opacity-0"
                style={{ background: accent, boxShadow: `0 0 8px 1px ${accent}` }}
              />
            </span>
          </p>
        ) : null}
        {showProgress ? (
          <div aria-hidden="true" className="mt-4 grid w-3/4 gap-3">
            <div ref={rule} className="h-px origin-center bg-muted-foreground/40 motion-safe:scale-x-0" />
            <div className="h-[3px] overflow-hidden rounded-full bg-input">
              <div
                ref={bar}
                className="h-full origin-left rounded-full motion-safe:scale-x-0"
                style={{ background: `linear-gradient(90deg, ${glow}, ${accent})`, scale: filled === undefined ? undefined : `${filled} 1` }}
              />
            </div>
          </div>
        ) : null}
      </div>
      {onSkip ? (
        <button
          type="button"
          onClick={onSkip}
          className="mt-7 rounded-button px-3 py-1.5 text-[0.6875rem] font-medium tracking-[0.25em] text-muted-foreground uppercase transition-colors motion-reduce:transition-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {skipLabel}
        </button>
      ) : null}
    </div>
  )
}
