"use client"

// designlang effects: Changelog timeline.
// Written for the library; no third-party code.
// A "What's new" section. A hairline runs down the releases and fills with
// the accent as you scroll, with a glowing dot riding its tip; each release
// arrives as the dot reaches it. On wide screens the month of each release
// sticks beside it while it is read. It follows the nearest scrolling
// ancestor, so it works inside a panel as well as on the page. With reduced
// motion the line is full and every release is simply there.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

type Kind = "New" | "Improved" | "Fixed"
type Snippet = "share" | "deploy" | "group" | "search" | "handoff" | "retention"

type Release = {
  version: string
  month: string
  date: string
  title: string
  body: string
  tags: Kind[]
  snippet: Snippet
}

const RELEASES: Release[] = [
  {
    version: "4.2",
    month: "December",
    date: "2 Dec 2026",
    title: "Incident timelines you can share",
    body: "Every incident now keeps its own timeline: the alerts, the deploys, the messages and who did what. Send a read-only link to support or to a customer, and it stays current until the incident closes.",
    tags: ["New"],
    snippet: "share",
  },
  {
    version: "4.1",
    month: "November",
    date: "18 Nov 2026",
    title: "Deploy markers on every chart",
    body: "Each deploy is drawn on latency, error and saturation charts as a thin line with its commit and author. Hover a marker to compare the ten minutes either side of it.",
    tags: ["Improved"],
    snippet: "deploy",
  },
  {
    version: "4.0",
    month: "October",
    date: "29 Oct 2026",
    title: "Alerts grouped by service",
    body: "Alerts that fire together on the same service are folded into one incident, with the first symptom on top. Teams in the beta saw 71% fewer pages in their first month.",
    tags: ["New", "Improved"],
    snippet: "group",
  },
  {
    version: "3.9",
    month: "October",
    date: "8 Oct 2026",
    title: "Trace search, four times faster",
    body: "Search across a week of traces now answers in tens of milliseconds, and filters on duration, status and any span attribute. Saved searches no longer drop their time range.",
    tags: ["Improved", "Fixed"],
    snippet: "search",
  },
  {
    version: "3.8",
    month: "September",
    date: "17 Sep 2026",
    title: "Handoff notes for on-call",
    body: "When a shift ends, Tideline drafts a note of what fired, what is still open and what was muted, and the next person on call confirms it before they take the pager.",
    tags: ["New"],
    snippet: "handoff",
  },
  {
    version: "3.7",
    month: "August",
    date: "27 Aug 2026",
    title: "Log retention per team",
    body: "Keep payments logs for a year and preview builds for a day. Retention is set per team and per service, and the usage page shows what each choice keeps.",
    tags: ["Improved", "Fixed"],
    snippet: "retention",
  },
]

export type ChangelogTimelineProps = {
  /** How many releases to show, newest first: 3 to 6. */
  count?: number
  /** A soft glow on the filled line and its travelling dot. */
  glow?: boolean
  /** How each release arrives when the line reaches it. */
  entrance?: "slide" | "fade" | "rise"
  /** The colour of the filled line, the dot and the reached markers. Any CSS colour. */
  accent?: string
  className?: string
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

const HIDDEN = {
  slide: "translate-x-8 opacity-0",
  fade: "opacity-0 blur-[3px]",
  rise: "translate-y-10 opacity-0",
}

function Chip({ kind, accent }: { kind: Kind; accent: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground">
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full"
        style={{ background: kind === "New" ? accent : kind === "Improved" ? "var(--ring)" : "var(--muted-foreground)" }}
      />
      {kind}
    </span>
  )
}

// A small drawn piece of the product for each release. Decoration only.
function Sketch({ kind, accent }: { kind: Snippet; accent: string }) {
  const frame = "mt-5 max-w-md overflow-hidden rounded-card border border-border bg-card text-xs"
  if (kind === "share")
    return (
      <div aria-hidden="true" className={frame}>
        <div className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2.5">
          <span className="truncate font-mono text-muted-foreground">INC-2141 · checkout-api</span>
          <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-muted-foreground">Read-only link</span>
        </div>
        <div className="grid gap-2 px-3.5 py-3">
          {[
            ["14:02", "Deploy 8f3c2a1 by Mara Lindqvist"],
            ["14:04", "p99 latency 210 ms to 1,140 ms"],
            ["14:11", "Rolled back by Priya Raman"],
          ].map(([time, what], i) => (
            <div key={time} className="flex items-center gap-3">
              <span className="w-10 shrink-0 font-mono text-muted-foreground">{time}</span>
              <span className="size-1.5 shrink-0 rounded-full" style={{ background: i === 2 ? accent : "var(--border)" }} />
              <span className="truncate text-foreground">{what}</span>
            </div>
          ))}
        </div>
      </div>
    )
  if (kind === "deploy")
    return (
      <div aria-hidden="true" className={cn(frame, "px-3.5 pt-3 pb-2")}>
        <div className="flex items-center justify-between text-muted-foreground">
          <span>checkout-api · p99 latency</span>
          <span className="font-mono">last 1h</span>
        </div>
        <svg viewBox="0 0 320 70" className="mt-2 h-16 w-full" preserveAspectRatio="none">
          <path d="M0 52 L40 50 L80 53 L120 49 L150 51 L170 30 L190 18 L215 22 L240 20 L270 24 L320 22" fill="none" stroke="var(--muted-foreground)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <line x1="160" x2="160" y1="0" y2="70" stroke={accent} strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="flex items-center gap-2 pb-1 text-muted-foreground">
          <span className="size-1.5 rounded-full" style={{ background: accent }} />
          <span className="font-mono">8f3c2a1</span>
          <span className="truncate">Mara Lindqvist · pooled DB client</span>
        </div>
      </div>
    )
  if (kind === "group")
    return (
      <div aria-hidden="true" className={cn(frame, "flex items-center gap-4 px-3.5 py-3")}>
        <div className="relative h-12 w-16 shrink-0">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="absolute inset-x-0 h-6 rounded-md border border-border bg-muted"
              style={{ top: i * 6, left: i * 3, right: -i * 3 }}
            />
          ))}
        </div>
        <div className="min-w-0">
          <p className="text-foreground"><span className="font-mono">47</span> alerts became <span className="font-medium">1 incident</span></p>
          <p className="mt-1 truncate text-muted-foreground">checkout-api · first symptom: p99 latency</p>
        </div>
      </div>
    )
  if (kind === "search")
    return (
      <div aria-hidden="true" className={frame}>
        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
          <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="var(--muted-foreground)" strokeWidth="1.5">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" />
          </svg>
          <span className="truncate font-mono text-foreground">service:payments duration:&gt;800ms</span>
        </div>
        <div className="flex items-center justify-between px-3.5 py-2 text-muted-foreground">
          <span>212 traces</span>
          <span className="font-mono">answered in 38 ms</span>
        </div>
      </div>
    )
  return null
}

export function ChangelogTimeline({
  count = 5,
  glow = true,
  entrance = "slide",
  accent = "var(--primary)",
  className,
}: ChangelogTimelineProps) {
  const reduced = useReducedMotion()
  const root = React.useRef<HTMLElement>(null)
  const track = React.useRef<HTMLDivElement>(null)
  const fill = React.useRef<HTMLDivElement>(null)
  const dot = React.useRef<HTMLDivElement>(null)
  const items = React.useRef<(HTMLLIElement | null)[]>([])
  const scroller = React.useRef<HTMLElement | null>(null)
  const state = React.useRef({ p: 0, reached: 0 })
  const releases = RELEASES.slice(0, clamp(Math.round(count), 3, 6))
  const [reached, setReached] = React.useState(0)
  const titleId = React.useId()

  React.useEffect(() => {
    if (root.current) scroller.current = scrollParent(root.current)
  }, [])

  // With reduced motion the line is full and everything is in place.
  React.useEffect(() => {
    if (!reduced) return
    state.current.p = 1
    if (fill.current) fill.current.style.transform = "none"
    setReached(releases.length)
  }, [reduced, releases.length])

  useFrame(
    track,
    (_time, delta) => {
      const el = track.current
      if (!el) return
      const box = el.getBoundingClientRect()
      const area = scroller.current
      const view = area ? area.getBoundingClientRect() : null
      const top = view ? view.top : 0
      const height = view ? area!.clientHeight : window.innerHeight
      // The tip of the line sits a little below the middle of the view.
      const reading = top + height * 0.62
      const target = clamp((reading - box.top) / Math.max(box.height, 1))
      const s = state.current
      s.p += (target - s.p) * (1 - Math.exp(-delta * 9))
      if (Math.abs(target - s.p) < 0.0005) s.p = target
      const y = s.p * box.height
      if (fill.current) fill.current.style.transform = `scaleY(${s.p.toFixed(4)})`
      if (dot.current) {
        dot.current.style.transform = `translate(-50%, calc(${y.toFixed(1)}px - 50%))`
        dot.current.style.opacity = s.p > 0.002 && s.p < 0.998 ? "1" : "0"
      }
      let n = 0
      for (const li of items.current) if (li && li.offsetTop + 10 <= y) n++
      if (n !== s.reached) {
        s.reached = n
        setReached(n)
      }
    },
    !reduced
  )

  const shine = glow
    ? `0 0 0 4px color-mix(in oklab, ${accent} 22%, transparent), 0 0 22px 6px color-mix(in oklab, ${accent} 55%, transparent)`
    : `0 0 0 3px var(--background)`

  return (
    <section ref={root} aria-labelledby={titleId} className={cn("relative overflow-x-clip bg-background px-6 py-20 text-foreground sm:px-10", className)}>
      <div className="mx-auto max-w-5xl">
        <header className="max-w-2xl md:pl-40">
          <p className="text-sm font-medium text-muted-foreground">Changelog</p>
          <h2 id={titleId} className="mt-3 text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.02] font-pack-display tracking-[-0.035em] text-balance">
            What&rsquo;s new in Tideline
          </h2>
          <p className="mt-4 max-w-[52ch] text-body text-muted-foreground">
            Every release since August, newest first. We ship on Tuesdays and write down what changed and why.
          </p>
        </header>

        <div ref={track} className="relative mt-14">
          {/* The rail: a hairline, the accent filling it, and the dot at its tip. */}
          <div aria-hidden="true" className="pointer-events-none absolute top-2 bottom-0 left-[7px] w-px md:left-[calc(10rem+7px)]">
            <div className="absolute inset-0 bg-border [mask-image:linear-gradient(to_bottom,black_80%,transparent)]" />
            <div
              ref={fill}
              className="absolute inset-0 origin-top"
              style={{
                background: `linear-gradient(to bottom, color-mix(in oklab, ${accent} 30%, transparent), ${accent})`,
                transform: "scaleY(0)",
                boxShadow: glow ? `0 0 10px 0.5px color-mix(in oklab, ${accent} 70%, transparent)` : undefined,
              }}
            />
            <div
              ref={dot}
              className="absolute top-0 left-1/2 size-2.5 rounded-full opacity-0"
              style={{ background: accent, boxShadow: shine, transform: "translate(-50%, -50%)" }}
            />
          </div>

          <ol className="grid grid-cols-[minmax(0,1fr)] gap-16">
            {releases.map((release, i) => {
              const on = reduced || i < reached
              return (
                <li
                  key={release.version}
                  ref={(node) => {
                    items.current[i] = node
                  }}
                  className="relative md:grid md:grid-cols-[10rem_minmax(0,1fr)]"
                >
                  <div className="hidden md:block">
                    <div className="sticky top-8 pr-8 text-right">
                      <p className="font-pack-heading text-foreground">{release.month}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">2026</p>
                    </div>
                  </div>
                  <div className="relative min-w-0 pl-9 md:pl-10">
                    <span
                      aria-hidden="true"
                      className="absolute top-1 left-0 size-[15px] rounded-full border bg-background transition-[border-color,background-color,box-shadow] duration-500 motion-reduce:transition-none"
                      style={{
                        borderColor: on ? accent : "var(--border)",
                        boxShadow: on ? `inset 0 0 0 3.5px var(--background), inset 0 0 0 8px ${accent}` : "none",
                      }}
                    />
                    <article
                      className={cn(
                        "transition-[opacity,translate,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                        on ? "translate-x-0 translate-y-0 opacity-100 blur-none" : HIDDEN[entrance] || HIDDEN.slide
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                        <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">v{release.version}</span>
                        <time className="text-muted-foreground">{release.date}</time>
                        <span className="flex flex-wrap gap-1.5">
                          {release.tags.map((tag) => (
                            <Chip key={tag} kind={tag} accent={accent} />
                          ))}
                        </span>
                      </div>
                      <h3 className="mt-3 font-pack-heading text-[clamp(1.25rem,2.4vw,1.625rem)] leading-snug tracking-[-0.02em] text-balance">
                        {release.title}
                      </h3>
                      <p className="mt-2 max-w-[60ch] text-body text-muted-foreground">{release.body}</p>
                      <Sketch kind={release.snippet} accent={accent} />
                    </article>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        <p className="mt-16 pl-9 text-sm text-muted-foreground md:pl-50">
          <a href="#changelog" className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            Read every release
          </a>{" "}
          or get the notes by email each Tuesday.
        </p>
      </div>
    </section>
  )
}
