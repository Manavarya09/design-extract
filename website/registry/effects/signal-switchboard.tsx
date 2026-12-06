"use client"

// designlang effects: Signal switchboard.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A hub in the middle with every connected tool around it on a wire. Streaks
// of light travel each wire both ways: one colour going in, another coming
// back. Pointing at a tool, or tabbing to it, lights its wire and says what
// moves each way. Left alone, the board tours its tools by itself. In a
// narrow space it becomes a hub on a spine with the tools in rows.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useInView, useReducedMotion } from "./lib/fx"

export type SwitchboardNode = {
  /** The tool's name, shown under its tile. */
  label: string
  /** Which side of the hub it sits on. */
  side?: "top" | "right" | "bottom" | "left"
  /** live: solid wire, quick streaks. beta: dotted, slower. soon: dashed, nothing moves. */
  state?: "live" | "beta" | "soon"
  /** Your own mark for the tile. Without one, a small drawn glyph is used. */
  icon?: React.ReactNode
  /** Makes the tile a link. Without it the tile is a button that pins the tool. */
  href?: string
  /** What this tool sends to the hub. */
  sends?: string
  /** What the hub sends back. */
  returns?: string
}

const GLYPHS: React.ReactNode[] = [
  <path key="0" d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />,
  <path key="1" d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.5 7.5l8.5 6 8.5-6" />,
  <path key="2" d="M7 3h3l1.5 4.5-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2L21 14v3a3 3 0 0 1-3 3A15 15 0 0 1 4 6a3 3 0 0 1 3-3z" />,
  <path key="3" d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  <path key="4" d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h6M9 16h3" />,
  <path key="5" d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9" />,
  <path key="6" d="M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4" />,
  <path key="7" d="M4 5h9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H9l-3 2.5V13H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM18 10h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-1v2l-2.5-2H13" />,
  <path key="8" d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3.5 2" />,
  <path key="9" d="M4.5 5.5h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM2.5 10h19M6 15h4" />,
  <path key="10" d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />,
  <path key="11" d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.800-1.2-8-4.500-8-9V6zM9 12l2.200 2.200L15.500 10" />,
]

function Glyph({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[58%]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {GLYPHS[index % GLYPHS.length]}
    </svg>
  )
}

const DEFAULT_NODES: SwitchboardNode[] = [
  { label: "Text messages", side: "top", state: "live", sends: "Replies and confirmations from patients", returns: "Reminders the day before a visit" },
  { label: "Email", side: "top", state: "live", sends: "Booking requests from your inbox", returns: "Confirmations and receipts" },
  { label: "Phone line", side: "top", state: "beta", sends: "Missed calls, as call-back tasks", returns: "A text with a link to book" },
  { label: "Patient records", side: "left", state: "live", sends: "Names, contact details, visit history", returns: "Each attended visit, with its notes" },
  { label: "Intake forms", side: "left", state: "live", sends: "Answers filled in before the visit", returns: "The right form for each visit type" },
  { label: "Lab results", side: "left", state: "soon", sends: "A note when results are ready", returns: "A follow-up slot to offer" },
  { label: "Staff calendar", side: "right", state: "live", sends: "Working hours and time off", returns: "Booked visits, kept in step" },
  { label: "Team chat", side: "right", state: "beta", sends: "Swap requests from the team", returns: "A message when the day changes" },
  { label: "Rota", side: "right", state: "live", sends: "Who is in, and in which room", returns: "Gaps that need cover" },
  { label: "Card payments", side: "bottom", state: "live", sends: "Deposits and paid invoices", returns: "The amount due for each visit" },
  { label: "Invoices", side: "bottom", state: "live", sends: "Invoice numbers and status", returns: "Line items for every visit" },
  { label: "Insurer claims", side: "bottom", state: "soon", sends: "Claim decisions", returns: "Visit codes, ready to submit" },
]

const SIDES = ["top", "left", "right", "bottom"] as const
type Side = (typeof SIDES)[number]

export type SignalSwitchboardProps = {
  /** The tools around the hub. */
  nodes?: SwitchboardNode[]
  /** What sits in the hub: your logo or mark. A drawn mark by default. */
  hub?: React.ReactNode
  /** A heading for each side. An empty string leaves one out. */
  groups?: Partial<Record<Side, string>>
  /** How fast the streaks travel. 1 is a calm default. */
  speed?: number
  /** Seconds the board spends on each tool when nobody is pointing. 0 turns the tour off. */
  tour?: number
  /** How much the wires bend, from 0 (straight) to 1. */
  bend?: number
  /** Length of a streak, as a share of its wire. */
  streak?: number
  /** Colour of what travels into the hub. Any CSS colour. */
  inColor?: string
  /** Colour of what travels back out. */
  outColor?: string
  /** Show the line underneath that says what moves each way. */
  caption?: boolean
  /** Words for the caption. */
  labels?: { into?: string; back?: string; hint?: string; live?: string; beta?: string; soon?: string }
  className?: string
}

const W = 1200
const H = 700
const CX = W / 2
const CY = H / 2
const HUB = 72
const T = 68

const spread = (n: number, from: number, to: number) =>
  n === 1 ? [(from + to) / 2] : Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1))

type Placed = { node: SwitchboardNode; index: number; x: number; y: number; d: string }

// Where each tile sits and the wire from its edge into the hub.
function place(nodes: SwitchboardNode[], bend: number): Placed[] {
  const b = clamp(bend, 0, 1)
  const out: Placed[] = []
  const on = (side: Side) => nodes.map((node, index) => ({ node, index })).filter((n) => (n.node.side || "top") === side)
  on("top").forEach(({ node, index }, i, all) => {
    const x = spread(all.length, 310, 890)[i]
    const y = 104
    out.push({ node, index, x, y, d: `M${x},${y + T / 2} C${x},${y + T / 2 + 130 * b} ${CX},${CY - HUB - 120 * b} ${CX},${CY - HUB}` })
  })
  on("bottom").forEach(({ node, index }, i, all) => {
    const x = spread(all.length, 310, 890)[i]
    const y = H - 122
    out.push({ node, index, x, y, d: `M${x},${y - T / 2} C${x},${y - T / 2 - 130 * b} ${CX},${CY + HUB + 120 * b} ${CX},${CY + HUB}` })
  })
  on("left").forEach(({ node, index }, i, all) => {
    const x = 118
    const y = spread(all.length, 190, H - 190)[i]
    out.push({ node, index, x, y, d: `M${x + T / 2},${y} C${x + T / 2 + 230 * b},${y} ${CX - HUB - 220 * b},${CY} ${CX - HUB},${CY}` })
  })
  on("right").forEach(({ node, index }, i, all) => {
    const x = W - 118
    const y = spread(all.length, 190, H - 190)[i]
    out.push({ node, index, x, y, d: `M${x - T / 2},${y} C${x - T / 2 - 230 * b},${y} ${CX + HUB + 220 * b},${CY} ${CX + HUB},${CY}` })
  })
  return out
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const period = (state: SwitchboardNode["state"]) => (state === "beta" ? 6.4 : 4.2)
const lead = (index: number, state: SwitchboardNode["state"]) => (index * 1.37) % period(state)

// One streak: a soft wide line under a bright narrow one, cut to a short dash
// that the frame loop slides along the wire.
function Streak({ d, color, dir, index, state, len }: { d: string; color: string; dir: "in" | "out"; index: number; state: SwitchboardNode["state"]; len: number }) {
  const shared = {
    d,
    pathLength: 1,
    fill: "none",
    strokeLinecap: "round" as const,
    strokeDasharray: `${len} 3`,
    vectorEffect: "non-scaling-stroke" as const,
    style: { stroke: color },
  }
  // Where it rests before the loop starts, and for good with reduced motion.
  const rest = dir === "in" ? 0.2 + (index % 3) * 0.07 : 0.62 - (index % 3) * 0.07
  return (
    <g data-streak={dir} data-index={index} data-period={period(state)} data-lead={lead(index, state) + (dir === "out" ? period(state) / 2 : 0)}>
      <path {...shared} strokeWidth={9} strokeOpacity={0.22} strokeDashoffset={-rest} />
      <path {...shared} strokeWidth={2.6} strokeDashoffset={-rest} />
    </g>
  )
}

const tileBase =
  "grid place-items-center border bg-card text-foreground transition-[border-color,box-shadow,opacity,transform] duration-300 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const tileLit =
  "border-[color-mix(in_oklab,var(--primary)_80%,var(--foreground))] shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_70%,transparent),0_0_28px_-2px_color-mix(in_oklab,var(--primary)_75%,transparent)]"

export function SignalSwitchboard({
  nodes = DEFAULT_NODES,
  hub,
  groups,
  speed = 1,
  tour = 2.6,
  bend = 0.7,
  streak = 0.16,
  inColor = "var(--primary)",
  outColor = "var(--ring)",
  caption = true,
  labels,
  className,
}: SignalSwitchboardProps) {
  const root = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(root)
  const names = { top: "Messages", left: "Records", right: "Team", bottom: "Payments", ...groups }
  const words = { into: "Goes in", back: "Comes back", hint: "Point at a tool to see what moves each way.", live: "Live", beta: "Beta", soon: "Coming", ...labels }
  const placed = React.useMemo(() => place(nodes, bend), [nodes, bend])
  const len = clamp(streak, 0.02, 0.6)

  // Which tool is lit: pointed at or focused first, then pinned, then the tour.
  const [held, setHeld] = React.useState<number | null>(null)
  const [pinned, setPinned] = React.useState<number | null>(null)
  const [stop, setStop] = React.useState<number | null>(null)
  const busy = held !== null || pinned !== null
  React.useEffect(() => {
    if (reduced || busy || !inView || tour <= 0) {
      setStop(null)
      return
    }
    const order = nodes.map((n, i) => (n.state === "soon" ? -1 : i)).filter((i) => i >= 0)
    if (!order.length) return
    let at = 0
    setStop(order[0])
    const timer = window.setInterval(() => {
      at = (at + 5) % order.length
      setStop(order[at])
    }, tour * 1000)
    return () => window.clearInterval(timer)
  }, [reduced, busy, inView, tour, nodes])
  const lit = held ?? pinned ?? stop
  const focus = lit !== null && nodes[lit] ? nodes[lit] : null

  // Slide every streak along its wire, and send two rings out from the hub.
  useFrame(
    root,
    (time) => {
      const el = root.current
      if (!el) return
      const t = time * Math.max(speed, 0.05)
      el.querySelectorAll<SVGGElement>("[data-streak]").forEach((g) => {
        const dur = Number(g.dataset.period)
        const phase = ((t + Number(g.dataset.lead)) / dur) % 1
        const e = ease(phase)
        // The dash starts before the wire and ends past it, so it slides in and out.
        const start = g.dataset.streak === "in" ? e * (1 + len) - len : 1 - e * (1 + len)
        const fade = Math.min(1, phase * 5, (1 - phase) * 5)
        g.style.opacity = fade.toFixed(3)
        for (const path of Array.from(g.children)) path.setAttribute("stroke-dashoffset", (-start).toFixed(4))
      })
      el.querySelectorAll<SVGCircleElement>("[data-ping]").forEach((ring, i) => {
        const phase = (t / 3.6 + i * 0.5) % 1
        ring.setAttribute("r", (HUB + phase * 74).toFixed(1))
        ring.style.opacity = ((1 - phase) * 0.5).toFixed(3)
      })
    },
    !reduced
  )

  const handlers = (index: number) => ({
    onPointerEnter: () => setHeld(index),
    onPointerLeave: () => setHeld((now) => (now === index ? null : now)),
    onFocus: () => setHeld(index),
    onBlur: () => setHeld((now) => (now === index ? null : now)),
  })

  const tile = (node: SwitchboardNode, index: number, shape: string, style?: React.CSSProperties) => {
    const state = node.state || "live"
    const name = `${node.label}: ${words[state]}.${node.sends ? ` ${words.into}: ${node.sends}.` : ""}${node.returns ? ` ${words.back}: ${node.returns}.` : ""}`
    const classes = cn(
      tileBase,
      shape,
      state === "soon" ? "border-dashed border-input bg-transparent text-muted-foreground" : "border-input shadow-[0_10px_30px_-18px_color-mix(in_oklab,var(--foreground)_60%,transparent)]",
      lit === index && tileLit,
      lit !== null && lit !== index && busy && "opacity-50"
    )
    const mark = node.icon ?? <Glyph index={index} />
    return node.href ? (
      <a href={node.href} aria-label={name} className={classes} style={style} {...handlers(index)}>
        {mark}
      </a>
    ) : (
      <button type="button" aria-label={name} aria-pressed={pinned === index} className={classes} style={style} onClick={() => setPinned((now) => (now === index ? null : index))} {...handlers(index)}>
        {mark}
      </button>
    )
  }

  const hubMark = hub ?? (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[52%]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M3.5 9.500c2.800 0 2.800-2.200 5.700-2.200s2.800 2.200 5.600 2.200 2.900-2.200 5.700-2.200M3.500 15.500c2.800 0 2.800-2.200 5.700-2.200s2.800 2.200 5.600 2.200 2.900-2.200 5.700-2.200" />
    </svg>
  )
  const hubDisc = (size: string) => (
    <span
      aria-hidden="true"
      className={cn("grid place-items-center rounded-full p-[3px] shadow-[0_0_60px_-6px_color-mix(in_oklab,var(--primary)_80%,transparent)]", size)}
      style={{ background: `conic-gradient(from 200deg, ${inColor}, ${outColor}, ${inColor})` }}
    >
      <span className="grid size-full place-items-center rounded-full bg-card text-foreground">{hubMark}</span>
    </span>
  )

  const pct = (value: number, of: number) => `${((value / of) * 100).toFixed(3)}%`

  return (
    <figure ref={root} className={cn("@container m-0 w-full text-foreground", className)}>
      {/* Wide: the hub in the middle, tools on all four sides. */}
      <div className="relative hidden aspect-[12/7] w-full @2xl:block">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
          <circle cx={CX} cy={CY} r={HUB + 150} style={{ fill: inColor }} fillOpacity={0.05} />
          <circle cx={CX} cy={CY} r={HUB + 70} style={{ fill: inColor }} fillOpacity={0.07} />
          {[0, 1].map((i) => (
            <circle key={i} data-ping cx={CX} cy={CY} r={HUB + 20 + i * 36} fill="none" strokeWidth={1.5} style={{ stroke: i ? outColor : inColor, opacity: 0.3 }} />
          ))}
          {placed.map(({ node, index, d }) => {
            const state = node.state || "live"
            const on = lit === index
            const dim = lit !== null && !on
            return (
              <g key={index} className="transition-opacity duration-500 motion-reduce:transition-none" style={{ opacity: dim ? (busy ? 0.22 : 0.6) : 1 }}>
                <path
                  d={d}
                  fill="none"
                  strokeLinecap="round"
                  strokeWidth={on ? 2.6 : 1.6}
                  strokeDasharray={state === "beta" ? "2 6" : state === "soon" ? "7 8" : undefined}
                  className="transition-[stroke-opacity,stroke-width] duration-500 motion-reduce:transition-none"
                  style={{ stroke: state === "soon" ? "var(--muted-foreground)" : `color-mix(in oklab, ${inColor} 60%, var(--input))` }}
                  strokeOpacity={on ? 1 : state === "soon" ? 0.45 : 0.7}
                />
                {state === "soon" ? null : (
                  <>
                    <Streak d={d} color={inColor} dir="in" index={index} state={state} len={len} />
                    <Streak d={d} color={outColor} dir="out" index={index} state={state} len={len} />
                  </>
                )}
              </g>
            )
          })}
        </svg>
        {SIDES.map((side) =>
          names[side] && placed.some((p) => (p.node.side || "top") === side) ? (
            <span
              key={side}
              className="absolute -translate-x-1/2 whitespace-nowrap text-[max(11px,1.15cqw)] font-medium text-muted-foreground"
              style={
                side === "top" ? { left: "50%", top: "0%" }
                : side === "bottom" ? { left: "50%", bottom: "0%" }
                : side === "left" ? { left: pct(118, W), top: pct(86, H) }
                : { left: pct(W - 118, W), top: pct(86, H) }
              }
            >
              {names[side]}
            </span>
          ) : null
        )}
        {placed.map(({ node, index, x, y }) => (
          <div key={index} className="absolute size-[5.7cqw] -translate-x-1/2 -translate-y-1/2" style={{ left: pct(x, W), top: pct(y, H) }}>
            {tile(node, index, "size-full rounded-[28%]")}
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[max(11px,1.1cqw)] transition-colors duration-300 motion-reduce:transition-none",
                (node.side || "top") === "top" ? "bottom-full mb-[0.5cqw]" : "top-full mt-[0.5cqw]",
                lit === index ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {node.label}
            </span>
          </div>
        ))}
        <div className="absolute left-1/2 top-1/2 size-[12cqw] -translate-x-1/2 -translate-y-1/2">{hubDisc("size-full")}</div>
      </div>

      {/* Narrow: the hub on top, one spine down, each side a row of tools on it. */}
      <div className="relative isolate pb-2 @2xl:hidden">
        <svg viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true" className="absolute left-1/2 top-10 -z-10 h-[calc(100%-5rem)] w-4 -translate-x-1/2 overflow-visible">
          <path d="M1,0 L1,100" fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" style={{ stroke: `color-mix(in oklab, ${inColor} 60%, var(--input))` }} />
          <Streak d="M1,100 L1,0" color={inColor} dir="in" index={0} state="live" len={len} />
          <Streak d="M1,100 L1,0" color={outColor} dir="out" index={2} state="live" len={len} />
        </svg>
        <div className="grid justify-center">{hubDisc("size-24")}</div>
        {SIDES.map((side) => {
          const row = nodes.map((node, index) => ({ node, index })).filter((n) => (n.node.side || "top") === side)
          if (!row.length) return null
          return (
            <div key={side} className="mt-6 rounded-card border border-border bg-background px-3 pb-4 pt-3">
              {names[side] ? <p className="text-center text-xs font-medium text-muted-foreground">{names[side]}</p> : null}
              <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4">
                {row.map(({ node, index }) => (
                  <li key={index} className="grid justify-items-center gap-1.5 text-center">
                    {tile(node, index, "size-14 rounded-2xl")}
                    <span aria-hidden="true" className={cn("text-[11px] leading-tight", lit === index ? "text-foreground" : "text-muted-foreground")}>
                      {node.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      {caption ? (
        <figcaption className="mt-5 grid min-h-28 content-start gap-x-8 gap-y-2 border-t border-border pt-4 text-sm @2xl:min-h-16 @2xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]">
          {focus ? (
            <>
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {focus.label}
                <span className="rounded-full border border-input px-2 py-0.5 text-xs font-normal text-muted-foreground">{words[focus.state || "live"]}</span>
              </p>
              <p className="text-muted-foreground">
                <span aria-hidden="true" className="mr-2 inline-block size-2.5 rounded-full" style={{ background: inColor }} />
                <span className="text-foreground">{words.into}:</span> {focus.sends || "—"}
              </p>
              <p className="text-muted-foreground">
                <span aria-hidden="true" className="mr-2 inline-block size-2.5 rounded-full" style={{ background: outColor }} />
                <span className="text-foreground">{words.back}:</span> {focus.returns || "—"}
              </p>
            </>
          ) : (
            <>
              <p className="text-muted-foreground @2xl:col-span-2">{words.hint}</p>
              <p className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground @2xl:justify-end">
                <span>
                  <span aria-hidden="true" className="mr-2 inline-block size-2.5 rounded-full" style={{ background: inColor }} />
                  {words.into}
                </span>
                <span>
                  <span aria-hidden="true" className="mr-2 inline-block size-2.5 rounded-full" style={{ background: outColor }} />
                  {words.back}
                </span>
              </p>
            </>
          )}
        </figcaption>
      ) : null}
    </figure>
  )
}
