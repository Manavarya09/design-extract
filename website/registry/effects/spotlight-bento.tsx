"use client"

// designlang effects: Spotlight bento.
// Written for the library; no third-party code.
// A feature grid of six cells in mixed sizes. One soft spotlight follows the
// pointer across the whole grid: it lights the 1px border of every cell it
// passes and warms the surface just under it. Each cell holds a small live
// picture of the product that starts when the cell comes into view: a
// latency line drawing itself, a trace waterfall filling in, an alert moving
// from firing to resolved, a deploy log typing, regions pulsing on a map and
// an on-call shift running down. With reduced motion every picture shows its
// finished state and nothing moves on its own.

import * as React from "react"

import { cn } from "@/lib/utils"

import { seeded, useInView, useReducedMotion } from "./lib/fx"

export type SpotlightBentoProps = {
  /** Diameter of the spotlight, in pixels. */
  size?: number
  /** How bright the spotlight is on the borders, 0 to 1. */
  strength?: number
  /** Colour of the spotlight and of the accents in the pictures. */
  color?: string
  /** Whether the cells hold their live pictures. Off leaves the words alone. */
  illustrations?: boolean
  /** Corner radius of the cells, in pixels. */
  radius?: number
  /** Small line above the heading. */
  eyebrow?: string
  heading?: string
  lede?: string
  className?: string
}

type Art = { on: boolean; still: boolean; color: string }

// Runs `fn` every `ms` while `active`, and stops when it is not.
function useTicker(active: boolean, ms: number, fn: () => void) {
  const saved = React.useRef(fn)
  saved.current = fn
  React.useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => saved.current(), ms)
    return () => window.clearInterval(id)
  }, [active, ms])
}

// ---------------------------------------------------------------------------
// Latency: p95 over the last hour, with the deploy that moved it marked.

const POINTS = (() => {
  const random = seeded(7)
  return Array.from({ length: 48 }, (_, i) => {
    const spike = i >= 29 && i <= 35 ? Math.sin(((i - 29) / 6) * Math.PI) * 230 : 0
    return 168 + random() * 34 + Math.sin(i / 4) * 10 + spike
  })
})()
const X = (i: number) => (i / (POINTS.length - 1)) * 300
const Y = (ms: number) => 104 - (ms / 460) * 96
const LINE = POINTS.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ")
const AREA = `${LINE} L300 110 L0 110 Z`
const PEAK = POINTS.indexOf(Math.max(...POINTS))

function LatencyArt({ on, still, color }: Art) {
  const [drawn, setDrawn] = React.useState(false)
  const [now, setNow] = React.useState(184)
  React.useEffect(() => {
    if (on || still) setDrawn(true)
  }, [on, still])
  useTicker(on && !still && drawn, 1600, () => setNow(172 + Math.round(Math.random() * 26)))
  const id = React.useId()
  return (
    <div className="relative h-full min-h-36">
      <div className="absolute top-0 right-0 flex items-baseline gap-1.5 font-mono text-xs text-muted-foreground">
        <span>p95</span>
        <span className="text-sm font-medium text-foreground tabular-nums">{now} ms</span>
      </div>
      <svg viewBox="0 0 300 110" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[78%] w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" style={{ stopColor: color, stopOpacity: 0.28 }} />
            <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <line x1="0" x2="300" y1={Y(300)} y2={Y(300)} vectorEffect="non-scaling-stroke" strokeDasharray="3 4" style={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.5 }} />
        <line x1={X(28)} x2={X(28)} y1="4" y2="110" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--border)" }} />
        <path
          d={AREA}
          fill={`url(#${id}-fill)`}
          className={cn("transition-opacity delay-700 duration-700 motion-reduce:transition-none", drawn ? "opacity-100" : "opacity-0")}
        />
        <path
          d={LINE}
          pathLength={1}
          fill="none"
          strokeWidth={1.6}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          strokeDasharray="1 1"
          className="transition-[stroke-dashoffset] duration-[1600ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ stroke: color, strokeDashoffset: drawn ? 0 : 1 }}
        />
      </svg>
      <span
        className={cn("absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-card transition-opacity delay-1000 duration-500 motion-reduce:transition-none", drawn ? "opacity-100" : "opacity-0")}
        style={{ left: `${(X(PEAK) / 300) * 100}%`, top: `${22 + (Y(POINTS[PEAK]) / 110) * 78}%`, backgroundColor: color }}
      />
      <span
        className={cn("absolute rounded-md border border-border bg-background px-2 py-1 font-mono text-[0.68rem] whitespace-nowrap text-foreground transition-opacity delay-1000 duration-500 motion-reduce:transition-none", drawn ? "opacity-100" : "opacity-0")}
        style={{ right: `${100 - (X(PEAK) / 300) * 100 + 3}%`, top: `${14 + (Y(POINTS[PEAK]) / 110) * 78}%` }}
      >
        412 ms after deploy 4f2a91c
      </span>
      <span className="absolute bottom-0 left-0 font-mono text-[0.65rem] text-muted-foreground">SLO 300 ms</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// One trace, waterfall style.

const SPANS = [
  { name: "GET /checkout", start: 0, len: 100, depth: 0, took: "2.10 s" },
  { name: "auth.verify", start: 1, len: 5, depth: 1, took: "96 ms" },
  { name: "cart.load", start: 7, len: 11, depth: 1, took: "231 ms" },
  { name: "pg orders.select", start: 19, len: 66, depth: 2, took: "1.38 s", slow: true },
  { name: "redis session.get", start: 20, len: 3, depth: 2, took: "8 ms" },
  { name: "payments.charge", start: 86, len: 12, depth: 1, took: "254 ms" },
]

function TraceArt({ on, still, color }: Art) {
  const [shown, setShown] = React.useState(false)
  React.useEffect(() => {
    if (on || still) setShown(true)
  }, [on, still])
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex justify-between font-mono text-[0.65rem] text-muted-foreground">
        <span>0</span>
        <span>1.0 s</span>
        <span>2.1 s</span>
      </div>
      <ul className="grid gap-2.5">
        {SPANS.map((span, i) => (
          <li key={span.name} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-3">
            <span className={cn("truncate font-mono text-[0.7rem]", span.slow ? "text-foreground" : "text-muted-foreground")} style={{ paddingLeft: span.depth * 8 }}>
              {span.name}
            </span>
            <span className="relative h-2.5 rounded-full bg-border">
              <span
                className={cn(
                  "absolute inset-y-0 origin-left rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  span.slow ? "" : "bg-muted-foreground/40"
                )}
                style={{
                  left: `${span.start}%`,
                  width: `${span.len}%`,
                  transform: `scaleX(${shown ? 1 : 0})`,
                  transitionDelay: still ? "0ms" : `${120 + i * 140}ms`,
                  backgroundColor: span.slow ? color : undefined,
                }}
              />
            </span>
          </li>
        ))}
      </ul>
      <div
        className={cn("mt-auto rounded-lg border border-border bg-background p-3 transition-opacity delay-[1100ms] duration-500 motion-reduce:transition-none", shown ? "opacity-100" : "opacity-0")}
      >
        <p className="font-mono text-[0.7rem] text-muted-foreground">Slowest span</p>
        <p className="mt-1 text-sm font-medium">pg orders.select, 1.38 s</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Sequential scan on orders, 2.4M rows read</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// An alert going from firing to resolved.

const PHASES = [
  { label: "Firing", note: "Paging Maya Okafor" },
  { label: "Acknowledged", note: "Maya is on it" },
  { label: "Resolved", note: "Closed in 14 min" },
]

function AlertArt({ on, still, color }: Art) {
  const [phase, setPhase] = React.useState(0)
  useTicker(on && !still, 2400, () => setPhase((p) => (p + 1) % PHASES.length))
  const at = still ? 2 : phase
  const paging = at < 2
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      <div className="rounded-lg border border-border bg-background p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[0.7rem] text-muted-foreground">checkout-api</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[0.68rem] font-medium transition-colors duration-300 motion-reduce:transition-none",
              at === 0 ? "text-primary-foreground" : at === 1 ? "border border-border bg-muted text-foreground" : "bg-muted text-muted-foreground"
            )}
            style={at === 0 ? { backgroundColor: color } : undefined}
          >
            {PHASES[at].label}
          </span>
        </div>
        <p className="mt-2 text-sm font-medium">Error rate above 2% for 5 min</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="grid size-5 place-items-center rounded-full border border-border text-[0.6rem] font-semibold text-foreground">MO</span>
          <span>{PHASES[at].note}</span>
        </div>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5 text-xs">
        <span className="text-muted-foreground">Page on-call</span>
        <span className={cn("relative h-4 w-7 rounded-full transition-colors duration-300 motion-reduce:transition-none", paging ? "" : "bg-border")} style={paging ? { backgroundColor: color } : undefined}>
          <span
            className={cn("absolute top-0.5 size-3 rounded-full bg-background transition-transform duration-300 ease-out motion-reduce:transition-none", paging ? "translate-x-3.5" : "translate-x-0.5")}
          />
        </span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// A deploy log that types itself out.

const LOG = [
  "$ tideline deploy checkout-api@4f2a91c",
  "> image built in 38 s",
  "> canary 5%   errors 0.02%",
  "> canary 25%  p95 191 ms",
  "> promoted to 100% in 3 regions",
  "ok deploy healthy, watching for 30 min",
]
const LOG_LENGTH = LOG.reduce((n, line) => n + line.length, 0)

function DeployArt({ on, still, color }: Art) {
  const [typed, setTyped] = React.useState(0)
  // Two characters a tick; the finished log holds for a while, then starts again.
  useTicker(on && !still, 28, () => setTyped((n) => (n >= LOG_LENGTH + 110 ? 0 : n + 2)))
  const count = still ? LOG_LENGTH : Math.min(typed, LOG_LENGTH)
  let left = count
  let caretLine = -1
  return (
    <div className="h-full overflow-hidden rounded-lg border border-border bg-background p-3.5 font-mono text-[0.7rem] leading-relaxed sm:text-xs">
      {LOG.map((line, i) => {
        const part = line.slice(0, Math.max(0, left))
        const done = left >= line.length
        if (!done && caretLine < 0) caretLine = i
        left -= line.length
        const last = i === LOG.length - 1
        return (
          <p key={line} className={cn("min-h-[1.6em] whitespace-pre", i === 0 ? "text-foreground" : "text-muted-foreground", last && done && "text-foreground")}>
            {last && part ? (
              <>
                <span className="mr-1 inline-block size-1.5 rounded-full align-middle" style={{ backgroundColor: color }} />
                {part.slice(3)}
              </>
            ) : (
              part
            )}
            {caretLine === i && !still ? <span className="ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[0.15em] bg-foreground motion-safe:animate-pulse" /> : null}
          </p>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Regions on a dotted map, each pulsing in turn.

const LAND = [
  "..........................................",
  "...#######.........####.....########......",
  "..##########......######..############....",
  ".############.....#####.###############...",
  "..############.....##..################...",
  "....#########.........#################...",
  ".....######..........######.###########...",
  "......####...........#######..#####.##....",
  ".......###...........######....###........",
  "........####..........#####.....#...###...",
  "........######........####.........#####..",
  ".........####..........##...........###...",
  ".........###..............................",
  "..........#...............................",
]
const REGIONS = [
  { name: "us-west", c: 4, r: 4, lag: "41 ms" },
  { name: "us-east", c: 11, r: 4, lag: "22 ms" },
  { name: "sa-east", c: 11, r: 10, lag: "64 ms" },
  { name: "eu-west", c: 20, r: 3, lag: "18 ms" },
  { name: "ap-south", c: 30, r: 7, lag: "57 ms" },
  { name: "ap-southeast", c: 37, r: 10, lag: "49 ms" },
]

function MapArt({ on, still, color }: Art) {
  const [at, setAt] = React.useState(3)
  useTicker(on && !still, 1800, () => setAt((n) => (n + 1) % REGIONS.length))
  const region = REGIONS[at]
  return (
    <div className="relative h-full min-h-32">
      <svg viewBox="0 0 294 98" className="absolute inset-0 size-full">
        {LAND.flatMap((row, r) =>
          [...row].map((cell, c) =>
            cell === "#" ? <circle key={`${r}-${c}`} cx={c * 7 + 3.5} cy={r * 7 + 3.5} r={1.35} style={{ fill: "var(--muted-foreground)", fillOpacity: 0.45 }} /> : null
          )
        )}
        {REGIONS.map((spot, i) => {
          const live = i === at
          return (
            <g key={spot.name}>
              {live ? (
                <circle
                  cx={spot.c * 7 + 3.5}
                  cy={spot.r * 7 + 3.5}
                  r={5}
                  className="motion-safe:animate-ping"
                  style={{ fill: color, fillOpacity: 0.5, transformBox: "fill-box", transformOrigin: "center", animationPlayState: on ? "running" : "paused" }}
                />
              ) : null}
              <circle cx={spot.c * 7 + 3.5} cy={spot.r * 7 + 3.5} r={live ? 3 : 2.2} style={{ fill: live ? color : "var(--foreground)", fillOpacity: live ? 1 : 0.55 }} />
            </g>
          )
        })}
      </svg>
      <p className="absolute bottom-0 left-0 flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1 font-mono text-[0.68rem]">
        <span className="text-foreground">{region.name}</span>
        <span className="text-muted-foreground">ingest lag {region.lag}</span>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Who is on call, and how much of the shift is left.

const ROTA = [
  { initials: "MO", name: "Maya Okafor", role: "Primary until 09:00" },
  { initials: "JW", name: "Jonas Whitfield", role: "Secondary" },
  { initials: "PR", name: "Priya Raman", role: "Next shift" },
]

function OnCallArt({ on, still, color }: Art) {
  const [run, setRun] = React.useState(false)
  React.useEffect(() => {
    if (on || still) setRun(true)
  }, [on, still])
  return (
    <div className="flex h-full flex-col justify-center gap-2.5">
      {ROTA.map((person, i) => (
        <div key={person.name} className={cn("flex items-center gap-2.5 text-xs", i ? "text-muted-foreground" : "text-foreground")}>
          <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border border-border bg-background text-[0.6rem] font-semibold text-foreground")} style={i === 0 ? { boxShadow: `0 0 0 2px var(--card), 0 0 0 3.5px ${color}` } : undefined}>
            {person.initials}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium">{person.name}</span>
          <span className="shrink-0">{person.role}</span>
        </div>
      ))}
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full transition-[width] duration-[9000ms] ease-linear motion-reduce:transition-none"
          style={{ width: run ? "78%" : "34%", backgroundColor: color }}
        />
      </div>
      <p className="font-mono text-[0.65rem] text-muted-foreground">Handoff to Jonas in 2 h 10 min</p>
    </div>
  )
}

// ---------------------------------------------------------------------------

const CELLS: { title: string; text: string; span: string; Art: (props: Art) => React.ReactElement }[] = [
  { title: "Latency that explains itself", text: "p95 for every endpoint, with the deploy that moved it marked on the line.", span: "md:col-span-2", Art: LatencyArt },
  { title: "Alerts with an owner", text: "Every page names who is on it and what changed in the last hour.", span: "", Art: AlertArt },
  { title: "Traces down to the query", text: "Follow one slow checkout from the edge to the row it waited on.", span: "md:row-span-2", Art: TraceArt },
  { title: "Deploys you can watch", text: "Canary, promote or roll back, with error rates read at every step.", span: "md:col-span-2", Art: DeployArt },
  { title: "Six regions, one view", text: "Your data stays in the region you choose. Lag is shown for each.", span: "", Art: MapArt },
  { title: "On-call without a spreadsheet", text: "Rotations, overrides and handoffs that sync to every calendar.", span: "", Art: OnCallArt },
]

function Cell({
  title,
  text,
  span,
  Art,
  radius,
  size,
  strength,
  color,
  illustrations,
  still,
}: (typeof CELLS)[number] & { radius: number; size: number; strength: number; color: string; illustrations: boolean; still: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const on = useInView(ref, { amount: 0.2 })
  const edge = Math.round(Math.min(1, Math.max(0, strength)) * 100)
  const warm = Math.round(Math.min(1, Math.max(0, strength)) * 12)
  return (
    <div ref={ref} data-cell="" className={cn("relative isolate bg-border p-px", span)} style={{ borderRadius: radius }}>
      {/* The spotlight on the border: only the 1px ring around the card shows it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none"
        style={{
          borderRadius: radius,
          opacity: "var(--on, 0)",
          background: `radial-gradient(${size / 2}px circle at var(--x, -999px) var(--y, -999px), color-mix(in oklab, ${color} ${edge}%, transparent), transparent 100%)`,
        }}
      />
      <article className="relative z-10 flex h-full flex-col overflow-hidden bg-card" style={{ borderRadius: Math.max(0, radius - 1) }}>
        {/* The same light, faint, on the surface. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none"
          style={{
            opacity: "var(--on, 0)",
            background: `radial-gradient(${size * 0.6}px circle at var(--x, -999px) var(--y, -999px), color-mix(in oklab, ${color} ${warm}%, transparent), transparent 100%)`,
          }}
        />
        {illustrations ? (
          <div aria-hidden="true" className="relative flex-1 px-5 pt-5 sm:px-6 sm:pt-6">
            <Art on={on} still={still} color={color} />
          </div>
        ) : null}
        <div className={cn("relative px-5 pb-5 sm:px-6 sm:pb-6", illustrations ? "pt-5" : "mt-auto pt-10")}>
          <h3 className="font-pack-heading text-base tracking-tight">{title}</h3>
          <p className="mt-1 max-w-[42ch] text-sm text-muted-foreground">{text}</p>
        </div>
      </article>
    </div>
  )
}

export function SpotlightBento({
  size = 420,
  strength = 0.6,
  color = "var(--primary)",
  illustrations = true,
  radius = 16,
  eyebrow = "Platform",
  heading = "One place to look when production breaks",
  lede = "Logs, traces, alerts, deploys and on-call share one timeline in Tideline, so the first person paged has the whole story in front of them.",
  className,
}: SpotlightBentoProps) {
  const grid = React.useRef<HTMLDivElement>(null)
  const still = useReducedMotion()

  // Each cell gets the pointer in its own coordinates, so one light seems to
  // pass over the whole grid. All reads first, then all writes.
  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = grid.current
    if (!el) return
    const cells = Array.from(el.querySelectorAll<HTMLElement>("[data-cell]"))
    const boxes = cells.map((cell) => cell.getBoundingClientRect())
    cells.forEach((cell, i) => {
      cell.style.setProperty("--x", `${(event.clientX - boxes[i].left).toFixed(1)}px`)
      cell.style.setProperty("--y", `${(event.clientY - boxes[i].top).toFixed(1)}px`)
    })
    el.style.setProperty("--on", "1")
  }
  const leave = () => grid.current?.style.setProperty("--on", "0")

  return (
    <section className={cn("bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28", className)}>
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          {eyebrow ? <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p> : null}
          <h2 className="mt-3 font-pack-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.02] tracking-[-0.035em] text-balance">{heading}</h2>
          {lede ? <p className="mt-4 max-w-[56ch] text-base text-muted-foreground text-pretty sm:text-lg">{lede}</p> : null}
        </div>
        <div
          ref={grid}
          onPointerMove={move}
          onPointerLeave={leave}
          className={cn("mt-12 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-3", illustrations ? "md:auto-rows-[minmax(17rem,auto)]" : "md:auto-rows-[minmax(10rem,auto)]")}
        >
          {CELLS.map((cell) => (
            <Cell key={cell.title} {...cell} radius={radius} size={size} strength={strength} color={color} illustrations={illustrations} still={still} />
          ))}
        </div>
      </div>
    </section>
  )
}
