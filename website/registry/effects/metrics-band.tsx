"use client"

// designlang effects: Metrics band.
// Written for the library; no third-party code.
// An inverted band across the page with three or four large figures. When
// it comes on screen each figure counts up to its value, one shortly after
// the other, while a small chart beside it draws itself: a line that traces
// from left to right, or bars that grow from the baseline. Each figure has a
// label and a small chip with its change. The room for every finished figure
// is held from the start, so nothing shifts while it counts. With reduced
// motion the final figures and full charts are there from the start.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, onThemeChange, prefersReducedMotion, readColor, useFrame, useInView, useReducedMotion } from "./lib/fx"

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export type Metric = {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  label: string
  /** The change, as written in the chip, such as "+38% a year". */
  delta: string
  /** Which way the chip's arrow points. */
  trend?: "up" | "down"
  /** The points of the small chart, oldest first. */
  series: number[]
}

export type MetricsBandProps = {
  /** The figures. The first `count` are shown. */
  metrics?: Metric[]
  /** The band in the text colour (inverted) or in the accent. */
  tone?: "foreground" | "primary"
  /** Seconds each figure takes to count up. */
  duration?: number
  /** The small chart beside each figure. */
  chart?: "line" | "bars"
  /** How many figures, 3 or 4. */
  count?: number
  /** Colour of the charts. Any CSS colour; one that matches the band falls back to the band's text colour. */
  accent?: string
  eyebrow?: string
  heading?: string
  intro?: string
  className?: string
}

export const TIDELINE_METRICS: Metric[] = [
  {
    value: 99.99,
    decimals: 2,
    suffix: "%",
    label: "Ingest uptime across the last twelve months",
    delta: "+0.02 pts",
    trend: "up",
    series: [97, 98, 97.6, 98.4, 98.1, 99, 98.8, 99.2, 99.1, 99.5, 99.4, 99.7, 99.6, 99.8, 99.9, 99.99],
  },
  {
    value: 4.1,
    decimals: 1,
    suffix: "B",
    label: "Log lines searched every day",
    delta: "+38% a year",
    trend: "up",
    series: [1.2, 1.4, 1.3, 1.7, 1.9, 1.8, 2.2, 2.4, 2.3, 2.8, 3, 2.9, 3.3, 3.6, 3.8, 4.1],
  },
  {
    value: 61,
    suffix: "%",
    label: "Faster mean time to resolve for the median team",
    delta: "18 min saved",
    trend: "down",
    series: [52, 49, 50, 44, 41, 42, 37, 33, 34, 29, 27, 26, 24, 22, 21, 20],
  },
  {
    value: 2400,
    suffix: "+",
    label: "Engineering teams on call with Tideline",
    delta: "+640 this year",
    trend: "up",
    series: [900, 980, 1040, 1100, 1210, 1260, 1380, 1450, 1560, 1640, 1790, 1880, 2010, 2130, 2260, 2400],
  },
]

const W = 240
const H = 64
const STAGGER = 0.14

const TONES = {
  foreground: {
    band: "bg-foreground text-background",
    soft: "text-background/65",
    line: "border-background/15",
    chip: "border-background/20 bg-background/[0.06]",
    ink: "var(--foreground)",
  },
  primary: {
    band: "bg-primary text-primary-foreground",
    soft: "text-primary-foreground/70",
    line: "border-primary-foreground/20",
    chip: "border-primary-foreground/25 bg-primary-foreground/10",
    ink: "var(--primary)",
  },
}

const easeOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))

function points(series: number[]) {
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  const step = W / Math.max(series.length - 1, 1)
  return series.map((v, i) => [i * step, 6 + (1 - (v - min) / span) * (H - 12)] as const)
}

function Spark({ series, progress, chart, color }: { series: number[]; progress: number; chart: "line" | "bars"; color: string }) {
  const id = React.useId().replace(/:/g, "")
  if (chart === "bars") {
    const min = Math.min(...series)
    const max = Math.max(...series)
    const span = max - min || 1
    const slot = W / series.length
    return (
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block h-auto w-full overflow-visible">
        {series.map((v, i) => {
          const local = clamp(progress * 1.7 - (i / series.length) * 0.7)
          const full = 8 + ((v - min) / span) * (H - 10)
          const h = full * easeOut(local)
          const last = i >= series.length - 3
          return (
            <rect
              key={i}
              x={i * slot + slot * 0.18}
              y={H - h}
              width={slot * 0.64}
              height={h}
              rx={1.5}
              style={{ fill: last ? color : "currentColor" }}
              opacity={last ? 1 : 0.2}
            />
          )
        })}
      </svg>
    )
  }
  const pts = points(series)
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")
  const area = `${line} L${W} ${H} L0 ${H} Z`
  const [ex, ey] = pts[pts.length - 1]
  const drawn = easeOut(progress)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block h-auto w-full overflow-visible">
      <defs>
        <linearGradient id={`fx-mb-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: color, stopOpacity: 0.28 }} />
          <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fx-mb-${id})`} opacity={clamp(drawn * 1.2 - 0.2)} />
      <path
        d={line}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - drawn}
        fill="none"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ stroke: color }}
      />
      <circle cx={ex} cy={ey} r={3.4} style={{ fill: color }} opacity={drawn > 0.97 ? 1 : 0} />
      <circle cx={ex} cy={ey} r={8} style={{ fill: color }} opacity={drawn > 0.97 ? 0.18 : 0} />
    </svg>
  )
}

function Arrow({ down }: { down?: boolean }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={cn("size-3", down && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
    </svg>
  )
}

export function MetricsBand({
  metrics = TIDELINE_METRICS,
  tone = "foreground",
  duration = 2,
  chart = "line",
  count = 4,
  accent = "var(--primary)",
  eyebrow = "Tideline in numbers",
  heading = "Built for the loudest hour of your year.",
  intro = "Measured across every Tideline workspace and refreshed each night. No sampling, no rounding up.",
  className,
}: MetricsBandProps) {
  const root = React.useRef<HTMLElement>(null)
  const glow = React.useRef<HTMLDivElement>(null)
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const inView = useInView(root, { once: true, amount: 0.35 })
  const shown = metrics.slice(0, clamp(Math.round(count), 3, 4))
  const t = TONES[tone] ?? TONES.foreground
  // A chart colour too close to the band itself would vanish: the band's text colour is used instead.
  const [clash, setClash] = React.useState(false)
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const check = () => {
      const a = readColor(el, accent)
      const b = readColor(el, t.ink)
      setClash(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 70)
    }
    check()
    return onThemeChange(check)
  }, [accent, t.ink])
  const color = clash || accent.replace(/\s/g, "") === t.ink ? "currentColor" : accent
  const seconds = Math.max(duration, 0.2)
  const total = seconds + STAGGER * (shown.length - 1)

  // Seconds since the count began; null means finished, which is what the server sends.
  const [elapsed, setElapsed] = React.useState<number | null>(null)
  const start = React.useRef(-1)

  useIsoEffect(() => {
    if (!prefersReducedMotion()) setElapsed(0)
  }, [])

  // A new duration or chart counts again from zero.
  React.useEffect(() => {
    if (reduced) {
      setElapsed(null)
      return
    }
    start.current = -1
    setElapsed(0)
  }, [reduced, duration, chart, count])

  const running = !reduced && inView && elapsed !== null
  useFrame(
    root,
    (time) => {
      if (start.current < 0) start.current = time
      const at = time - start.current
      setElapsed(at >= total + 0.1 ? null : at)
    },
    running
  )

  const formats = React.useMemo(
    () =>
      metrics.slice(0, 4).map((m) => {
        const f = new Intl.NumberFormat("en-US", { minimumFractionDigits: m.decimals ?? 0, maximumFractionDigits: m.decimals ?? 0 })
        return (n: number) => `${m.prefix ?? ""}${f.format(n)}${m.suffix ?? ""}`
      }),
    [metrics]
  )

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = glow.current
    if (!el || reduced) return
    const box = el.getBoundingClientRect()
    el.style.setProperty("--fx-mb-x", `${event.clientX - box.left}px`)
    el.style.setProperty("--fx-mb-y", `${event.clientY - box.top}px`)
    el.style.setProperty("--fx-mb-o", "1")
  }

  const cols = shown.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"

  return (
    <section ref={root} aria-labelledby={headingId} className={cn("relative overflow-hidden", t.band, className)}>
      <div
        ref={glow}
        onPointerMove={onPointerMove}
        onPointerLeave={() => glow.current?.style.setProperty("--fx-mb-o", "0")}
        className="relative"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: "var(--fx-mb-o, 0)",
            transition: reduced ? "none" : "opacity 600ms ease",
            background: "radial-gradient(640px circle at var(--fx-mb-x, 50%) var(--fx-mb-y, 0%), color-mix(in oklab, currentColor 9%, transparent), transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end lg:gap-16">
            <div>
              <p className={cn("text-sm font-medium", t.soft)}>{eyebrow}</p>
              <h2 id={headingId} className="mt-3 max-w-[18ch] text-title font-pack-display tracking-display text-balance">
                {heading}
              </h2>
            </div>
            <p className={cn("max-w-[44ch] text-sm leading-relaxed sm:text-base", t.soft)}>{intro}</p>
          </div>

          <dl className={cn("mt-12 grid sm:mt-16 sm:grid-cols-2", cols)}>
            {shown.map((m, i) => {
              const local = elapsed === null ? 1 : clamp((elapsed - i * STAGGER) / seconds)
              const value = local >= 1 ? m.value : m.value * easeOut(local)
              const format = formats[i]
              const final = format(m.value)
              return (
                <div
                  key={m.label}
                  className={cn(
                    "flex flex-col border-t pt-8 pb-10 sm:pr-8",
                    t.line,
                    i % 2 === 1 && "sm:max-lg:border-l sm:max-lg:pl-8",
                    i > 0 && "lg:border-l lg:pl-8"
                  )}
                >
                  <dt className={cn("order-2 mt-3 min-h-[2.75em] max-w-[26ch] text-sm leading-snug", t.soft)}>{m.label}</dt>
                  <dd className="order-1 m-0">
                    <span className="sr-only">{final}</span>
                    <span
                      aria-hidden="true"
                      className="inline-grid text-[clamp(2.5rem,1.6rem+2.4vw,4rem)] leading-none font-pack-display tracking-display tabular-nums"
                    >
                      <span className="invisible col-start-1 row-start-1 whitespace-nowrap">{final}</span>
                      <span className="col-start-1 row-start-1 whitespace-nowrap">{format(value)}</span>
                    </span>
                  </dd>
                  <dd className="order-3 m-0 mt-5">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", t.chip)}>
                      <Arrow down={m.trend === "down"} />
                      {m.delta}
                    </span>
                  </dd>
                  <dd aria-hidden="true" className="order-4 m-0 mt-8 max-w-[18rem]">
                    <Spark series={m.series} progress={local} chart={chart} color={color} />
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>
      </div>
    </section>
  )
}
