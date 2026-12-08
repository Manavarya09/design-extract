"use client"

// designlang effects: Before and after slider.
// Written for the library; no third-party code.
// A heading, a line of text and a wide comparison: a noisy alert inbox on
// the left of a handle, the same morning as one calm incident on the right.
// Drag anywhere on the picture, or focus the handle and use the arrow keys
// (Shift for bigger steps, Home and End for the ends). The first time it is
// seen the handle sways once, gently, to say it can move. With reduced
// motion it does not sway.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useInView, useReducedMotion } from "./lib/fx"

export type BeforeAfterSliderProps = {
  /** Where the handle starts, as a percentage of the width from the left. */
  start?: number
  /** Sway the handle once, gently, the first time the comparison is seen. */
  hint?: boolean
  /** The look of the handle. */
  handle?: "line" | "pill"
  /** The colour of the handle and the calm side's highlights. Any CSS colour. */
  accent?: string
  /** Show "Before Tideline" and "With Tideline" over the two sides. */
  labels?: boolean
  /** Extra classes for the comparison box, for example a different height. */
  frameClassName?: string
  className?: string
}

type Severity = "CRIT" | "WARN" | "INFO"

const NOISE: [Severity, string, string, string][] = [
  ["CRIT", "metrics", "checkout-api p99 latency > 800ms", "14:06:04"],
  ["CRIT", "logs", "checkout-api 5xx rate 9.8%", "14:05:58"],
  ["WARN", "metrics", "cart-service p95 latency > 400ms", "14:05:52"],
  ["CRIT", "uptime", "/checkout failed from 3 regions", "14:05:40"],
  ["WARN", "metrics", "db-primary connections at 94%", "14:05:31"],
  ["CRIT", "metrics", "checkout-api p99 latency > 800ms", "14:05:22"],
  ["WARN", "k8s", "checkout-api-7d9f restarted (OOMKilled)", "14:05:10"],
  ["CRIT", "logs", "checkout-api 5xx rate 6.2%", "14:05:03"],
  ["WARN", "queue", "payments-worker queue depth 12,408", "14:04:55"],
  ["CRIT", "metrics", "checkout-api p99 latency > 800ms", "14:04:41"],
  ["CRIT", "metrics", "checkout-api p99 latency > 800ms", "14:04:12"],
  ["INFO", "deploys", "8f3c2a1 finished on prod-eu", "14:02:30"],
]

const SEVERITY: Record<Severity, string> = {
  CRIT: "bg-foreground text-background",
  WARN: "border border-foreground/50 text-foreground",
  INFO: "border border-border text-muted-foreground",
}

// The inbox before: dense, repeated, all of it shouting at once.
const Before = React.memo(function Before() {
  return (
    <div className="flex h-full flex-col bg-muted pb-12 text-foreground">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-medium">Alerts</span>
          <span className="rounded-full bg-foreground px-2 py-0.5 font-mono text-[11px] text-background">47 unread</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="hidden rounded border border-border px-1.5 py-0.5 sm:inline">All</span>
          <span className="rounded border border-foreground/40 px-1.5 py-0.5 text-foreground">Firing</span>
          <span className="hidden rounded border border-border px-1.5 py-0.5 sm:inline">Muted</span>
          <span className="pl-1 underline underline-offset-2">Mark all read</span>
        </div>
      </div>
      <ul className="min-h-0 flex-1 overflow-hidden font-mono text-[11px] sm:text-xs">
        {NOISE.map(([severity, source, text, time], i) => (
          <li
            key={i}
            className={cn("flex items-center gap-2.5 border-b border-border px-4 py-[7px] sm:px-6", i % 2 ? "bg-card/40" : "bg-transparent")}
          >
            <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", i < 9 ? "bg-foreground" : "bg-transparent")} />
            <span className={cn("w-11 shrink-0 rounded-sm py-px text-center text-[10px] font-semibold", SEVERITY[severity])}>{severity}</span>
            <span className="hidden w-14 shrink-0 text-muted-foreground sm:inline">{source}</span>
            <span className={cn("min-w-0 flex-1 truncate", i < 9 && "font-semibold")}>{text}</span>
            <span className="shrink-0 text-muted-foreground">{time}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-y border-border bg-card px-4 py-2.5 text-[11px] text-muted-foreground sm:px-6">
        <span>+35 more since 14:02</span>
        <span className="hidden font-mono sm:inline">#alerts-prod · 3 people paged</span>
      </div>
    </div>
  )
})

// The same minutes after: one incident in a quiet list, and beside it the
// cause first and one thing to do. On a phone only the incident shows.
const After = React.memo(function After({ accent }: { accent: string }) {
  return (
    <div className="grid h-full bg-background pb-12 text-foreground sm:grid-cols-2">
      <div className="hidden min-w-0 flex-col border-r border-border bg-card/50 sm:flex">
        <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-3">
          <span className="font-medium">Incidents</span>
          <span className="text-xs text-muted-foreground">1 open</span>
        </div>
        <div className="p-4">
          <div className="relative overflow-hidden rounded-card border border-border bg-background px-4 py-3.5">
            <span aria-hidden="true" className="absolute inset-y-3 left-0 w-[2px] rounded-full" style={{ background: accent }} />
            <p className="font-mono text-[11px] text-muted-foreground">INC-2141 · prod-eu</p>
            <p className="mt-1 truncate text-sm font-medium">Checkout slow after deploy 8f3c2a1</p>
            <p className="mt-1 text-xs text-muted-foreground">47 alerts grouped · 1 person paged</p>
          </div>
          <p className="mt-6 px-1 text-xs text-muted-foreground">Nothing else is firing. The last incident closed yesterday at 16:20.</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
          <span className="font-mono text-muted-foreground">INC-2141</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 font-medium">
            <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: accent }} />
            Investigating
          </span>
          <span className="text-muted-foreground">since 14:04</span>
        </div>
        <h3 className="mt-3 max-w-[22ch] font-pack-heading text-[clamp(1.25rem,2.4vw,1.625rem)] leading-tight tracking-[-0.02em]">
          Checkout is slow after deploy 8f3c2a1
        </h3>
        <p className="mt-1.5 text-sm text-muted-foreground">On call: Priya Raman. Nobody else was paged.</p>

        <p className="mt-5 text-xs font-medium text-muted-foreground">What changed</p>
        <ol className="mt-3 grid gap-3 border-l border-border pl-4 text-sm">
          {[
            ["14:02", "Deploy 8f3c2a1 by Mara Lindqvist", "checkout-api: pooled DB client"],
            ["14:04", "p99 latency 210 ms to 1,140 ms", "first symptom, on /checkout"],
            ["14:05", "5xx rate up to 9.8%", "same pods, follows the latency"],
          ].map(([time, what, why], i) => (
            <li key={time} className="relative min-w-0">
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-background"
                style={{ background: i === 0 ? accent : "var(--muted-foreground)" }}
              />
              <p className="truncate"><span className="font-mono text-muted-foreground">{time}</span> {what}</p>
              <p className="truncate text-xs text-muted-foreground">{why}</p>
            </li>
          ))}
        </ol>

        <div className="mt-auto flex flex-wrap items-center gap-3 rounded-card border border-border bg-card px-4 py-3 text-sm">
          <span className="min-w-0 flex-1 text-muted-foreground">Suggested: roll back 8f3c2a1, the only change in the window.</span>
          <span className="rounded-button bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">Roll back</span>
        </div>
      </div>
    </div>
  )
})

export function BeforeAfterSlider({
  start = 50,
  hint = true,
  handle = "line",
  accent = "var(--primary)",
  labels = true,
  frameClassName,
  className,
}: BeforeAfterSliderProps) {
  const reduced = useReducedMotion()
  const frame = React.useRef<HTMLDivElement>(null)
  const knob = React.useRef<HTMLDivElement>(null)
  const dragging = React.useRef(false)
  const touched = React.useRef(false)
  const hinted = React.useRef(false)
  const titleId = React.useId()
  const seen = useInView(frame, { once: true, amount: 0.5 })
  const [pos, setPos] = React.useState(() => clamp(start, 0, 100))

  React.useEffect(() => {
    setPos(clamp(start, 0, 100))
  }, [start])

  // The sway: out to one side, back past the start, and home, once.
  React.useEffect(() => {
    if (!hint || reduced || !seen || hinted.current || touched.current) return
    let raf = 0
    let began = 0
    const base = clamp(start, 8, 92)
    const step = (now: number) => {
      if (touched.current) return
      if (!began) began = now
      const t = Math.min((now - began) / 1700, 1)
      setPos(base + 9 * Math.sin(t * Math.PI * 2) * Math.pow(1 - t, 1.3))
      if (t < 1) raf = requestAnimationFrame(step)
      else hinted.current = true
    }
    const wait = window.setTimeout(() => {
      raf = requestAnimationFrame(step)
    }, 350)
    return () => {
      window.clearTimeout(wait)
      cancelAnimationFrame(raf)
    }
  }, [hint, reduced, seen, start])

  const fromPointer = (clientX: number) => {
    const el = frame.current
    if (!el) return
    const box = el.getBoundingClientRect()
    setPos(clamp(((clientX - box.left) / Math.max(box.width, 1)) * 100, 0, 100))
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    touched.current = true
    dragging.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    knob.current?.focus({ preventScroll: true })
    fromPointer(event.clientX)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragging.current) fromPointer(event.clientX)
  }
  const onPointerEnd = () => {
    dragging.current = false
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const by = event.shiftKey ? 10 : 2
    let next: number | null = null
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = pos - by
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = pos + by
    else if (event.key === "PageDown") next = pos - 10
    else if (event.key === "PageUp") next = pos + 10
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = 100
    if (next === null) return
    event.preventDefault()
    touched.current = true
    setPos(clamp(next, 0, 100))
  }

  const value = Math.round(pos)
  const pill = handle === "pill"

  return (
    <section aria-labelledby={titleId} className={cn("bg-background px-5 py-16 text-foreground sm:px-10 sm:py-20", className)}>
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-end md:gap-12">
          <div>
            <p className="text-sm font-medium text-muted-foreground">From noise to one incident</p>
            <h2 id={titleId} className="mt-3 max-w-[18ch] text-[clamp(2.1rem,5vw,3.75rem)] leading-[1.02] font-pack-display tracking-[-0.035em] text-balance">
              Forty-seven alerts. One story.
            </h2>
          </div>
          <p className="max-w-[46ch] text-body text-muted-foreground">
            Tideline folds the alerts that fire together into a single incident, puts the change that caused them first, and pages one person instead of three.
          </p>
        </div>

        <div
          ref={frame}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          className={cn("relative mt-10 h-[34rem] cursor-ew-resize touch-pan-y overflow-hidden rounded-card border border-border select-none sm:mt-12 sm:h-[30rem]", frameClassName)}
        >
          <div role="group" aria-label="With Tideline" className="absolute inset-0">
            <After accent={accent} />
          </div>
          <div
            role="group"
            aria-label="Before Tideline"
            className="absolute inset-0"
            style={{ clipPath: `inset(0 ${(100 - pos).toFixed(3)}% 0 0)` }}
          >
            <Before />
          </div>

          {labels ? (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 bottom-2.5 flex justify-between text-xs font-medium sm:inset-x-4">
              <span
                className="rounded-full border border-border bg-background/85 px-2.5 py-1 backdrop-blur transition-opacity duration-300 motion-reduce:transition-none"
                style={{ opacity: pos > 22 ? 1 : 0 }}
              >
                Before Tideline
              </span>
              <span
                className="rounded-full border border-border bg-background/85 px-2.5 py-1 backdrop-blur transition-opacity duration-300 motion-reduce:transition-none"
                style={{ opacity: pos < 78 ? 1 : 0 }}
              >
                With Tideline
              </span>
            </div>
          ) : null}

          {/* The handle: a line down the picture and a knob that is the slider. */}
          <div className="pointer-events-none absolute inset-y-0 w-0" style={{ left: `${pos}%` }}>
            <div
              aria-hidden="true"
              className={cn("absolute inset-y-0 -translate-x-1/2", pill ? "w-[3px] rounded-full" : "w-px")}
              style={{ background: accent, boxShadow: `0 0 18px 1px color-mix(in oklab, ${accent} 45%, transparent)` }}
            />
            <div
              ref={knob}
              role="slider"
              tabIndex={0}
              aria-label="Compare before and with Tideline"
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={value}
              aria-valuetext={`${value}% of the width shows before Tideline`}
              onKeyDown={onKeyDown}
              className={cn(
                "pointer-events-auto absolute top-1/2 left-0 grid -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center border bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring after:absolute after:-inset-2",
                pill ? "h-16 w-8 rounded-full" : "size-10 rounded-full"
              )}
              style={{ borderColor: accent, boxShadow: `0 0 0 4px color-mix(in oklab, ${accent} 14%, transparent), 0 8px 24px -10px color-mix(in oklab, var(--foreground) 50%, transparent)` }}
            >
              {pill ? (
                <svg aria-hidden="true" viewBox="0 0 8 24" className="h-6 w-2" fill="currentColor">
                  <circle cx="2" cy="6" r="1.2" /><circle cx="6" cy="6" r="1.2" />
                  <circle cx="2" cy="12" r="1.2" /><circle cx="6" cy="12" r="1.2" />
                  <circle cx="2" cy="18" r="1.2" /><circle cx="6" cy="18" r="1.2" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 20 12" className="h-3 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 2 6l4 4M14 2l4 4-4 4" />
                </svg>
              )}
            </div>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">Drag the handle, or focus it and use the arrow keys.</p>
      </div>
    </section>
  )
}
