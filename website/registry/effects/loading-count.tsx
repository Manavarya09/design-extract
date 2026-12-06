"use client"

// designlang effects: Loading count.
// Written for the library; no third-party code.
// A page opener that stays inside its own box. Large rolling numerals count
// from 0 to 100 at an uneven pace, a thin line fills beneath them, then the
// screen lifts away as a curtain with a curved lower edge and whatever is
// inside rises into place. With reduced motion there is no opener.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type LoadingCountProps = {
  /** Seconds the count takes to go from 0 to 100. */
  duration?: number
  /** Colour of the curtain. Any CSS colour. */
  curtainColor?: string
  /** Colour of the numerals, label and line. "auto" pairs the theme's own ink with an accent, text or panel curtain. */
  inkColor?: string
  /** Colour of the second sheet that trails the curtain as it lifts. */
  trailColor?: string
  /** Where the numerals sit. */
  position?: "corner" | "centre"
  /** How deep the curve of the lifting edge is, as a share of the height, from 0 to 1. */
  curve?: number
  /** The small line of text beside the count. */
  label?: string
  /** Close the curtain and play again after a pause, for a preview. */
  loop?: boolean
  /** Called each time the curtain has gone. */
  onDone?: () => void
  className?: string
  /** The page underneath. */
  children?: React.ReactNode
}

// The ink that belongs on each theme surface.
const INK: Record<string, string> = {
  "var(--primary)": "var(--primary-foreground)",
  "var(--foreground)": "var(--background)",
  "var(--background)": "var(--foreground)",
  "var(--card)": "var(--foreground)",
  "var(--ring)": "var(--background)",
}

// How far the count has got at each moment: it creeps, jumps, stalls and
// finishes in a rush, the way a real load does.
const BEATS: [number, number][] = [
  [0, 0],
  [0.08, 0.03],
  [0.2, 0.24],
  [0.31, 0.27],
  [0.45, 0.58],
  [0.55, 0.61],
  [0.66, 0.63],
  [0.8, 0.91],
  [0.9, 0.94],
  [1, 1],
]

function paced(t: number) {
  for (let i = 1; i < BEATS.length; i++) {
    const [t1, v1] = BEATS[i]
    if (t <= t1) {
      const [t0, v0] = BEATS[i - 1]
      const u = (t - t0) / (t1 - t0)
      return lerp(v0, v1, u * u * (3 - 2 * u))
    }
  }
  return 1
}

const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
const out = (p: number) => 1 - Math.pow(1 - p, 3)

// The curtain as a shape in a 100 by 100 box: a sheet hanging from the top
// whose lower edge is at `y` and sags by `sag` in the middle.
const sheet = (y: number, sag: number) =>
  y <= 0.01 && sag <= 0.01 ? "M0 0H100V0H0Z" : `M0 0H100V${y.toFixed(2)}Q50 ${(y + sag * 2).toFixed(2)} 0 ${y.toFixed(2)}Z`

// The moments of one run, in seconds.
function marks(duration: number) {
  const count = Math.max(duration, 0.2)
  const leave = count + 0.3
  const lift = leave + 0.3
  const gone = lift + 1.15 + 0.16
  const close = gone + 1.7
  return { count, leave, lift, gone, close, end: close + 0.9 }
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]

export function LoadingCount({
  duration = 2.6,
  curtainColor = "var(--primary)",
  inkColor = "auto",
  trailColor = "var(--ring)",
  position = "corner",
  curve = 0.3,
  label = "Loading the studio",
  loop = false,
  onDone,
  className,
  children,
}: LoadingCountProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const overlay = React.useRef<HTMLDivElement>(null)
  const curtain = React.useRef<SVGPathElement>(null)
  const trail = React.useRef<SVGPathElement>(null)
  const numerals = React.useRef<HTMLDivElement>(null)
  const small = React.useRef<HTMLDivElement>(null)
  const line = React.useRef<HTMLSpanElement>(null)
  const rule = React.useRef<HTMLDivElement>(null)
  const reels = React.useRef<(HTMLSpanElement | null)[]>([])
  const reduced = useReducedMotion()
  const [finished, setFinished] = React.useState(false)
  const clock = React.useRef(0)
  const runs = React.useRef(0)
  const told = React.useRef(false)
  const covered = React.useRef<boolean | null>(null)
  const done = React.useRef(onDone)
  done.current = onDone
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const ink = inkColor === "auto" ? INK[curtainColor] || "var(--foreground)" : inkColor

  // No opener with reduced motion: the page is simply there.
  React.useEffect(() => {
    if (!reduced) return
    if (content.current) {
      content.current.inert = false
      content.current.style.transform = ""
    }
    if (!told.current) {
      told.current = true
      done.current?.()
    }
  }, [reduced])

  // Turning the loop on after the opener has gone starts it again.
  React.useEffect(() => {
    if (!loop) return
    setFinished((was) => {
      if (was) {
        clock.current = marks(duration).gone
        told.current = true
      }
      return false
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop])

  useFrame(
    root,
    (_, delta) => {
      const at = marks(duration)
      let t = (clock.current += delta)
      if (loop && t >= at.end) {
        t = clock.current = 0
        runs.current += 1
        told.current = false
      }
      const again = runs.current > 0

      // The count, as three reels that roll like a meter.
      const value = 100 * paced(clamp(t / at.count))
      const ones = value % 10
      const tensWhole = Math.floor(value / 10) % 10
      const carry = clamp(ones - 9)
      const places = [Math.floor(value / 100) + (tensWhole === 9 ? carry : 0), tensWhole + carry, ones]
      const lit = [clamp(value - 99), clamp(value - 9), 1]
      reels.current.forEach((reel, i) => {
        if (!reel) return
        reel.style.transform = `translate3d(0,${(-places[i]).toFixed(3)}em,0)`
        reel.style.opacity = String(lerp(0.3, 1, lit[i]))
      })
      if (line.current) line.current.style.transform = `scaleX(${(value / 100).toFixed(4)})`

      // The numerals come up from below on a second run, and leave upwards.
      const arrive = again ? 1 - out(clamp(t / 0.6)) : 0
      const leave = t > at.leave ? Math.pow(clamp((t - at.leave) / 0.5), 3) : 0
      if (numerals.current) numerals.current.style.transform = `translate3d(0,${((arrive - leave) * 112).toFixed(2)}%,0)`
      const faint = String(clamp(1 - leave * 2) * (again ? clamp(t / 0.5) : 1))
      if (small.current) small.current.style.opacity = faint
      if (rule.current) rule.current.style.opacity = faint

      // The curtain: lifting, away, or coming back down.
      const depth = clamp(curve) * 100
      let edge = 100
      let sag = 0
      let behind = 100
      let behindSag = 0
      if (t >= at.close) {
        const p = inOut(clamp((t - at.close) / 0.9))
        edge = 100 * p
        sag = depth * 0.7 * Math.sin(Math.PI * p)
        behind = 0
      } else if (t >= at.lift) {
        const p = clamp((t - at.lift) / 1.15)
        const q = clamp((t - at.lift - 0.16) / 1.15)
        edge = 100 * (1 - inOut(p))
        sag = depth * Math.sin(Math.PI * p)
        behind = 100 * (1 - inOut(q))
        behindSag = depth * Math.sin(Math.PI * q)
      }
      curtain.current?.setAttribute("d", sheet(edge, sag))
      trail.current?.setAttribute("d", sheet(behind, behindSag))

      // What is underneath rises as the edge passes it.
      const lifting = clamp((t - at.lift) / 1.3)
      if (content.current) {
        content.current.style.transform = t >= at.gone ? "" : `translate3d(0,${((1 - out(lifting)) * 90).toFixed(1)}px,0)`
        const cover = t < at.lift
        if (covered.current !== cover) {
          covered.current = cover
          content.current.inert = cover
          if (overlay.current) overlay.current.style.pointerEvents = cover ? "auto" : "none"
        }
      }

      if (t >= at.gone && !told.current) {
        told.current = true
        done.current?.()
        if (!loop) setFinished(true)
      }
    },
    !reduced && !finished
  )

  const corner = position !== "centre"

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)}>
      <div ref={content} className="h-full motion-safe:will-change-transform">
        {children}
      </div>
      {reduced || finished ? null : (
        <div
          ref={overlay}
          aria-hidden="true"
          className="absolute inset-0 z-10 select-none motion-reduce:hidden"
          style={{ color: ink, containerType: "size" }}
        >
          <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: curtainColor }} />
                <stop offset="1" style={{ stopColor: `color-mix(in oklab, ${curtainColor} 80%, ${trailColor})` }} />
              </linearGradient>
            </defs>
            <path ref={trail} d="M0 0H100V100H0Z" style={{ fill: trailColor }} />
            <path ref={curtain} d="M0 0H100V100H0Z" fill={`url(#${id}-sheet)`} />
          </svg>

          <div
            className={cn(
              "absolute inset-0 flex flex-col p-[clamp(1.25rem,4.5cqw,3rem)]",
              corner ? "justify-between" : "items-center justify-center gap-[3cqh] text-center"
            )}
          >
            <div ref={small} className={cn("flex items-center gap-3 text-sm font-medium", corner ? "" : "order-3")}>
              <span className="size-2 rounded-full bg-current" />
              <span className="uppercase tracking-[0.18em]">{label}</span>
            </div>

            <div className={cn("flex flex-col", corner ? "items-start" : "items-center")}>
              <div className="overflow-hidden pt-[0.04em]" style={{ fontSize: corner ? "clamp(5rem, min(34cqw, 50cqh), 22rem)" : "clamp(5rem, min(30cqw, 44cqh), 20rem)" }}>
                <div ref={numerals} className="flex items-start font-pack-display leading-none tracking-display tabular-nums will-change-transform">
                  {[0, 1, 2].map((place) => (
                    <span key={place} className="inline-block h-[1em] overflow-hidden">
                      <span
                        ref={(el) => {
                          reels.current[place] = el
                        }}
                        className="flex flex-col will-change-transform"
                        style={{ opacity: place === 2 ? 1 : 0.3 }}
                      >
                        {DIGITS.map((digit, i) => (
                          <span key={i} className="block h-[1em]">
                            {digit}
                          </span>
                        ))}
                      </span>
                    </span>
                  ))}
                  <span className="mt-[0.5em] ml-[0.3em] text-[0.16em] font-medium tracking-normal">%</span>
                </div>
              </div>
              <div
                ref={rule}
                className={cn("relative mt-[2cqh] h-px", corner ? "w-[calc(100cqw-2*clamp(1.25rem,4.5cqw,3rem))]" : "w-[44cqw]")}
                style={{ backgroundColor: `color-mix(in oklab, ${ink} 28%, transparent)` }}
              >
                <span
                  ref={line}
                  className="absolute inset-x-0 -top-px h-[3px] origin-left rounded-full will-change-transform"
                  style={{ transform: "scaleX(0)", backgroundColor: ink, boxShadow: `0 0 14px color-mix(in oklab, ${ink} 70%, transparent)` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
