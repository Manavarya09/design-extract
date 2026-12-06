"use client"

// designlang effects: Dividing line.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A row of cards travels past a fixed, lit line. Every card has two faces
// that share one frame: left of the line you see the first face, right of it
// the second, so each card changes over exactly where the line cuts it. The
// row runs by itself and can be dragged, swiped or scrolled by keyboard.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, seeded, useFrame, useReducedMotion } from "./lib/fx"

export type DividingLineItem = {
  /** The face shown left of the line. */
  left: React.ReactNode
  /** The face shown right of the line. */
  right: React.ReactNode
  /** A line of text under the card. */
  caption?: React.ReactNode
}

// ---------------------------------------------------------------------------
// The sample set: a clinic's week, as it felt and as it was counted.

type Sample = { day: string; when: string; seed: number; up: boolean; change: string; feel: string; clinic: string; rows: [string, string][]; note: string }

const SAMPLES: Sample[] = [
  { day: "Monday", when: "Monday, doors open at 8", seed: 13, up: true, change: "+18%", feel: "the phone never stopped", clinic: "Tidewater Dental", rows: [["Booked", "64"], ["Booked online", "41"], ["No-shows", "2"]], note: "Reminders went out on Sunday at six." },
  { day: "Tuesday", when: "Tuesday, two hygienists off", seed: 39, up: false, change: "-9%", feel: "short-handed all day", clinic: "Tidewater Dental", rows: [["Booked", "47"], ["Moved to Thursday", "11"], ["No-shows", "1"]], note: "Eleven patients moved themselves." },
  { day: "Wednesday", when: "Wednesday, school holiday", seed: 26, up: true, change: "+24%", feel: "every chair full", clinic: "Northgate Physio", rows: [["Booked", "72"], ["From the waiting list", "9"], ["No-shows", "0"]], note: "Nine gaps filled from the waiting list." },
  { day: "Thursday", when: "Thursday, rain from noon", seed: 52, up: false, change: "-6%", feel: "quiet after lunch", clinic: "Northgate Physio", rows: [["Booked", "51"], ["Cancelled late", "6"], ["Refilled", "4"]], note: "Four of six late cancellations refilled." },
  { day: "Friday", when: "Friday, early close", seed: 65, up: true, change: "+3%", feel: "steady, nothing odd", clinic: "Elm Street Clinic", rows: [["Booked", "38"], ["Booked online", "29"], ["No-shows", "1"]], note: "Three in four booked without calling." },
  { day: "Saturday", when: "Saturday, mornings only", seed: 78, up: true, change: "+11%", feel: "gone by ten", clinic: "Elm Street Clinic", rows: [["Booked", "22"], ["Slots offered", "22"], ["No-shows", "0"]], note: "Every Saturday slot taken by Thursday." },
]

function Sketch({ seed, up }: { seed: number; up: boolean }) {
  const w = 260
  const h = 120
  const random = seeded(seed * 97 + 11)
  let value = 100
  const values = Array.from({ length: 30 }, (_, i) => (value *= 1 + (up ? 0.006 : -0.006) * (i > 9 ? 1.5 : 0.3) + (random() - 0.5) * 0.024))
  const low = Math.min(...values)
  const span = Math.max(...values) - low || 1
  const x = (i: number) => 8 + (i / (values.length - 1)) * (w - 16)
  const y = (v: number) => 10 + (1 - (v - low) / span) * (h - 20)
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")
  const id = `fx-dividing-line-rough-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full" fill="none" aria-hidden="true">
      <defs>
        <filter id={id} x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale="5" />
        </filter>
      </defs>
      <g filter={`url(#${id})`}>
        <path d={`${line} L${x(values.length - 1)} ${h - 6} L${x(0)} ${h - 6}Z`} fill="currentColor" fillOpacity="0.2" />
        <path d={line} stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="7" fill="var(--ring)" stroke="currentColor" strokeWidth="3" />
      </g>
    </svg>
  )
}

const sampleItems: DividingLineItem[] = SAMPLES.map((s) => ({
  caption: s.when,
  left: (
    <div className="flex h-full flex-col p-5">
      <p className="text-sm font-semibold tracking-wide uppercase">{s.day}</p>
      <div className="mt-2">
        <Sketch seed={s.seed} up={s.up} />
      </div>
      <p className="mt-1 text-5xl leading-none font-bold tracking-tight">
        <span aria-hidden="true">{s.up ? "↗ " : "↘ "}</span>
        {s.change}
      </p>
      <p className="mt-auto origin-left -rotate-3 text-2xl leading-tight font-semibold italic">{s.feel}</p>
    </div>
  ),
  right: (
    <div className="flex h-full flex-col p-5">
      <p className="border-b border-input pb-3">
        <span className="block text-lg leading-tight font-semibold">{s.clinic}</span>
        <span className="block text-sm text-muted-foreground">{s.day}, appointments</span>
      </p>
      <dl className="text-sm">
        {s.rows.map(([name, figure]) => (
          <div key={name} className="flex justify-between gap-3 border-b border-border py-2.5">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="font-semibold tabular-nums">{figure}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 py-2.5 font-semibold">
          <dt>Against last week</dt>
          <dd className="tabular-nums">{s.change}</dd>
        </div>
      </dl>
      <p className="mt-auto rounded-button bg-[color-mix(in_oklab,var(--primary)_16%,transparent)] px-3 py-2 text-sm font-medium">{s.note}</p>
    </div>
  ),
}))

// ---------------------------------------------------------------------------

export type DividingLineProps = {
  /** The cards. Each has a left face, a right face and an optional caption. */
  items?: DividingLineItem[]
  /** How fast the row travels by itself, in pixels a second. 0 leaves it to the reader. */
  speed?: number
  /** Which way the row travels. */
  direction?: "left" | "right"
  /** Where the line stands across the width, from 0 (left edge) to 1 (right edge). */
  linePosition?: number
  /** Width of a card in pixels. Narrow screens get a narrower card. */
  cardWidth?: number
  /** Height of a card in pixels. */
  cardHeight?: number
  /** Space between cards in pixels. */
  gap?: number
  /** How far every second card is dropped, in pixels. */
  stagger?: number
  /** Colour of the line and its glow. Any CSS colour. */
  lineColor?: string
  /** The word on the left of the line. */
  leftLabel?: string
  /** The word on the right of the line. */
  rightLabel?: string
  /** Hold the row still while the pointer is over it. */
  pauseOnHover?: boolean
  /** What a screen reader calls the row. */
  label?: string
  className?: string
}

export function DividingLine({
  items = sampleItems,
  speed = 55,
  direction = "left",
  linePosition = 0.5,
  cardWidth = 300,
  cardHeight = 350,
  gap = 28,
  stagger = 28,
  lineColor = "var(--ring)",
  leftLabel = "How it felt",
  rightLabel = "What was counted",
  pauseOnHover = true,
  label = "Cards with two faces. Scroll sideways to move them past the line.",
  className,
}: DividingLineProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const scroller = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  // Three copies while it runs, so the row can wrap round without a seam.
  const copies = reduced ? 1 : 3
  const line = clamp(linePosition, 0.05, 0.95)

  const layout = React.useRef({ lefts: [] as number[], widths: [] as number[], cards: [] as HTMLElement[], period: 0, view: 0 })
  const at = React.useRef(0)
  const lastSet = React.useRef(0)
  const held = React.useRef({ hover: false, down: false, focus: false })

  const cut = React.useCallback(() => {
    const el = scroller.current
    if (!el) return
    const { lefts, widths, cards, view } = layout.current
    const x = view * line + el.scrollLeft
    for (let i = 0; i < cards.length; i++) {
      const value = `${(clamp((x - lefts[i]) / widths[i]) * 100).toFixed(2)}%`
      if (cards[i].dataset.cut !== value) {
        cards[i].dataset.cut = value
        cards[i].style.setProperty("--fx-cut", value)
      }
    }
  }, [line])

  React.useEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () => {
      const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-fx-card]"))
      const lefts = cards.map((card) => card.offsetLeft)
      const per = cards.length / copies
      layout.current = {
        cards,
        lefts,
        widths: cards.map((card) => card.offsetWidth),
        period: copies > 1 && cards.length > per ? lefts[per] - lefts[0] : 0,
        view: el.clientWidth,
      }
      cut()
    }
    measure()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    resize?.observe(el)
    el.addEventListener("scroll", cut, { passive: true })
    return () => {
      resize?.disconnect()
      el.removeEventListener("scroll", cut)
    }
  }, [copies, items, cardWidth, gap, cut])

  useFrame(
    root,
    (_time, delta) => {
      const el = scroller.current
      const { period } = layout.current
      if (!el || !period) return
      // If the reader moved the row, carry on from where they left it.
      if (Math.abs(el.scrollLeft - lastSet.current) > 2) at.current = el.scrollLeft
      const stop = held.current.down || held.current.focus || (pauseOnHover && held.current.hover)
      if (!stop) at.current += (direction === "right" ? -1 : 1) * speed * delta
      if (at.current >= period * 1.5) at.current -= period
      if (at.current < period * 0.5) at.current += period
      el.scrollLeft = at.current
      lastSet.current = el.scrollLeft
      cut()
    },
    !reduced
  )

  // With reduced motion the row starts with the line through the first card.
  const lead = reduced ? `calc(${line * 100}% - min(${cardWidth}px, 78vw) / 2)` : "0px"

  const glow = `color-mix(in oklab, ${lineColor} 60%, transparent)`
  const chip = "absolute top-0 max-w-[45%] truncate rounded-button border border-border bg-card px-3 py-1 text-sm font-medium text-foreground"

  return (
    <div
      ref={root}
      className={cn("relative w-full min-w-0 text-foreground [contain:inline-size]", className)}
      onPointerEnter={() => (held.current.hover = true)}
      onPointerLeave={() => {
        held.current.hover = false
        held.current.down = false
      }}
      onPointerDown={() => (held.current.down = true)}
      onPointerUp={() => (held.current.down = false)}
      onPointerCancel={() => (held.current.down = false)}
    >
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        tabIndex={0}
        onFocus={() => (held.current.focus = true)}
        onBlur={() => (held.current.focus = false)}
        className="flex items-start overflow-x-auto overflow-y-hidden overscroll-x-contain pt-14 pb-3 [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-scrollbar]:hidden"
        style={{ gap, paddingLeft: lead, paddingRight: reduced ? `calc(${(1 - line) * 100}% - min(${cardWidth}px, 78vw) / 2)` : gap }}
      >
        {Array.from({ length: copies }, (_, copy) =>
          items.map((item, i) => (
            <figure
              key={`${copy}-${i}`}
              aria-hidden={copy > 0 ? true : undefined}
              className="m-0 shrink-0"
              style={{ width: `min(${cardWidth}px, 78vw)`, marginTop: i % 2 ? stagger : 0 }}
            >
              <div
                data-fx-card=""
                className="relative overflow-hidden rounded-card border border-border shadow-[0_24px_60px_-30px_color-mix(in_oklab,var(--primary)_80%,transparent)]"
                style={{ height: cardHeight, ["--fx-cut" as string]: "0%" }}
              >
                <div className="absolute inset-0 bg-primary text-primary-foreground">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[radial-gradient(120%_90%_at_0%_0%,color-mix(in_oklab,var(--primary-foreground)_22%,transparent),transparent_60%)]"
                  />
                  <div className="relative h-full">{item.left}</div>
                </div>
                <div className="absolute inset-0 bg-card text-foreground" style={{ clipPath: "inset(0 0 0 var(--fx-cut))" }}>
                  {item.right}
                </div>
              </div>
              {item.caption ? <figcaption className="mt-3 truncate text-sm text-muted-foreground">{item.caption}</figcaption> : null}
            </figure>
          ))
        )}
      </div>

      {/* The line itself: a dashed rule with a soft band of light behind it. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0" style={{ left: `${line * 100}%` }}>
        <span className="absolute top-9 bottom-0 -left-10 w-20" style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${lineColor} 22%, transparent), transparent)` }} />
        <span
          className="absolute top-9 bottom-0 -left-px w-0.5 rounded-full"
          style={{ background: `repeating-linear-gradient(to bottom, ${lineColor} 0 9px, transparent 9px 15px)`, filter: `drop-shadow(0 0 6px ${glow})` }}
        />
        <span className="absolute top-8 -left-[5px] size-2.5 rounded-full" style={{ background: lineColor, boxShadow: `0 0 12px 2px ${glow}` }} />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-8">
        {leftLabel ? (
          <span className={chip} style={{ right: `calc(${(1 - line) * 100}% + 14px)` }}>
            {leftLabel}
          </span>
        ) : null}
        {rightLabel ? (
          <span className={chip} style={{ left: `calc(${line * 100}% + 14px)` }}>
            {rightLabel}
          </span>
        ) : null}
      </div>
    </div>
  )
}
