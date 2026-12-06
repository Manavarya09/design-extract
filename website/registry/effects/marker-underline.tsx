"use client"

// designlang effects: Marker.
// Written for the library; no third-party code.
// Wraps a few words and draws a hand-made stroke on them when they come on
// screen: a wobbly underline, a highlighter band behind the words, a loose
// loop round them, or a strike through them. The stroke is a path made in
// code from a seeded wobble, so each one differs but the server and the
// browser draw the same one.
//
// Words that break across lines: the wrapped words stay ordinary inline text
// and may wrap. Every variant is drawn per line: the component reads the box
// of each line of the words and gives each its own stroke, drawn one after
// the other (the loop becomes one loop per line).

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, seeded, useInView, useReducedMotion } from "./lib/fx"

export type MarkerUnderlineProps = {
  /** The words to mark. */
  children?: React.ReactNode
  /** The kind of stroke. */
  variant?: "underline" | "highlighter" | "circle" | "strike"
  /** Colour of the stroke. Any CSS colour. */
  color?: string
  /** Thickness of the stroke in px; for the highlighter, how tall the band is. */
  thickness?: number
  /** Seconds the stroke takes to draw. */
  duration?: number
  /** Seconds to wait before drawing. */
  delay?: number
  /** How unsteady the hand is, 0 (ruled) to 1. */
  wobble?: number
  /** When it draws: once it is on screen, or each time it is pointed at. */
  trigger?: "view" | "hover"
  /** Draw it again every few seconds. */
  loop?: boolean
  /** Changes the shape of the wobble; give two marks different numbers. */
  seed?: number
  className?: string
}

type Pt = [number, number]
type Line = { x: number; y: number; w: number; h: number }

const n1 = (value: number) => Math.round(value * 10) / 10
const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// The stroke as points in a 100 by 100 box, which is stretched over the words.
function points(variant: string, wobble: number, seed: number): Pt[] {
  const random = seeded(seed * 7919 + variant.length * 131)
  const jitter = (amount: number) => (random() - 0.5) * 2 * amount * wobble
  const out: Pt[] = []
  if (variant === "circle") {
    const startAt = (-158 + jitter(14)) * (Math.PI / 180)
    const sweep = (372 + random() * 22) * (Math.PI / 180)
    const steps = 26
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const angle = startAt + sweep * t
      // The hand drifts outwards a little, so the end overshoots the start.
      const grow = 0.93 + t * 0.09 + jitter(0.035)
      out.push([50 + Math.cos(angle) * 48 * grow, 50 + Math.sin(angle) * 44 * grow + jitter(1.5)])
    }
    return out
  }
  if (variant === "highlighter") {
    const tilt = jitter(5)
    for (let i = 0; i <= 4; i++) out.push([i * 25, 50 + tilt * (i / 4 - 0.5) + jitter(3)])
    return out
  }
  const rise = variant === "strike" ? -10 - jitter(8) : -8 + jitter(10)
  for (let i = 0; i <= 7; i++) {
    const t = i / 7
    out.push([1.5 + t * 97 + (i > 0 && i < 7 ? jitter(3) : 0), 50 - rise / 2 + rise * t + jitter(26) + Math.sin(t * Math.PI) * -6 * wobble])
  }
  return out
}

// A smooth curve through the points.
function curve(pts: Pt[]): string {
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(i + 2, pts.length - 1)]
    d += `C${n1(p1[0] + (p2[0] - p0[0]) / 6)} ${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)} ${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])} ${n1(p2[1])}`
  }
  return d
}

// Where the drawing sits on one line of the words.
const BOXES: Record<string, React.CSSProperties> = {
  underline: { left: "-0.06em", width: "calc(100% + 0.12em)", top: "calc(100% - 0.22em)", height: "0.36em" },
  strike: { left: "-0.1em", width: "calc(100% + 0.2em)", top: "calc(52% - 0.18em)", height: "0.36em" },
  highlighter: { left: "-0.14em", width: "calc(100% + 0.28em)", top: "0", height: "100%" },
  circle: { left: "-0.42em", width: "calc(100% + 0.84em)", top: "-0.2em", height: "calc(100% + 0.4em)" },
}

export function MarkerUnderline({
  children,
  variant = "underline",
  color = "var(--ring)",
  thickness = 3,
  duration = 0.7,
  delay = 0.2,
  wobble = 0.5,
  trigger = "view",
  loop = false,
  seed = 1,
  className,
}: MarkerUnderlineProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const anchor = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const kind = BOXES[variant] ? variant : "underline"
  const shake = clamp(wobble)
  const [lines, setLines] = React.useState<Line[] | null>(null)
  const [hovers, setHovers] = React.useState(0)
  const done = React.useRef("")

  // One box for each line the words are on, measured against a marker at the
  // start of the words. The strokes are added once the lines are known, so
  // the server sends the plain words and the browser adds the marks.
  useIsoEffect(() => {
    const el = ref.current
    const zero = anchor.current
    if (!el || !zero) return
    let alive = true
    const measure = () => {
      if (!alive) return
      const origin = zero.getBoundingClientRect()
      const rows: Line[] = []
      for (const r of Array.from(el.getClientRects())) {
        if (r.width < 1) continue
        const last = rows[rows.length - 1]
        const y = r.top - origin.top
        if (last && Math.abs(last.y - y) < r.height / 2) last.w = Math.max(last.w, r.right - origin.left - last.x)
        else rows.push({ x: n1(r.left - origin.left), y: n1(y), w: n1(r.width), h: n1(r.height) })
      }
      setLines((old) => (old && JSON.stringify(old) === JSON.stringify(rows) ? old : rows))
    }
    measure()
    document.fonts?.ready.then(measure)
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    if (el.parentElement) resize?.observe(el.parentElement)
    window.addEventListener("resize", measure, { passive: true })
    return () => {
      alive = false
      resize?.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [children, kind])

  const rows = lines && lines.length ? lines : null
  const strokes = React.useMemo(
    () =>
      Array.from({ length: rows ? rows.length : 0 }, (_, i) => {
        const pts = points(kind, shake, seed + i * 17)
        return { pts, d: curve(pts) }
      }),
    [rows, kind, shake, seed]
  )

  const armed = trigger === "hover" ? hovers > 0 : inView
  const config = `${kind}|${thickness}|${duration}|${delay}|${shake}|${seed}|${trigger}|${hovers}|${loop}`

  useIsoEffect(() => {
    const el = ref.current
    if (!el) return
    const paths = Array.from(el.querySelectorAll<SVGPathElement>("path[data-stroke]"))
    const show = () => {
      for (const path of paths) {
        path.style.strokeDasharray = ""
        path.style.strokeDashoffset = ""
      }
    }
    if (reduced || !rows || typeof paths[0]?.animate !== "function" || done.current === config) {
      show()
      return
    }
    // The length of each stroke on screen, a little over, so the dash that
    // draws it is never shorter than the stroke.
    const lengths = paths.map((path, i) => {
      const box = (path.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
      const pts = strokes[i]?.pts || []
      let px = 0
      let units = 0
      for (let k = 1; k < pts.length; k++) {
        const dx = pts[k][0] - pts[k - 1][0]
        const dy = pts[k][1] - pts[k - 1][1]
        px += Math.hypot((dx * box.width) / 100, (dy * box.height) / 100)
        units += Math.hypot(dx, dy)
      }
      return Math.max(px, units) * 1.15 + 8
    })
    const pad = (i: number) => lengths[i] + thickness * 2 + 4
    const hide = () =>
      paths.forEach((path, i) => {
        path.style.strokeDasharray = `${lengths[i]} ${lengths[i] * 2 + 100}`
        path.style.strokeDashoffset = String(pad(i))
      })
    hide()
    if (!armed) return
    const total = lengths.reduce((sum, length) => sum + length, 0) || 1
    let running: Animation[] = []
    let timer = 0
    let alive = true
    const draw = (wait: number) => {
      let before = wait
      running = paths.map((path, i) => {
        const time = Math.max(duration, 0.05) * 1000 * (lengths[i] / total)
        const animation = path.animate([{ strokeDashoffset: pad(i), opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], {
          duration: time,
          delay: before,
          easing: "cubic-bezier(0.6, 0.05, 0.25, 1)",
          fill: "both",
        })
        before += time
        return animation
      })
      running[running.length - 1].finished.then(
        () => {
          if (!alive) return
          if (!loop) {
            done.current = config
            show()
            running.forEach((animation) => animation.cancel())
            return
          }
          // Hold, lift the stroke off, and draw it again.
          timer = window.setTimeout(() => {
            const fades = paths.map((path) => path.animate([{ opacity: 1, strokeDashoffset: 0 }, { opacity: 0, strokeDashoffset: 0 }], { duration: 450, easing: "ease-in", fill: "both" }))
            fades[0].finished.then(
              () => {
                if (!alive) return
                running.forEach((animation) => animation.cancel())
                running = fades
                timer = window.setTimeout(() => {
                  fades.forEach((animation) => animation.cancel())
                  draw(0)
                }, 250)
              },
              () => {}
            )
            running = running.concat(fades)
          }, 2200)
        },
        () => {}
      )
    }
    draw(Math.max(delay, 0) * 1000)
    return () => {
      alive = false
      window.clearTimeout(timer)
      running.forEach((animation) => animation.cancel())
    }
  }, [reduced, rows, strokes, armed, config])

  const band = kind === "highlighter"
  const width = band ? `${clamp(0.3 + thickness * 0.17, 0.3, 1.25)}em` : `${Math.max(thickness, 0.5)}px`

  return (
    <span
      ref={ref}
      className={cn("relative z-0", className)}
      onPointerEnter={trigger === "hover" && !reduced ? () => setHovers((n) => n + 1) : undefined}
    >
      <span ref={anchor} aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
        {(rows || []).map((row, i) => (
          <span
            key={i}
            className={cn("absolute", band ? "-z-10" : null)}
            style={{ left: row.x, top: row.y, width: row.w, height: row.h }}
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute overflow-visible"
              style={{
                ...BOXES[kind],
                filter: `drop-shadow(0 0 0.3em color-mix(in oklab, ${color} ${band ? 35 : 60}%, transparent))`,
              }}
            >
              <path
                data-stroke=""
                d={strokes[i]?.d}
                fill="none"
                stroke={color}
                strokeOpacity={band ? 0.38 : 1}
                strokeLinecap={band ? "butt" : "round"}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                style={{ strokeWidth: width }}
              />
            </svg>
          </span>
        ))}
      </span>
      {children}
    </span>
  )
}
