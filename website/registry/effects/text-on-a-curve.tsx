"use client"

// designlang effects: Text on a curve.
// Written for the library; no third-party code.
// A line of text set along a wave, an arch or a full circle, repeated until
// it fills the path and moving along it without a seam. The drawing scales
// with its box; the font size is in the drawing's own units (the wave and
// the arch are 1000 wide, the circle is 500 across). Whatever you pass as
// children is placed in the middle, which is where a badge's mark goes.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type TextOnACurveProps = {
  text?: string
  /** The path the text follows. */
  shape?: "wave" | "arc" | "circle"
  /** How fast the text moves along the path. Negative runs it backwards, 0 holds it still. */
  speed?: number
  /** How strongly the path bends: wave height, arch height, or ring size. 0 to 1. */
  curve?: number
  /** Font size in the drawing's units (the wave and arch are 1000 wide, the circle 500). */
  fontSize?: number
  /** Space on each side of the separator, in the same units. */
  gap?: number
  /** A mark drawn between repeats. Empty for none. */
  separator?: string
  /** Whether the text slows to a stop while pointed at. */
  pauseOnHover?: boolean
  /** Colour of the text. Any CSS colour. */
  color?: string
  /** Colour of the separator. Any CSS colour. */
  separatorColor?: string
  /** Placed in the middle of the drawing; meant for the circle. */
  children?: React.ReactNode
  className?: string
}

type Geometry = { d: string; length: number; lap: number; width: number; height: number; closed: boolean }

const n2 = (value: number) => Math.round(value * 100) / 100
const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function geometry(shape: string, bend: number, size: number): Geometry {
  // Open paths run past both edges, so letters arrive and leave out of sight.
  const lead = size * 2
  if (shape === "circle") {
    const r = Math.max(20, (250 - size * 1.15) * lerp(0.62, 1, bend))
    const turn = `a${n2(r)} ${n2(r)} 0 1 1 0 ${n2(r * 2)}a${n2(r)} ${n2(r)} 0 1 1 0 ${n2(-r * 2)}`
    const lap = Math.PI * 2 * r
    // Twice round, so a full ring of text can start anywhere in the first lap.
    return { d: `M250 ${n2(250 - r)}${turn}${turn}`, length: lap * 2, lap, width: 500, height: 500, closed: true }
  }
  if (shape === "arc") {
    const rise = bend * 170
    const base = rise + size * 1.5
    const chord = 1000 + lead * 2
    const height = base + size * 0.6
    if (rise < 1) return { d: `M${-lead} ${n2(base)}H${1000 + lead}`, length: chord, lap: 0, width: 1000, height, closed: false }
    const r = (chord * chord) / (8 * rise) + rise / 2
    return {
      d: `M${-lead} ${n2(base)}A${n2(r)} ${n2(r)} 0 0 1 ${1000 + lead} ${n2(base)}`,
      length: 2 * r * Math.asin(Math.min(1, chord / (2 * r))),
      lap: 0,
      width: 1000,
      height,
      closed: false,
    }
  }
  const swing = bend * 90
  const height = swing * 2 + size * 2.4
  const base = height / 2 + size * 0.34
  const points: [number, number][] = []
  for (let x = -lead; x <= 1000 + lead + 0.5; x += 25) points.push([x, base + Math.sin((x / 1000) * Math.PI * 3) * swing])
  let d = `M${n2(points[0][0])} ${n2(points[0][1])}`
  let length = 0
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(i + 2, points.length - 1)]
    d += `C${n2(p1[0] + (p2[0] - p0[0]) / 6)} ${n2(p1[1] + (p2[1] - p0[1]) / 6)} ${n2(p2[0] - (p3[0] - p1[0]) / 6)} ${n2(p2[1] - (p3[1] - p1[1]) / 6)} ${n2(p2[0])} ${n2(p2[1])}`
    length += Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
  }
  return { d, length, lap: 0, width: 1000, height, closed: false }
}

export function TextOnACurve({
  text = "Book online",
  shape = "wave",
  speed = 1,
  curve = 0.6,
  fontSize = 40,
  gap = 22,
  separator = "•",
  pauseOnHover = true,
  color = "var(--foreground)",
  separatorColor = "var(--ring)",
  children,
  className,
}: TextOnACurveProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const pathRef = React.useRef<SVGTextPathElement>(null)
  const ruler = React.useRef<SVGTextElement>(null)
  const reduced = useReducedMotion()
  const id = `fx-curve-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const line = text.replace(/\s+/g, " ").trim()
  const mark = separator.trim()
  const size = clamp(fontSize, 8, 120)
  const shapeNow = shape === "arc" || shape === "circle" ? shape : "wave"
  const geo = React.useMemo(() => geometry(shapeNow, clamp(curve), size), [shapeNow, curve, size])

  // The real widths of the text and the separator, in drawing units. Until
  // they are measured (and on the server) a guess from the letter count.
  const [measured, setMeasured] = React.useState<{ key: string; text: number; mark: number } | null>(null)
  const key = `${line}|${mark}|${size}`
  useIsoEffect(() => {
    const el = ruler.current
    if (!el) return
    let alive = true
    const measure = () => {
      const parts = el.querySelectorAll("tspan")
      const next = {
        key,
        text: Math.round((parts[0]?.getComputedTextLength() || 0) * 10) / 10,
        mark: Math.round((parts[1]?.getComputedTextLength() || 0) * 10) / 10,
      }
      setMeasured((old) => (old && old.key === next.key && old.text === next.text && old.mark === next.mark ? old : next))
    }
    measure()
    document.fonts?.ready.then(() => alive && measure())
    return () => {
      alive = false
    }
  }, [key, className])

  const known = measured && measured.key === key ? measured : null
  const textWidth = known ? known.text : line.length * size * 0.55
  const markWidth = mark ? (known ? known.mark : mark.length * size * 0.4) : 0
  const gaps = mark ? 2 : 1
  const natural = Math.max(textWidth + markWidth + gap * gaps, size * 0.5)

  // On the circle a whole number of repeats has to fit one lap: the spare
  // room is shared between the gaps, and text too long for the ring shrinks.
  let fit = 1
  let unit = natural
  let count = clamp(Math.ceil((geo.length + natural) / natural) + 1, 1, 80)
  if (geo.closed) {
    fit = Math.min(1, geo.lap / natural)
    count = Math.max(1, Math.floor(geo.lap / (natural * fit) + 0.001))
    unit = geo.lap / count
  }
  const space = geo.closed ? (unit - (textWidth + markWidth) * fit) / gaps : gap

  const motion = React.useRef({ at: 0, pace: 1, held: false })
  const loop = React.useRef({ unit, closed: geo.closed })
  loop.current = { unit, closed: geo.closed }

  useFrame(
    root,
    (_time, delta) => {
      const state = motion.current
      const el = pathRef.current
      if (!el) return
      state.pace += ((state.held && pauseOnHover ? 0 : 1) - state.pace) * (1 - Math.exp(-delta * 6))
      state.at += delta * speed * 60 * state.pace
      const { unit: u, closed } = loop.current
      const within = ((state.at % u) + u) % u
      el.setAttribute("startOffset", (closed ? within : within - u).toFixed(2))
    },
    !reduced && line.length > 0
  )

  return (
    <div
      ref={root}
      className={cn("relative w-full", className)}
      onPointerEnter={() => (motion.current.held = true)}
      onPointerLeave={() => (motion.current.held = false)}
    >
      {line ? <span className="sr-only">{line}</span> : null}
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${geo.width} ${n2(geo.height)}`}
        className="block h-auto w-full overflow-hidden"
        style={{ color }}
      >
        <defs>
          <path id={id} d={geo.d} />
        </defs>
        <text ref={ruler} fontSize={n2(size)} visibility="hidden" x="0" y="-200">
          <tspan>{line}</tspan>
          <tspan>{mark}</tspan>
        </text>
        {line ? (
          <text fontSize={n2(size * fit)} fill="currentColor">
            <textPath ref={pathRef} href={`#${id}`} startOffset="0">
              {Array.from({ length: count }, (_, i) => (
                <React.Fragment key={i}>
                  <tspan dx={n2(space)}>{line}</tspan>
                  {mark ? (
                    <tspan dx={n2(space)} fill={separatorColor}>
                      {mark}
                    </tspan>
                  ) : null}
                </React.Fragment>
              ))}
            </textPath>
          </text>
        ) : null}
      </svg>
      {children ? <div className="pointer-events-none absolute inset-[24%] grid place-items-center">{children}</div> : null}
    </div>
  )
}
