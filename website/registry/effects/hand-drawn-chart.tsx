"use client"

// designlang effects: Hand-drawn chart.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A line chart that reads as ink on paper. The line draws itself from left to
// right over a hatched fill, a lit dot rides its end with the running figure,
// and the whole drawing is roughened by a noise filter whose pattern changes a
// few times a second, so the line trembles like a drawing made frame by frame.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, prefersReducedMotion, seeded, useFrame, useReducedMotion } from "./lib/fx"

const W = 640
const H = 360
const LEFT = 16
const RIGHT = 92
const TOP = 34
const BOTTOM = 40
const HOLD = 2.4
const FADE = 0.45

const useIsoEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

/** A sample series: a wandering climb with a dip in it, the same every time for one `shape`. */
function sample(shape: number): number[] {
  const random = seeded(Math.round(shape) * 131 + 7)
  const n = 26
  const dip = 6 + Math.floor(random() * 10)
  let value = 38 + random() * 14
  return Array.from({ length: n }, (_, i) => {
    const pull = i >= dip && i < dip + 4 ? -5.5 : 2.6
    value = Math.max(8, value + pull + (random() - 0.5) * 9)
    return Math.round(value)
  })
}

export type HandDrawnChartProps = {
  /** The values to plot, left to right. Left out, a sample series is drawn from `shape`. */
  data?: number[]
  /** Which built-in sample series to draw when `data` is left out. */
  shape?: number
  /** Seconds the line takes to draw itself. */
  duration?: number
  /** How far the ink strays from a clean line, in drawing units. 0 is a clean line. */
  roughness?: number
  /** How many times a second the roughness changes. 0 holds it still. */
  boil?: number
  /** Width of the line. */
  thickness?: number
  /** What sits under the line. */
  fill?: "hatch" | "wash" | "none"
  /** Colour of the line and the figure. Any CSS colour. */
  color?: string
  /** Colour of the fill under the line. Any CSS colour. */
  fillColor?: string
  /** Colour of the dot at the end of the line, and of its glow. Any CSS colour. */
  dotColor?: string
  /** Draw it again after a pause. Off, it draws once and stays. */
  loop?: boolean
  /** Show the running figure beside the dot. */
  showValue?: boolean
  /** Text placed straight after the figure, for example "%". */
  unit?: string
  /** What a screen reader is told the picture is. */
  label?: string
  className?: string
}

export function HandDrawnChart({
  data,
  shape = 3,
  duration = 5,
  roughness = 5,
  boil = 7,
  thickness = 4,
  fill = "hatch",
  color = "var(--foreground)",
  fillColor = "var(--primary)",
  dotColor = "var(--ring)",
  loop = true,
  showValue = true,
  unit = "",
  label = "Line chart, drawn by hand, rising over the period",
  className,
}: HandDrawnChartProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const id = (name: string) => `fx-hand-drawn-chart-${name}-${uid}`
  const root = React.useRef<HTMLDivElement>(null)
  const clip = React.useRef<SVGRectElement>(null)
  const dot = React.useRef<SVGGElement>(null)
  const figure = React.useRef<SVGTextElement>(null)
  const ink = React.useRef<SVGGElement>(null)
  const noise = React.useRef<SVGFETurbulenceElement>(null)
  const reduced = useReducedMotion()

  const series = React.useMemo(() => {
    const values = data && data.length > 1 ? data : sample(shape)
    const low = Math.min(...values)
    const high = Math.max(...values)
    const span = high - low || 1
    const x = (i: number) => LEFT + (i / (values.length - 1)) * (W - LEFT - RIGHT)
    const y = (v: number) => TOP + (1 - (v - low) / span) * (H - TOP - BOTTOM)
    const points = values.map((v, i) => [x(i), y(v)] as const)
    const line = points.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ")
    const base = H - BOTTOM + 8
    const area = `${line} L${points[points.length - 1][0].toFixed(1)} ${base} L${LEFT} ${base}Z`
    return { values, points, line, area, base }
  }, [data, shape])

  // Where the pen is when `p` of the line has been drawn.
  const at = React.useCallback(
    (p: number) => {
      const { values, points } = series
      const f = clamp(p) * (points.length - 1)
      const i = Math.min(points.length - 2, Math.floor(f))
      const k = f - i
      return {
        x: lerp(points[i][0], points[i + 1][0], k),
        y: lerp(points[i][1], points[i + 1][1], k),
        value: Math.round(lerp(values[i], values[i + 1], k)),
      }
    },
    [series]
  )

  // Progress lives in a ref and is written straight to the drawing, so a
  // frame costs four attributes and no render.
  const progress = React.useRef(1)
  const started = React.useRef(-1)
  const lastBoil = React.useRef(-1)

  const paint = React.useCallback(
    (p: number, alpha: number) => {
      progress.current = p
      const pen = at(p)
      clip.current?.setAttribute("width", (pen.x + 1).toFixed(1))
      dot.current?.setAttribute("transform", `translate(${pen.x.toFixed(1)} ${pen.y.toFixed(1)})`)
      if (figure.current) figure.current.textContent = `${pen.value}${unit}`
      if (ink.current) ink.current.style.opacity = alpha.toFixed(3)
    },
    [at, unit]
  )

  // Start from an empty page (before the first paint) whenever the drawing changes.
  useIsoEffect(() => {
    started.current = -1
    if (reduced || prefersReducedMotion()) {
      noise.current?.setAttribute("seed", "4")
      paint(1, 1)
    } else paint(0, 1)
  }, [reduced, paint, duration, loop])

  useFrame(
    root,
    (time) => {
      if (boil > 0) {
        const step = Math.floor(time * boil)
        if (step !== lastBoil.current) {
          lastBoil.current = step
          noise.current?.setAttribute("seed", String(1 + (step % 8)))
        }
      }
      if (started.current < 0) started.current = time
      const length = Math.max(duration, 0.2)
      let t = time - started.current
      if (loop && t > length + HOLD + FADE) {
        started.current = time
        t = 0
      }
      const linear = clamp(t / length)
      // The pen sets off gently and lands gently; in between it keeps its pace.
      const eased = linear < 0.5 ? 2 * linear * linear : 1 - 2 * (1 - linear) * (1 - linear)
      const p = lerp(linear, eased, 0.6)
      const alpha = loop ? 1 - clamp((t - length - HOLD) / FADE) : 1
      if (p === progress.current && alpha === 1 && t > length + 0.1) return
      paint(p, alpha)
    },
    !reduced
  )

  const pen = at(progress.current)
  const glow = `drop-shadow(0 0 10px color-mix(in oklab, ${dotColor} 55%, transparent))`
  const lines = [0.25, 0.5, 0.75].map((k) => TOP + k * (H - TOP - BOTTOM))

  return (
    <div ref={root} role="img" aria-label={label} className={cn("relative w-full text-foreground", className)}>
      <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" fill="none">
        <defs>
          <filter id={id("rough")} filterUnits="userSpaceOnUse" x={-20} y={-20} width={W + 40} height={H + 40}>
            <feTurbulence ref={noise} type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale={roughness} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id={id("clip")}>
            <rect ref={clip} x={-20} y={-20} width={(pen.x + 1).toFixed(1)} height={H + 40} />
          </clipPath>
          <pattern id={id("hatch")} patternUnits="userSpaceOnUse" width="13" height="13" patternTransform="rotate(-38)">
            <line x1="0" y1="6.5" x2="13" y2="6.5" stroke={fillColor} strokeWidth="3.2" strokeLinecap="round" />
          </pattern>
          <linearGradient id={id("wash")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={fillColor} stopOpacity={fill === "wash" ? 0.7 : 0.3} />
            <stop offset="1" stopColor={fillColor} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* The ruled page: faint guide lines and a hand-drawn base line with ticks. */}
        <g filter={`url(#${id("rough")})`} strokeLinecap="round">
          {lines.map((ly) => (
            <path key={ly} d={`M${LEFT} ${ly} H${W - RIGHT + 8}`} stroke="var(--input)" strokeWidth="1.5" strokeDasharray="2 12" />
          ))}
          <path d={`M${LEFT - 6} ${series.base} H${W - RIGHT + 14}`} stroke={color} strokeWidth="2.5" opacity="0.55" />
          {series.points
            .filter((_, i) => i % 5 === 0)
            .map(([px]) => (
              <path key={px} d={`M${px.toFixed(1)} ${series.base} v9`} stroke={color} strokeWidth="2.5" opacity="0.55" />
            ))}
        </g>

        <g ref={ink}>
          <g clipPath={`url(#${id("clip")})`}>
            <g filter={`url(#${id("rough")})`}>
              {fill === "none" ? null : <path d={series.area} fill={`url(#${id("wash")})`} />}
              {fill === "hatch" ? <path d={series.area} fill={`url(#${id("hatch")})`} opacity="0.85" /> : null}
            </g>
            <g style={{ filter: glow }}>
              <path
                filter={`url(#${id("rough")})`}
                d={series.line}
                stroke={color}
                strokeWidth={thickness}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
          <g ref={dot} transform={`translate(${pen.x.toFixed(1)} ${pen.y.toFixed(1)})`}>
            <circle r={thickness * 4.2} fill={dotColor} opacity="0.16" />
            <circle r={thickness * 1.9} fill={dotColor} stroke="var(--background)" strokeWidth="3" style={{ filter: glow }} />
            {showValue ? (
              <text
                ref={figure}
                x={thickness * 2 + 12}
                y="8"
                fill={color}
                fontSize="26"
                fontWeight="700"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {pen.value}
                {unit}
              </text>
            ) : null}
          </g>
        </g>
      </svg>
    </div>
  )
}
