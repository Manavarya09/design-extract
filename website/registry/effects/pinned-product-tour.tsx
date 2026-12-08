"use client"

// designlang effects: Pinned product tour.
// Written for the library; no third-party code.
// A product tour that holds still while the page scrolls past it. On the
// left, numbered steps: the current one is bright, opens to show its text
// and has a line that fills as you scroll through it; the others are dim.
// On the right, one product screen drawn in markup changes with each step,
// its panels fading, sliding or scaling into one another while a ring moves
// to the part of the screen the step is about. It follows whatever scrolls
// the page, a scrolling box included. Choosing a step scrolls to it. Below
// the md breakpoint it becomes a plain list of steps, each with its screen.
// With reduced motion the screen changes without moving.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

export type PinnedProductTourProps = {
  /** How many steps to show, 3 or 4. Three leaves out the deploy diff. */
  steps?: number
  /** How one screen gives way to the next. */
  transitionStyle?: "fade" | "slide" | "scale"
  /** Colour of the progress line, the ring and the accents on the screen. */
  color?: string
  /** Height of the part that holds still, in pixels. Never taller than the scrolling area. */
  pinHeight?: number
  eyebrow?: string
  heading?: string
  className?: string
}

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]"

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

const STEPS = [
  {
    title: "Paged, with the why attached",
    text: "The alert arrives with the error spike, the services involved and the deploy that landed eleven minutes before it.",
    nav: "Incidents",
  },
  {
    title: "Follow one slow request",
    text: "Open the trace behind the alert and see checkout waiting 1.38 seconds on a single orders query.",
    nav: "Traces",
  },
  {
    title: "See exactly what changed",
    text: "Tideline lines the trace up with the deploy diff: an index on orders was dropped in migration 0142.",
    nav: "Deploys",
  },
  {
    title: "Roll back, then write it up",
    text: "Roll back from the incident, watch errors return to baseline, and get a postmortem draft with the timeline filled in.",
    nav: "Incidents",
  },
]

const NAV = ["Incidents", "Traces", "Logs", "Deploys", "On-call"]

// ---------------------------------------------------------------------------
// The screen's four states. The element marked data-target is where the ring goes.

function Pill({ children, accent, color }: { children: React.ReactNode; accent?: boolean; color: string }) {
  return (
    <span
      className={cn("rounded-full px-1.5 py-px text-[0.6rem] font-medium", accent ? "text-primary-foreground" : "border border-border text-muted-foreground")}
      style={accent ? { backgroundColor: color } : undefined}
    >
      {children}
    </span>
  )
}

function IncidentPanel({ color }: { color: string }) {
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-medium text-foreground">Open incidents</p>
        <p className="text-[0.62rem] text-muted-foreground">1 firing, 2 watching</p>
      </div>
      <div data-target="" className="rounded-lg border border-border bg-background p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[0.62rem] text-muted-foreground">INC-2291</span>
          <Pill accent color={color}>Firing 6 min</Pill>
        </div>
        <p className="mt-1 text-[0.72rem] font-medium text-foreground">Checkout error rate at 4.2%</p>
        <ul className="mt-2 grid gap-1 border-t border-border pt-2 font-mono text-[0.6rem] text-muted-foreground">
          <li>14:02 alert fired on checkout-api</li>
          <li>13:51 deploy 4f2a91c by Jonas Whitfield</li>
          <li>13:50 migration 0142 ran on orders</li>
        </ul>
      </div>
      {[
        { id: "INC-2290", title: "Search p95 above SLO in eu-west", state: "Watching" },
        { id: "INC-2288", title: "Webhook retries climbing", state: "Watching" },
      ].map((row) => (
        <div key={row.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-2">
          <span className="min-w-0 truncate text-[0.66rem] text-muted-foreground">
            <span className="font-mono">{row.id}</span> {row.title}
          </span>
          <Pill color={color}>{row.state}</Pill>
        </div>
      ))}
    </div>
  )
}

const TRACE = [
  { name: "GET /checkout", start: 0, len: 100, depth: 0 },
  { name: "auth.verify", start: 1, len: 5, depth: 1 },
  { name: "cart.load", start: 7, len: 11, depth: 1 },
  { name: "pg orders.select", start: 19, len: 66, depth: 2, slow: true },
  { name: "redis session.get", start: 20, len: 3, depth: 2 },
  { name: "payments.charge", start: 86, len: 12, depth: 1 },
]

function TracePanel({ color }: { color: string }) {
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-medium text-foreground">Trace 7c1e, GET /checkout</p>
        <p className="font-mono text-[0.62rem] text-muted-foreground">2.10 s</p>
      </div>
      <ul className="grid gap-1">
        {TRACE.map((span) => (
          <li
            key={span.name}
            data-target={span.slow ? "" : undefined}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-center gap-2 rounded-md px-1.5 py-1"
          >
            <span className={cn("truncate font-mono text-[0.6rem]", span.slow ? "text-foreground" : "text-muted-foreground")} style={{ paddingLeft: span.depth * 7 }}>
              {span.name}
            </span>
            <span className="relative h-2 rounded-full bg-border">
              <span
                className={cn("absolute inset-y-0 rounded-full", !span.slow && "bg-muted-foreground/40")}
                style={{ left: `${span.start}%`, width: `${span.len}%`, backgroundColor: span.slow ? color : undefined }}
              />
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto rounded-lg border border-border bg-background p-2.5">
        <p className="text-[0.66rem] font-medium text-foreground">pg orders.select took 1.38 s</p>
        <p className="mt-0.5 text-[0.6rem] text-muted-foreground">Sequential scan, 2.4M rows read, no index used</p>
      </div>
    </div>
  )
}

function DiffPanel({ color }: { color: string }) {
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-2">
        <span className="min-w-0 truncate text-[0.66rem] text-foreground">
          <span className="font-mono">checkout-api 4f2a91c</span>
          <span className="text-muted-foreground"> by Jonas Whitfield, 13:51</span>
        </span>
        <Pill color={color}>11 min before</Pill>
      </div>
      <div className="flex-1 overflow-hidden rounded-lg border border-border bg-background font-mono text-[0.6rem]">
        <p className="border-b border-border px-2.5 py-1.5 text-muted-foreground">migrations/0142_orders.sql</p>
        <div className="grid gap-px py-1.5">
          <p className="px-2.5 py-0.5 text-muted-foreground">  ALTER TABLE orders</p>
          <p className="px-2.5 py-0.5 text-muted-foreground">    ADD COLUMN region text;</p>
          <p data-target="" className="border-l-2 bg-muted px-2 py-0.5 text-foreground" style={{ borderColor: color }}>
            - CREATE INDEX orders_customer_idx
          </p>
          <p className="border-l-2 border-transparent bg-muted px-2 py-0.5 text-foreground">-   ON orders (customer_id);</p>
          <p className="px-2.5 py-0.5 text-muted-foreground">+ -- index moves to 0143</p>
        </div>
      </div>
    </div>
  )
}

const RECOVERY = [12, 14, 13, 15, 52, 78, 84, 80, 46, 18, 13, 12, 13, 12]

function RollbackPanel({ color }: { color: string }) {
  const max = 90
  const line = RECOVERY.map((v, i) => `${i ? "L" : "M"}${((i / (RECOVERY.length - 1)) * 200).toFixed(1)} ${(56 - (v / max) * 50).toFixed(1)}`).join(" ")
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-foreground">INC-2291 resolved in 18 min</p>
        <Pill color={color}>Resolved</Pill>
      </div>
      <div className="rounded-lg border border-border bg-background p-2.5">
        <p className="text-[0.6rem] text-muted-foreground">Checkout errors, last 30 min</p>
        <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="mt-1 h-12 w-full">
          <path d={line} fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" style={{ stroke: color }} />
        </svg>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span data-target="" className="inline-flex h-7 items-center rounded-button px-2.5 text-[0.66rem] font-medium text-primary-foreground" style={{ backgroundColor: color }}>
          Rolled back to 9c03e7d
        </span>
        <span className="text-[0.62rem] text-muted-foreground">by Maya Okafor, 14:09</span>
      </div>
      <div className="mt-auto rounded-lg border border-border px-2.5 py-2">
        <p className="text-[0.66rem] font-medium text-foreground">Postmortem draft ready</p>
        <p className="mt-0.5 text-[0.6rem] text-muted-foreground">Timeline, impact and the 0142 diff are filled in. Three questions left for you.</p>
      </div>
    </div>
  )
}

const PANELS = [IncidentPanel, TracePanel, DiffPanel, RollbackPanel]

// Distance from `el` to `top`, ignoring transforms (a panel may be mid-move).
function offsetWithin(el: HTMLElement, top: HTMLElement) {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== top) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y, width: el.offsetWidth, height: el.offsetHeight }
}

function Screen({ state, look, color, className }: { state: number; look: "fade" | "slide" | "scale"; color: string; className?: string }) {
  const main = React.useRef<HTMLDivElement>(null)
  const [ring, setRing] = React.useState<{ x: number; y: number; width: number; height: number } | null>(null)

  React.useLayoutEffect(() => {
    const box = main.current
    if (!box) return
    const measure = () => {
      const target = box.querySelector<HTMLElement>(`[data-panel="${state}"] [data-target]`)
      if (target && target.offsetWidth) setRing(offsetWithin(target, box))
    }
    measure()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    observer?.observe(box)
    return () => observer?.disconnect()
  }, [state])

  const nav = STEPS[state].nav
  return (
    <div aria-hidden="true" className={cn("flex flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground", className)}>
      <div className="flex h-8 shrink-0 items-center gap-3 border-b border-border px-3">
        <span className="flex gap-1">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
        </span>
        <span className="truncate font-mono text-[0.6rem] text-muted-foreground">tideline.app / {nav.toLowerCase()} / INC-2291</span>
      </div>
      <div className="flex min-h-0 flex-1">
        <nav className="hidden w-28 shrink-0 flex-col gap-0.5 border-r border-border p-2 sm:flex">
          <span className="mb-2 flex items-center gap-1.5 px-1.5 text-[0.7rem] font-semibold">
            <span className="size-3 rounded-[4px]" style={{ backgroundColor: color }} />
            Tideline
          </span>
          {NAV.map((item) => (
            <span
              key={item}
              className={cn(
                "rounded-md px-1.5 py-1 text-[0.66rem] transition-colors duration-300 motion-reduce:transition-none",
                item === nav ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground"
              )}
            >
              {item}
            </span>
          ))}
        </nav>
        <div ref={main} className="relative min-w-0 flex-1">
          {PANELS.map((Panel, i) => {
            const here = i === state
            const hidden =
              look === "slide" ? (i < state ? "-translate-y-5 opacity-0" : "translate-y-5 opacity-0") : look === "scale" ? "scale-[0.96] opacity-0" : "opacity-0"
            return (
              <div
                key={i}
                data-panel={i}
                className={cn(
                  "absolute inset-0 overflow-hidden p-3 transition-[opacity,translate,scale] duration-500 motion-reduce:transition-none",
                  EASE,
                  here ? "translate-y-0 scale-100 opacity-100" : cn("pointer-events-none", hidden)
                )}
              >
                <Panel color={color} />
              </div>
            )
          })}
          <div
            className={cn("pointer-events-none absolute rounded-lg transition-[top,left,width,height,opacity] duration-500 motion-reduce:transition-none", EASE, ring ? "opacity-100" : "opacity-0")}
            style={{
              left: (ring?.x ?? 0) - 4,
              top: (ring?.y ?? 0) - 4,
              width: (ring?.width ?? 0) + 8,
              height: (ring?.height ?? 0) + 8,
              boxShadow: `0 0 0 1.5px ${color}, 0 0 0 6px color-mix(in oklab, ${color} 18%, transparent), 0 0 32px color-mix(in oklab, ${color} 22%, transparent)`,
            }}
          />
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

export function PinnedProductTour({
  steps = 4,
  transitionStyle = "slide",
  color = "var(--primary)",
  pinHeight = 560,
  eyebrow = "How it works",
  heading = "From page to postmortem on one screen",
  className,
}: PinnedProductTourProps) {
  const count = steps <= 3 ? 3 : 4
  const order = count === 3 ? [0, 1, 3] : [0, 1, 2, 3]
  const shown = order.map((i) => ({ ...STEPS[i], state: i }))
  const look = transitionStyle === "fade" || transitionStyle === "scale" ? transitionStyle : "slide"
  const reduced = useReducedMotion()

  const root = React.useRef<HTMLDivElement>(null)
  const fills = React.useRef<(HTMLSpanElement | null)[]>([])
  const [active, setActive] = React.useState(0)
  const [room, setRoom] = React.useState(0)
  const pinH = room ? Math.min(pinHeight, room) : pinHeight
  const total = Math.round(pinH + count * pinH * 0.7)

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const scroller = scrollParent(el)
    const target: EventTarget = scroller || window
    const update = () => {
      // Hidden below the md breakpoint: the stacked list is showing instead.
      if (!el.offsetHeight) return
      const box = el.getBoundingClientRect()
      const top = scroller ? scroller.getBoundingClientRect().top : 0
      const travel = Math.max(1, el.offsetHeight - pinH)
      const progress = clamp((top - box.top) / travel)
      const at = progress * count
      const index = Math.min(count - 1, Math.floor(at))
      const local = clamp(at - index)
      fills.current.forEach((fill, i) => {
        if (fill) fill.style.transform = `scaleY(${i < index ? 1 : i === index ? local.toFixed(3) : 0})`
      })
      setActive(index)
    }
    const fit = () => {
      setRoom(scroller ? scroller.clientHeight : window.innerHeight)
      update()
    }
    fit()
    target.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", fit)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
    observer?.observe(el)
    if (scroller) observer?.observe(scroller)
    return () => {
      target.removeEventListener("scroll", update)
      window.removeEventListener("resize", fit)
      observer?.disconnect()
    }
  }, [count, pinH])

  // Choosing a step scrolls to the middle of its stretch.
  const go = (i: number) => {
    const el = root.current
    if (!el) return
    const scroller = scrollParent(el)
    const travel = el.offsetHeight - pinH
    const offset = ((i + 0.5) / count) * travel
    const box = el.getBoundingClientRect()
    const behavior: ScrollBehavior = reduced ? "auto" : "smooth"
    if (scroller) scroller.scrollTo({ top: scroller.scrollTop + box.top - scroller.getBoundingClientRect().top + offset, behavior })
    else window.scrollTo({ top: window.scrollY + box.top + offset, behavior })
  }

  const intro = (
    <>
      {eyebrow ? <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p> : null}
      <h2 className="mt-3 max-w-[16ch] font-pack-display text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.03] tracking-[-0.035em] text-balance">{heading}</h2>
    </>
  )

  return (
    <section className={cn("bg-background text-foreground", className)}>
      {/* Wide screens: held in place while the page scrolls. */}
      <div ref={root} className="relative hidden md:block" style={{ height: total }}>
        <div className="sticky top-0 overflow-hidden" style={{ height: pinH }}>
          <div className="mx-auto grid h-full max-w-6xl grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center gap-10 px-8 lg:gap-16">
            <div>
              {intro}
              <ol className="mt-8 grid gap-1">
                {shown.map((step, i) => {
                  const here = i === active
                  return (
                    <li key={step.title} className="relative pl-6">
                      <span aria-hidden="true" className="absolute inset-y-1 left-0 w-px bg-border" />
                      <span
                        aria-hidden="true"
                        ref={(node) => {
                          fills.current[i] = node
                        }}
                        className="absolute inset-y-1 left-0 w-px origin-top"
                        style={{ backgroundColor: color, transform: "scaleY(0)" }}
                      />
                      <button
                        type="button"
                        onClick={() => go(i)}
                        aria-current={here ? "step" : undefined}
                        className={cn(
                          "flex w-full items-baseline gap-3 rounded-sm py-2 text-left transition-colors duration-300 motion-reduce:transition-none",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          here ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span className="font-mono text-xs tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                        <span className="font-pack-heading text-lg tracking-tight">{step.title}</span>
                      </button>
                      <div
                        className={cn("grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none", EASE, here ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
                      >
                        <p className="overflow-hidden pl-8 text-sm text-muted-foreground">
                          <span className="block max-w-[44ch] pb-3">{step.text}</span>
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
            <div className="flex h-full items-center justify-center py-8">
              <Screen state={shown[active]?.state ?? 0} look={look} color={color} className="aspect-[4/3] max-h-full w-full max-w-[40rem]" />
            </div>
          </div>
        </div>
      </div>

      {/* Phones: every step with its own screen. */}
      <div className="px-5 py-16 md:hidden">
        {intro}
        <ol className="mt-10 grid gap-12">
          {shown.map((step, i) => (
            <li key={step.title}>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-1 font-pack-heading text-lg tracking-tight">{step.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{step.text}</p>
              <Screen state={step.state} look={look} color={color} className="mt-5 aspect-[10/9] w-full" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
