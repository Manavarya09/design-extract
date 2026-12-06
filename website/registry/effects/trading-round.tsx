"use client"

// Written for this library by the designlang author; no third-party code.
// designlang effects: Trading round. Reworked from one of our own sites.
// A short game you can play in a page: a made-up cash balance, four made-up
// companies, and a feed of news and rumours. Some rumours are confirmed later
// and some are denied. Buying pushes a price up and selling pushes it down,
// each company has a small ink chart that grows as the clock runs, and when
// the time is up you get your result and what you did with each story.
// The whole round is worked out from `seed`, so the same seed is the same round.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, seeded, useFrame, useReducedMotion } from "./lib/fx"

const TICK = 0.5 // seconds between price changes
const STEP = 4 // with reduced motion a chart redraws once every this many price changes
const PUSH = 0.65 // how far one order moves a price, against the company's depth
const FADE = Math.pow(0.5, 1 / 4) // that push halves every two seconds

const useIsoEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

const COMPANIES = [
  { code: "LNROW", name: "Lanternrow Bakeries", open: 42, depth: 62000 },
  { code: "PBLIN", name: "Pebbleline Ferries", open: 61, depth: 80000 },
  { code: "MRWCK", name: "Moorwick Wind", open: 18.5, depth: 34000 },
  { code: "THMBL", name: "Thimblewick Repairs", open: 27, depth: 50000 },
]

type Arc = { co: number; text: string; move: number; then?: string; thenMove?: number }

// Plain news: it is true and the price follows it.
const NEWS: Arc[] = [
  { co: 0, text: "Lanternrow will open 40 shops in railway stations", move: 0.14 },
  { co: 0, text: "Lanternrow's profit falls as butter costs rise 28%", move: -0.12 },
  { co: 1, text: "Storms close Pebbleline's northern crossing for a week", move: -0.11 },
  { co: 1, text: "Pebbleline's summer bookings are up 22% on last year", move: 0.1 },
  { co: 2, text: "Moorwick wins approval for 60 turbines off the east coast", move: 0.18 },
  { co: 2, text: "A gearbox fault takes a third of Moorwick's turbines offline", move: -0.13 },
  { co: 3, text: "Thimblewick signs a repair deal with three phone makers", move: 0.15 },
]
// Rumours that turn out to be true: the price moves a little, then further.
const TRUE_RUMOURS: Arc[] = [
  { co: 1, text: "Talk that Pebbleline has won the island mail contract", move: 0.06, then: "Pebbleline confirms it has the island mail contract", thenMove: 0.09 },
  { co: 3, text: "Talk that Thimblewick will close its northern workshops", move: -0.06, then: "Thimblewick confirms it will close nine workshops", thenMove: -0.08 },
  { co: 0, text: "Talk that a supermarket will stock Lanternrow bread", move: 0.05, then: "Lanternrow confirms a bread deal with a supermarket", thenMove: 0.08 },
]
// Rumours that are denied: the price moves, then goes back.
const FALSE_RUMOURS: Arc[] = [
  { co: 0, text: "Talk that Lanternrow's flour supplier has stopped deliveries", move: -0.08, then: "Lanternrow says its flour deliveries are running as normal" },
  { co: 2, text: "Talk that Moorwick's seabed lease is under review", move: -0.09, then: "The planning office says Moorwick's lease is not under review" },
  { co: 3, text: "Talk that a larger rival wants to buy Thimblewick", move: 0.09, then: "The rival says it has made no offer for Thimblewick" },
  { co: 1, text: "Talk that Pebbleline's newest ferry has failed its inspection", move: -0.07, then: "The harbour board says Pebbleline's new ferry passed" },
]

type Tag = "News" | "Rumour" | "Confirmed" | "Denied"
type Story = { at: number; co: number; tag: Tag; text: string; move: number; arc: number }
type Round = { ticks: number; span: number; stories: Story[]; base: number[][]; /** How many prices are drawn from before the round starts. */ pre: number }

/** Everything that does not depend on the player: which stories land when, and each price without their orders. */
function makeRound(seed: number, seconds: number): Round {
  const ticks = Math.max(20, Math.round(seconds / TICK))
  const pre = Math.max(12, Math.round(ticks * 0.45))
  const random = seeded(Math.round(seed) * 977 + 11)
  const shuffle = <T,>(list: T[]) => {
    const out = list.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  const arcs = shuffle([...shuffle(FALSE_RUMOURS).slice(0, 2), ...shuffle(TRUE_RUMOURS).slice(0, 1), ...shuffle(NEWS).slice(0, 3)])
  const span = Math.max(2, Math.round(ticks * 0.07))
  const stories: Story[] = []
  arcs.forEach((arc, i) => {
    const at = Math.round(ticks * (0.05 + i * 0.135 + random() * 0.03))
    if (!arc.then) {
      stories.push({ at, co: arc.co, tag: "News", text: arc.text, move: arc.move, arc: i })
      return
    }
    const real = arc.thenMove !== undefined
    stories.push({ at, co: arc.co, tag: "Rumour", text: arc.text, move: arc.move, arc: i })
    stories.push({ at: at + Math.round(ticks * 0.17), co: arc.co, tag: real ? "Confirmed" : "Denied", text: arc.then, move: real ? (arc.thenMove as number) : 1 / (1 + arc.move) - 1, arc: i })
  })
  stories.sort((a, b) => a.at - b.at)
  // No two stories land on the same price change.
  for (let i = 1; i < stories.length; i++) if (stories[i].at <= stories[i - 1].at) stories[i].at = stories[i - 1].at + 1

  const base = COMPANIES.map((company, co) => {
    const walk = [1]
    for (let k = 1; k <= pre; k++) walk.push(walk[k - 1] * (1 + (random() - 0.5) * 0.016))
    const prices = walk.map((w) => (company.open * w) / walk[pre])
    let value = company.open
    for (let t = 1; t <= ticks; t++) {
      for (const story of stories) if (story.co === co && t > story.at && t <= story.at + span) value *= Math.pow(1 + story.move, 1 / span)
      prices.push(value * (1 + (random() - 0.5) * 0.012))
    }
    return prices
  })
  return { ticks, span, stories, base, pre }
}

type Trade = { t: number; co: number; side: 1 | -1; cash: number; units: number }
type Sim = {
  phase: "ready" | "live" | "done"
  t: number
  push: number[]
  px: number[][]
  shares: number[]
  cash: number
  worth: number[]
  trades: Trade[]
  /** The last thing worth telling a screen reader. */
  say: string
}

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`
const price = (n: number) => `$${n.toFixed(2)}`
const percent = (n: number) => `${Math.abs(n) < 0.0005 ? "" : n > 0 ? "+" : "−"}${Math.abs(n * 100).toFixed(1)}%`
const direction = (n: number) => (Math.abs(n) < 0.0005 ? "level" : n > 0 ? "up" : "down")
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`
const last = (list: number[]) => list[list.length - 1]
const total = (sim: Pick<Sim, "cash" | "shares" | "px">) => sim.cash + sim.shares.reduce((sum, held, co) => sum + held * last(sim.px[co]), 0)

function fresh(round: Round, cash: number, phase: Sim["phase"]): Sim {
  return {
    phase,
    t: 0,
    push: COMPANIES.map(() => 0),
    px: round.base.map((prices) => prices.slice(0, round.pre + 1)),
    shares: COMPANIES.map(() => 0),
    cash,
    worth: [cash],
    trades: [],
    say: phase === "live" ? `The round has started. You have ${money(cash)}.` : "",
  }
}

function tick(sim: Sim, round: Round, cash: number): Sim {
  if (sim.phase !== "live") return sim
  const t = sim.t + 1
  const push = sim.push.map((p) => p * FADE)
  const px = sim.px.map((prices, co) => [...prices, round.base[co][round.pre + t] * (1 + push[co])])
  const next = { ...sim, t, push, px }
  const now = total(next)
  next.worth = [...sim.worth, now]
  const left = (round.ticks - t) * TICK
  const story = round.stories.find((s) => s.at === t)
  if (t >= round.ticks) {
    next.phase = "done"
    next.say = `Time. You finished on ${money(now)}, ${direction(now / cash - 1)} ${percent(now / cash - 1)}.`
  } else if (story) next.say = `${story.tag}: ${story.text}.`
  else if (left % 15 === 0 || left === 5) next.say = `${left} seconds left. You have ${money(now)}, ${direction(now / cash - 1)} ${percent(now / cash - 1)}.`
  return next
}

function order(sim: Sim, round: Round, co: number, side: 1 | -1, lot: number): Sim {
  if (sim.phase !== "live") return sim
  const company = COMPANIES[co]
  const before = last(sim.px[co])
  const held = sim.shares[co] * before
  // Buy a lot, or what the cash allows. Sell a lot, or everything if only crumbs would be left.
  const amount = side === 1 ? Math.min(lot, sim.cash) : held - lot < lot * 0.05 ? held : lot
  if (amount < 1) return { ...sim, say: side === 1 ? "No cash left to buy with." : `You hold no ${company.name} to sell.` }
  const push = sim.push.slice()
  push[co] += side * PUSH * (amount / company.depth)
  // The order is filled at the price it has just moved to, so trading in circles costs money.
  const filled = round.base[co][round.pre + sim.t] * (1 + push[co])
  const units = side === 1 ? amount / filled : amount / before
  const moved = side === 1 ? amount : units * filled
  const shares = sim.shares.slice()
  shares[co] = side === 1 ? shares[co] + units : Math.max(0, shares[co] - units)
  if (shares[co] * filled < 0.5) shares[co] = 0
  const px = sim.px.map((prices, i) => (i === co ? [...prices.slice(0, -1), filled] : prices))
  const next = { ...sim, push, px, shares, cash: sim.cash + (side === 1 ? -moved : moved) }
  next.worth = [...sim.worth.slice(0, -1), total(next)]
  next.trades = [...sim.trades, { t: sim.t, co, side, cash: moved, units }]
  next.say = `${side === 1 ? "Bought" : "Sold"} ${money(moved)} of ${company.name} at ${price(filled)}. Cash ${money(next.cash)}.`
  return next
}

/** What to tell the player afterwards: at most three plain remarks about what they did. */
function review(sim: Sim, round: Round, cash: number) {
  const end = last(sim.worth)
  const market = COMPANIES.reduce((sum, company, co) => sum + last(round.base[co]) / company.open - 1, 0) / COMPANIES.length
  const result = COMPANIES.map((_, co) => sim.trades.filter((t) => t.co === co).reduce((sum, t) => sum - t.side * t.cash, 0) + sim.shares[co] * last(sim.px[co]))
  const notes: string[] = []
  // Whether they held any of a company just before a given moment.
  const holding = (co: number, at: number) => sim.trades.filter((t) => t.co === co && t.t < at).reduce((sum, t) => sum + t.side * t.units, 0) > 0.001
  for (const rumour of round.stories.filter((s) => s.tag === "Rumour")) {
    const answer = round.stories.find((s) => s.arc === rumour.arc && s.tag !== "Rumour")
    if (!answer || answer.tag !== "Denied") continue
    const name = COMPANIES[rumour.co].name
    const between = sim.trades.filter((t) => t.co === rumour.co && t.t >= rumour.at && t.t < answer.at)
    const heldBefore = holding(rumour.co, rumour.at)
    const wait = Math.round((answer.at - rumour.at) * TICK)
    if (between.length) notes.push(`You ${between[0].side === 1 ? "bought" : "sold"} ${name} on a rumour. It was denied ${wait} seconds later and the price went back.`)
    else if (heldBefore) notes.push(`You held ${name} through a rumour that was denied ${wait} seconds later.`)
  }
  const traded = COMPANIES.map((_, co) => co).filter((co) => sim.trades.some((t) => t.co === co)).sort((a, b) => result[b] - result[a])
  const best = traded[0]
  const worst = traded[traded.length - 1]
  if (best !== undefined && result[best] > 20) notes.push(`${COMPANIES[best].name} was your best trade: +${money(result[best])}.`)
  if (worst !== undefined && worst !== best && result[worst] < -20) notes.push(`${COMPANIES[worst].name} cost you ${money(-result[worst])}.`)
  const missed = round.stories
    .filter((s) => s.tag === "News" && s.move > 0.09 && !holding(s.co, s.at) && !sim.trades.some((t) => t.co === s.co && t.t >= s.at && t.t <= s.at + round.span * 2))
    .sort((a, b) => b.move - a.move)[0]
  if (missed) notes.push(`You let "${missed.text}" go by. ${COMPANIES[missed.co].name} rose about ${Math.round(missed.move * 100)}% after it.`)
  if (!sim.trades.length) notes.unshift("You made no trades. Your cash was safe, and it did not grow.")
  return { end, gain: end / cash - 1, market, notes: notes.slice(0, 3) }
}

// ---------------------------------------------------------------------------
// One ink chart. It grows to the right as values arrive; with reduced motion
// it is a stepped line that redraws once every few values.

type SketchProps = {
  data: number[]
  /** How many values the full width holds. */
  slots: number
  /** The value the dashed line marks. */
  level: number
  /** How many leading values are always drawn smooth (the time before the round). */
  pre: number
  stepped: boolean
  rough: number
  accent: string
  w: number
  h: number
  dot?: boolean
  /** Draw the whole line on from the left when it first appears. */
  sweep?: boolean
  /** Upright lines at these positions; dashed ones are rumours. */
  marks?: { k: number; dashed: boolean }[]
  /** Points on the line; filled ones are buys. */
  points?: { k: number; filled: boolean }[]
  className?: string
}

function Sketch({ data, slots, level, pre, stepped, rough, accent, w, h, dot = true, sweep = false, marks, points, className }: SketchProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const id = (name: string) => `fx-trading-round-${name}-${uid}`
  const box = React.useRef<HTMLDivElement>(null)
  const clip = React.useRef<SVGRectElement>(null)
  const pen = React.useRef<HTMLSpanElement>(null)
  const noise = React.useRef<SVGFETurbulenceElement>(null)

  const g = React.useMemo(() => {
    const kept = data.map((_, k) => !stepped || k <= pre || (k - pre) % STEP === 0)
    let low = level
    let high = level
    data.forEach((v, k) => {
      if (!kept[k]) return
      low = Math.min(low, v)
      high = Math.max(high, v)
    })
    const half = Math.max(high - low, level * 0.06) * 0.58
    const mid = (high + low) / 2
    const x = (k: number) => 3 + (k / Math.max(1, slots - 1)) * (w - 14)
    const y = (v: number) => 5 + (1 - (v - (mid - half)) / (half * 2)) * (h - 10)
    let line = ""
    let end = { x: x(0), y: y(data[0]) }
    data.forEach((v, k) => {
      if (!kept[k]) return
      end = { x: x(k), y: y(v) }
      const px = end.x.toFixed(1)
      const py = end.y.toFixed(1)
      line += !k ? `M${px} ${py}` : stepped && k > pre ? ` H${px} V${py}` : ` L${px} ${py}`
    })
    return { x, y, line, end, area: `${line} L${end.x.toFixed(1)} ${h + 4} L${x(0).toFixed(1)} ${h + 4}Z` }
  }, [data, slots, level, pre, stepped, w, h])

  const state = React.useRef({ cur: g.end, from: g.end, to: g.end, t0: -1, span: TICK, running: false, seen: -1, boil: -1 })

  const place = React.useCallback(
    (p: { x: number; y: number }) => {
      state.current.cur = p
      clip.current?.setAttribute("width", (p.x + 6).toFixed(1))
      if (pen.current) {
        pen.current.style.left = `${((p.x / w) * 100).toFixed(2)}%`
        pen.current.style.top = `${((p.y / h) * 100).toFixed(2)}%`
      }
    },
    [w, h]
  )

  // Runs after every render and before the paint: decide whether the new end
  // of the line is slid to, followed, or shown at once.
  useIsoEffect(() => {
    const a = state.current
    const first = a.seen < 0
    const grew = data.length === a.seen + 1
    a.seen = data.length
    if (!stepped && first && sweep) {
      a.from = { x: g.x(0) - 6, y: g.end.y }
      a.to = g.end
      a.span = 1.3
      a.t0 = -1
      a.running = true
      place(a.from)
    } else if (!stepped && grew) {
      a.from = a.cur
      a.to = g.end
      a.span = TICK
      a.t0 = -1
      a.running = true
      place(a.from)
    } else if (!stepped && a.running) {
      a.to = g.end
      place(a.cur)
    } else {
      a.running = false
      place(g.end)
    }
  })

  useFrame(
    box,
    (time) => {
      const a = state.current
      const beat = Math.floor(time * 6)
      if (beat !== a.boil) {
        a.boil = beat
        noise.current?.setAttribute("seed", String(2 + (beat % 6)))
      }
      if (!a.running) return
      if (a.t0 < 0) a.t0 = time
      const k = clamp((time - a.t0) / a.span)
      place({ x: lerp(a.from.x, a.to.x, k), y: lerp(a.from.y, a.to.y, k) })
      if (k >= 1) a.running = false
    },
    !stepped
  )

  const inked = rough > 0 ? `url(#${id("rough")})` : undefined
  return (
    <div ref={box} aria-hidden="true" className={cn("relative", className)}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="block size-full overflow-visible" fill="none">
        <defs>
          <filter id={id("rough")} filterUnits="userSpaceOnUse" x={-10} y={-10} width={w + 20} height={h + 24}>
            <feTurbulence ref={noise} type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" />
            <feDisplacementMap in="SourceGraphic" scale={rough} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id={id("clip")}>
            <rect ref={clip} x={-10} y={-10} width={(g.end.x + 6).toFixed(1)} height={h + 24} />
          </clipPath>
        </defs>
        <g filter={inked} strokeLinecap="round">
          <path d={`M2 ${g.y(level).toFixed(1)} H${w - 2}`} stroke="var(--input)" strokeWidth="1.4" strokeDasharray="1 7" />
          {marks?.map((mark) => (
            <path key={mark.k} d={`M${g.x(mark.k).toFixed(1)} 3 V${h - 3}`} stroke="var(--muted-foreground)" strokeWidth="1.4" strokeDasharray={mark.dashed ? "3 6" : undefined} opacity="0.7" />
          ))}
        </g>
        <g clipPath={stepped ? undefined : `url(#${id("clip")})`}>
          <g filter={inked}>
            <path d={g.area} fill={accent} opacity="0.3" />
            <path d={g.line} stroke="var(--foreground)" strokeWidth={h > 100 ? 3 : 2.2} strokeLinecap="round" strokeLinejoin="round" />
            {points?.map((point, i) => (
              <circle key={i} cx={g.x(point.k)} cy={g.y(data[Math.min(point.k, data.length - 1)])} r="5" fill={point.filled ? "var(--foreground)" : "var(--card)"} stroke="var(--foreground)" strokeWidth="2.2" />
            ))}
          </g>
        </g>
      </svg>
      {dot ? (
        <span
          ref={pen}
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card"
          style={{ left: `${((g.end.x / w) * 100).toFixed(2)}%`, top: `${((g.end.y / h) * 100).toFixed(2)}%`, background: accent, boxShadow: `0 0 10px color-mix(in oklab, ${accent} 70%, transparent)` }}
        />
      ) : null}
    </div>
  )
}

/** A rise or a fall, said three ways: an arrow, a sign and a word for screen readers. */
function Change({ value, className }: { value: number; className?: string }) {
  const way = direction(value)
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap tabular-nums", className)}>
      <svg viewBox="0 0 10 10" className="size-[0.62em] shrink-0" fill="currentColor" aria-hidden="true">
        <path d={way === "up" ? "M5 1 9.5 9h-9Z" : way === "down" ? "M5 9 .5 1h9Z" : "M1 4h8v2H1Z"} />
      </svg>
      <span className="sr-only">{way} </span>
      {percent(value)}
    </span>
  )
}

const TAGS: Record<Tag, string> = {
  News: "border border-input text-foreground",
  Rumour: "border border-dashed border-muted-foreground text-foreground",
  Confirmed: "border border-foreground bg-foreground text-background",
  Denied: "border border-foreground bg-foreground text-background",
}

export type TradingRoundProps = {
  /** Which round to play. The same number is always the same stories and prices. */
  seed?: number
  /** How long the round lasts, in seconds. */
  seconds?: number
  /** The made-up money you start with. One order is a tenth of it. */
  cash?: number
  /** Start the clock as soon as it appears, without waiting for the button. */
  autoStart?: boolean
  /** How far the ink of the charts strays from a clean line. 0 is clean. */
  roughness?: number
  /** Colour of the wash under each chart and of the dot at its end. Any CSS colour. */
  accent?: string
  /** A short name for the game, read to screen readers and shown at the top. */
  label?: string
  className?: string
}

export function TradingRound({
  seed = 1,
  seconds = 45,
  cash = 10000,
  autoStart = false,
  roughness = 2,
  accent = "var(--primary)",
  label = "Trading round",
  className,
}: TradingRoundProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const reduced = useReducedMotion()
  const round = React.useMemo(() => makeRound(seed, seconds), [seed, seconds])
  const lot = cash / 10
  const [sim, setSim] = React.useState<Sim>(() => fresh(round, cash, "ready"))
  const live = React.useRef(sim)
  live.current = sim
  const takeFocus = React.useRef(false)

  // A new seed, length or balance is a new round.
  const made = React.useRef({ round, cash })
  React.useEffect(() => {
    if (made.current.round === round && made.current.cash === cash) return
    made.current = { round, cash }
    setSim(fresh(round, cash, autoStart ? "live" : "ready"))
  }, [round, cash, autoStart])
  React.useEffect(() => {
    if (autoStart) setSim((s) => (s.phase === "ready" ? fresh(round, cash, "live") : s))
  }, [autoStart, round, cash])

  // The clock. It stops while the game is off screen or the tab is hidden,
  // so nobody loses time they could not see.
  const owed = React.useRef(0)
  useFrame(
    root,
    (_, delta) => {
      owed.current += delta
      while (owed.current >= TICK) {
        owed.current -= TICK
        if (live.current.t + 1 >= round.ticks) takeFocus.current = !!root.current?.contains(document.activeElement)
        setSim((s) => tick(s, round, cash))
      }
    },
    sim.phase === "live"
  )

  // When the screen changes under someone using the keyboard, put them on its heading.
  React.useEffect(() => {
    if (!takeFocus.current) return
    takeFocus.current = false
    heading.current?.focus({ preventScroll: true })
  }, [sim.phase])

  const start = () => {
    owed.current = 0
    takeFocus.current = true
    setSim(fresh(round, cash, "live"))
  }
  const trade = (co: number, side: 1 | -1) => setSim((s) => order(s, round, co, side, lot))

  const worth = last(sim.worth)
  const left = Math.ceil((round.ticks - sim.t) * TICK)
  const landed = round.stories.filter((s) => sim.phase !== "ready" && s.at <= sim.t).reverse()
  const newest = landed[0]
  const hot = newest && sim.phase === "live" && sim.t - newest.at < 6 ? newest.co : -1
  const answered = (story: Story) => (story.tag === "Rumour" ? landed.find((s) => s.arc === story.arc && s.tag !== "Rumour") : undefined)

  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  const solid = cn("rounded-button bg-primary font-medium text-primary-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-40", focus)
  const quiet = cn("rounded-button border border-input font-medium text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-40", focus)
  const eyebrow = "text-xs font-medium text-muted-foreground"

  const done = sim.phase === "done" ? review(sim, round, cash) : null

  return (
    <div ref={root} role="group" aria-label={label} className={cn("@container w-full text-left text-foreground", className)}>
      <p className="sr-only" role="status" aria-live="polite">
        {sim.say}
      </p>
      <div className="rounded-card border border-border bg-card p-4 @2xl:p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <p className={eyebrow}>{sim.phase === "done" ? `${label}, finished` : sim.phase === "live" ? "Time left" : label}</p>
            <p role="timer" aria-label={`${left} seconds left`} className="mt-1 text-[2rem] leading-none font-pack-heading tabular-nums @2xl:text-[2.5rem]">
              {clock(left)}
            </p>
          </div>
          <div className="text-right">
            <p className={eyebrow}>
              Cash {money(sim.cash)}, shares {money(worth - sim.cash)}
            </p>
            <p className="mt-1 flex items-baseline justify-end gap-3 text-[2rem] leading-none font-pack-heading tabular-nums @2xl:text-[2.5rem]">
              {money(worth)}
              <Change value={worth / cash - 1} className="text-sm font-medium" />
            </p>
          </div>
        </div>
        <div aria-hidden="true" className="mt-4 h-1 overflow-hidden rounded-full bg-border">
          <div
            className="h-full origin-left transition-transform duration-500 ease-linear motion-reduce:transition-none"
            style={{ transform: `scaleX(${(1 - sim.t / round.ticks).toFixed(4)})`, background: accent }}
          />
        </div>

        {done ? (
          <div className="mt-5 grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] @3xl:items-center">
            <div>
              <p className={eyebrow}>Time is up</p>
              <h3 ref={heading} tabIndex={-1} className="mt-2 text-[1.75rem] leading-tight font-pack-heading text-balance outline-none @2xl:text-[2.25rem]">
                You finished on {money(done.end)}
              </h3>
              <p className="mt-3 text-sm text-muted-foreground">
                You started with {money(cash)}, so that is <Change value={done.gain} className="font-medium text-foreground" />. Buying all four at the start and leaving them alone would have made{" "}
                <Change value={done.market} className="font-medium text-foreground" />.
              </p>
              {done.notes.length ? (
                <ul className="mt-4 grid gap-2 text-sm">
                  {done.notes.map((note) => (
                    <li key={note} className="flex gap-2.5">
                      <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-foreground" />
                      {note}
                    </li>
                  ))}
                </ul>
              ) : null}
              <button type="button" onClick={start} className={cn(solid, "mt-6 h-11 px-5 text-sm")}>
                Play again
              </button>
            </div>
            <figure className="m-0 rounded-card border border-border bg-background p-4">
              <div role="img" aria-label={`Your total over the round: from ${money(cash)} to ${money(done.end)}, with ${sim.trades.length} trades.`}>
                <Sketch
                  data={sim.worth}
                  slots={round.ticks + 1}
                  level={cash}
                  pre={0}
                  stepped={reduced}
                  rough={roughness * 1.5}
                  accent={accent}
                  w={560}
                  h={210}
                  dot={false}
                  sweep
                  marks={round.stories.map((s) => ({ k: s.at, dashed: s.tag === "Rumour" }))}
                  points={sim.trades.map((t) => ({ k: t.t, filled: t.side === 1 }))}
                  className="aspect-[8/3] w-full"
                />
              </div>
              <figcaption className="mt-3 text-xs text-muted-foreground">
                Your total through the round. Upright lines are stories, dashed ones rumours. Filled dots are buys, hollow dots are sells.
              </figcaption>
            </figure>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="flex min-h-[13.5rem] flex-col rounded-card border border-border bg-background p-4 @3xl:order-2">
              {sim.phase === "ready" ? (
                <>
                  <h3 ref={heading} tabIndex={-1} className="text-lg leading-snug font-pack-heading text-balance outline-none">
                    You have {money(cash)} and {round.ticks * TICK} seconds
                  </h3>
                  <ul className="mt-3 grid gap-1.5 text-sm text-muted-foreground">
                    <li>Stories land here and move the prices.</li>
                    <li>Some rumours are confirmed. Some are denied.</li>
                    <li>You trade in {money(lot)} lots, and your own orders move the price too.</li>
                  </ul>
                  <button type="button" onClick={start} className={cn(solid, "mt-5 h-11 self-start px-5 text-sm")}>
                    Start the round
                  </button>
                </>
              ) : (
                <>
                  <h3 ref={heading} tabIndex={-1} className={cn(eyebrow, "outline-none")}>
                    News and rumours
                  </h3>
                  {landed.length ? (
                    <ol className="mt-3 grid gap-3">
                      {landed.slice(0, 4).map((story, i) => {
                        const reply = answered(story)
                        return (
                          <li key={story.at} className={cn("grid gap-1", i > 0 && "text-muted-foreground", i > 1 && "hidden @3xl:grid")}>
                            <p className="flex items-center gap-2 text-xs">
                              <span className={cn("rounded-full px-2 py-0.5 font-medium", TAGS[story.tag])}>{story.tag}</span>
                              <span className="font-medium tabular-nums">{COMPANIES[story.co].code}</span>
                              {reply ? <span>{reply.tag} since</span> : null}
                            </p>
                            <p className={cn(i === 0 ? "text-base leading-snug font-medium" : "text-sm leading-snug", reply?.tag === "Denied" && "line-through")}>{story.text}</p>
                          </li>
                        )
                      })}
                    </ol>
                  ) : (
                    <p className="mt-3 text-sm text-muted-foreground">Nothing yet. The first story is a few seconds away.</p>
                  )}
                </>
              )}
            </div>

            <ul className="grid grid-cols-2 gap-3 @3xl:order-1">
              {COMPANIES.map((company, co) => {
                const now = last(sim.px[co])
                const held = sim.shares[co] * now
                const off = sim.phase !== "live"
                return (
                  <li
                    key={company.code}
                    className="flex min-w-0 flex-col rounded-card border bg-background p-3 transition-colors duration-300 motion-reduce:transition-none @2xl:p-4"
                    style={{ borderColor: hot === co ? "var(--foreground)" : "var(--border)" }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="min-w-0 text-sm font-semibold tabular-nums">
                        {company.code}
                        <span className="sr-only">, {company.name}</span>
                      </h4>
                      <Change value={now / company.open - 1} className="text-xs font-medium" />
                    </div>
                    <p aria-hidden="true" className="truncate text-xs text-muted-foreground">
                      {company.name}
                    </p>
                    <Sketch data={sim.px[co]} slots={round.pre + 1 + round.ticks} level={company.open} pre={round.pre} stepped={reduced} rough={roughness} accent={accent} w={240} h={70} className="mt-2 h-14 w-full @2xl:h-[4.5rem]" />
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2">
                      <p className="text-lg leading-tight font-semibold tabular-nums">{price(now)}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{held >= 0.5 ? `You own ${money(held)}` : "You own none"}</p>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-label={`Buy ${money(lot)} of ${company.name}`}
                        aria-disabled={off || sim.cash < 1}
                        onClick={() => trade(co, 1)}
                        className={cn(solid, "h-10 text-sm")}
                      >
                        Buy
                      </button>
                      <button
                        type="button"
                        aria-label={`Sell ${money(lot)} of ${company.name}`}
                        aria-disabled={off || held < 0.5}
                        onClick={() => trade(co, -1)}
                        className={cn(quiet, "h-10 text-sm")}
                      >
                        Sell
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
