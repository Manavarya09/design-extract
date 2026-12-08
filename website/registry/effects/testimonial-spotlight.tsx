"use client"

// designlang effects: Testimonial spotlight.
// Written for the library; no third-party code.
// One customer quote at a time, set large, its words arriving in sequence.
// Under it, a row of avatar tiles: the active one stands raised with a thin
// bar filling for the time left before the next quote. Clicking a tile jumps
// to that quote. The rotation pauses while the section is pointed at, while
// anything in it has focus, while it is off screen, and with the pause
// button. All quotes share one grid cell, so the section keeps the height of
// the longest and nothing below it jumps. With reduced motion the quotes do
// not rotate on their own and every word is simply there.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useInView, useReducedMotion } from "./lib/fx"

export type Testimonial = {
  quote: string
  name: string
  role: string
  company: string
  /** A result beside the quote, such as "61%". */
  metric?: string
  /** What the result measures, such as "faster mean time to resolve". */
  metricLabel?: string
}

export type TestimonialSpotlightProps = {
  /** The quotes, in order. */
  testimonials?: Testimonial[]
  /** Seconds each quote stays before the next. */
  interval?: number
  /** Words arrive one after another; off, the whole quote fades in. */
  wordReveal?: boolean
  /** How big the quote is set. */
  size?: "large" | "huge"
  /** Colour of the quote mark, the progress bar and the active tile. Any CSS colour. */
  accent?: string
  /** Show the customer's result beside the quote. */
  showMetric?: boolean
  /** The small heading above the quote. */
  heading?: string
  className?: string
}

export const TIDELINE_TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "We used to hear about outages from our customers. Now Tideline pages the right engineer before the first ticket lands, with the failing trace already attached.",
    name: "Priya Raman",
    role: "Staff SRE",
    company: "Halcyon Freight",
    metric: "61%",
    metricLabel: "faster mean time to resolve",
  },
  {
    quote:
      "Deploy markers on every graph changed how we ship. When p99 moves, we can see which commit moved it, and the rollback is one click from the alert.",
    name: "Tomas Okafor",
    role: "Head of Platform",
    company: "Lumen Ledger",
    metric: "90s",
    metricLabel: "median time to roll back a bad deploy",
  },
  {
    quote:
      "On-call stopped being a punishment. Alerts arrive grouped, deduplicated and routed to whoever owns the service, so a quiet night is finally a quiet night.",
    name: "Mei Lindqvist",
    role: "Engineering Manager",
    company: "Corvid Health",
    metric: "74%",
    metricLabel: "fewer pages a week for the on-call engineer",
  },
  {
    quote:
      "We moved forty services and four billion log lines a day across in a fortnight. Search still answers before I have finished reading my own query.",
    name: "Daniel Achterberg",
    role: "Principal Engineer",
    company: "Parcelpoint",
    metric: "4.1B",
    metricLabel: "log lines searched every day",
  },
]

const KEYFRAMES =
  "@media (prefers-reduced-motion: no-preference){" +
  "@keyframes fx-ts-word{from{opacity:0;transform:translateY(0.38em);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}" +
  "@keyframes fx-ts-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}" +
  "}"

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")

// The quote mark, drawn.
function QuoteMark({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 48 36" aria-hidden="true" className="h-7 w-9 sm:h-9 sm:w-12" style={{ fill: color }}>
      <path d="M0 36V21.6C0 9.9 6.3 2.7 18.6 0l2.1 4.6C14 6.6 10.6 10.4 10.2 16H19v20H0Zm27 0V21.6C27 9.9 33.3 2.7 45.6 0l2.1 4.6C41 6.6 37.6 10.4 37.2 16H46v20H27Z" />
    </svg>
  )
}

export function TestimonialSpotlight({
  testimonials = TIDELINE_TESTIMONIALS,
  interval = 7,
  wordReveal = true,
  size = "large",
  accent = "var(--primary)",
  showMetric = true,
  heading = "Customer stories",
  className,
}: TestimonialSpotlightProps) {
  const root = React.useRef<HTMLElement>(null)
  const glow = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const visible = useInView(root, { amount: 0.25 })
  const count = testimonials.length
  const [active, setActive] = React.useState(0)
  const [hovered, setHovered] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const [stopped, setStopped] = React.useState(false)
  // Raised each time a quote is shown, so the bar starts again from empty.
  const [cycle, setCycle] = React.useState(0)

  const current = Math.min(active, Math.max(count - 1, 0))
  const paused = hovered || focused || stopped || !visible
  const rotating = !reduced && count > 1
  const seconds = Math.max(interval, 1)

  const show = (index: number) => {
    setActive(((index % count) + count) % count)
    setCycle((n) => n + 1)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = glow.current
    if (!el || reduced) return
    const box = el.getBoundingClientRect()
    el.style.setProperty("--fx-ts-x", `${event.clientX - box.left}px`)
    el.style.setProperty("--fx-ts-y", `${event.clientY - box.top}px`)
    el.style.setProperty("--fx-ts-o", "1")
  }

  const onPointerLeave = () => {
    setHovered(false)
    glow.current?.style.setProperty("--fx-ts-o", "0")
  }

  // A layer in the shared grid cell: shown, or faded out and out of reach.
  const layer = (on: boolean, delay = 0): React.CSSProperties => ({
    opacity: on ? 1 : 0,
    visibility: on ? "visible" : "hidden",
    transition: reduced
      ? "none"
      : `opacity 420ms ${EASE} ${on ? delay : 0}ms, visibility 0s linear ${on ? 0 : 420}ms`,
  })

  const quoteSize =
    size === "huge"
      ? "text-[clamp(1.7rem,0.95rem+3.3vw,3.75rem)] leading-[1.08]"
      : "text-[clamp(1.45rem,1rem+1.9vw,2.6rem)] leading-[1.16]"

  if (!count) return null

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={heading}
      className={cn("relative bg-background text-foreground", className)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={onPointerLeave}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <style>{KEYFRAMES}</style>
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="flex items-center justify-between gap-4">
          <h2 className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: accent }} />
            {heading}
          </h2>
          {rotating ? (
            <button
              type="button"
              onClick={() => setStopped((s) => !s)}
              aria-label={stopped ? "Play the quotes" : "Pause the quotes"}
              className={cn(
                "inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground transition-colors motion-reduce:transition-none",
                focusRing
              )}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
                {stopped ? <path d="M4.5 2.8v10.4L13 8 4.5 2.8Z" /> : <path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" />}
              </svg>
            </button>
          ) : null}
        </div>

        <div
          ref={glow}
          onPointerMove={onPointerMove}
          className="relative mt-8 overflow-hidden rounded-card border border-border bg-card sm:mt-10"
        >
          {/* Soft light that follows the pointer across the card. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: "var(--fx-ts-o, 0)",
              transition: reduced ? "none" : "opacity 500ms ease",
              background: `radial-gradient(520px circle at var(--fx-ts-x, 50%) var(--fx-ts-y, 0%), color-mix(in oklab, ${accent} 11%, transparent), transparent 65%)`,
            }}
          />
          <div
            className={cn(
              "relative grid gap-10 p-6 sm:p-10 lg:p-14",
              showMetric ? "lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-14" : ""
            )}
          >
            <div>
              <QuoteMark color={accent} />
              {/* Every quote in the same cell, so the card holds the tallest one's height. */}
              <div className="mt-6 grid" aria-live={rotating && !paused ? "off" : "polite"}>
                {testimonials.map((t, i) => {
                  const on = i === current
                  const words = t.quote.split(/\s+/).filter(Boolean)
                  const reveal = on && wordReveal && !reduced
                  return (
                    <figure
                      key={i}
                      aria-hidden={!on}
                      inert={!on}
                      className="col-start-1 row-start-1 flex flex-col"
                      style={layer(on, reveal ? 0 : 120)}
                    >
                      <blockquote className={cn("max-w-[34ch] font-pack-display tracking-display text-balance", quoteSize)}>
                        <p>
                          {reveal ? (
                            <>
                              <span className="sr-only">{t.quote}</span>
                              <span aria-hidden="true">
                                {words.map((word, w) => (
                                  <React.Fragment key={w}>
                                    <span
                                      className="inline-block"
                                      style={{
                                        animation: `fx-ts-word 760ms ${EASE} both`,
                                        animationDelay: `${300 + Math.min(w * 42, 1400)}ms`,
                                      }}
                                    >
                                      {word}
                                    </span>
                                    {w < words.length - 1 ? " " : null}
                                  </React.Fragment>
                                ))}
                              </span>
                            </>
                          ) : (
                            t.quote
                          )}
                        </p>
                      </blockquote>
                      <figcaption className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-8 text-sm">
                        <span className="font-medium text-foreground">{t.name}</span>
                        <span aria-hidden="true" className="h-3 w-px bg-border" />
                        <span className="text-muted-foreground">
                          {t.role}, {t.company}
                        </span>
                      </figcaption>
                    </figure>
                  )
                })}
              </div>
            </div>

            {showMetric ? (
              <div className="grid border-t border-border pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
                {testimonials.map((t, i) => {
                  const on = i === current
                  return (
                    <div
                      key={i}
                      aria-hidden={!on}
                      className="col-start-1 row-start-1 flex flex-col justify-end"
                      style={layer(on, 260)}
                    >
                      {t.metric ? (
                        <>
                          <p className="text-[clamp(3rem,2.2rem+3vw,4.75rem)] leading-none font-pack-display tracking-display tabular-nums">
                            {t.metric}
                          </p>
                          <p className="mt-3 max-w-[22ch] text-sm text-muted-foreground">{t.metricLabel}</p>
                          <p className="mt-6 inline-flex items-center gap-2 text-xs text-muted-foreground">
                            <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: accent }} />
                            {t.company} on Tideline
                          </p>
                        </>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>
        </div>

        <div role="group" aria-label="Choose a quote" className="mt-8 flex flex-wrap gap-3 sm:mt-10 sm:gap-5">
          {testimonials.map((t, i) => {
            const on = i === current
            const tint = 6 + ((i * 7) % 18)
            return (
              <button
                key={i}
                type="button"
                aria-pressed={on}
                aria-label={`Quote from ${t.name}, ${t.company}`}
                onClick={() => show(i)}
                className={cn("group flex w-14 flex-col items-stretch gap-2.5 rounded-button text-left sm:w-32", focusRing)}
              >
                <span
                  aria-hidden="true"
                  className="grid size-14 place-items-center rounded-xl border text-sm font-medium tracking-wide"
                  style={{
                    background: `color-mix(in oklab, ${accent} ${on ? tint + 14 : tint}%, var(--card))`,
                    borderColor: on ? `color-mix(in oklab, ${accent} 45%, var(--border))` : "var(--border)",
                    color: "var(--foreground)",
                    transform: on ? "translateY(-8px)" : "none",
                    boxShadow: on ? `0 14px 30px -18px color-mix(in oklab, ${accent} 70%, transparent)` : "none",
                    transition: reduced ? "none" : `transform 520ms ${EASE}, background-color 400ms ease, border-color 400ms ease, box-shadow 520ms ${EASE}`,
                  }}
                >
                  {initials(t.name)}
                </span>
                <span aria-hidden="true" className="relative block h-0.5 overflow-hidden rounded-full bg-border">
                  {on ? (
                    <span
                      key={cycle}
                      className="absolute inset-0 origin-left rounded-full"
                      onAnimationEnd={(event) => {
                        if (event.animationName === "fx-ts-fill" && rotating) show(current + 1)
                      }}
                      style={{
                        background: accent,
                        transform: "scaleX(1)",
                        animation: rotating ? `fx-ts-fill ${seconds}s linear both` : "none",
                        animationPlayState: paused ? "paused" : "running",
                      }}
                    />
                  ) : null}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "hidden truncate text-xs sm:block transition-colors motion-reduce:transition-none",
                    on ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                  )}
                >
                  {t.company}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
