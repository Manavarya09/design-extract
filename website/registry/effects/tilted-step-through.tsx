"use client"

// designlang effects: Tilted step-through.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A block that steps through a short list: one large statement and two tilted
// picture cards per step. On each change the cards swing up and out while the
// next pair swings in from below, and the statement comes into focus. It moves
// on by itself, waits while you hover or tab into it, and has buttons.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useInView, useReducedMotion } from "./lib/fx"

export type TiltedStep = {
  /** The statement, set large. */
  title: string
  /** A line or two under it. */
  body?: string
  /** Your own large and small pictures for this step, in place of the drawn ones. */
  art?: [React.ReactNode, React.ReactNode]
}

export type TiltedStepThroughProps = {
  /** The steps. */
  items?: TiltedStep[]
  /** A short name for the list, shown above the statement and read to screen readers. */
  label?: string
  /** Seconds each step holds before the next. 0 turns the automatic advance off. */
  interval?: number
  /** Seconds one change takes. */
  duration?: number
  /** How strongly the cards lean. 1 is the designed tilt, 0 is upright. */
  tilt?: number
  /** Show "Step 01" above each statement. */
  numbered?: boolean
  /** Main colour of the drawn cards and their glow. */
  accent?: string
  /** Second colour: the progress line and the marks on the cards. */
  glow?: string
  className?: string
}

const DEFAULT_ITEMS: TiltedStep[] = [
  { title: "Patients book online.", body: "They pick a free slot from your own diary, at any hour, without ringing the desk." },
  { title: "A reminder goes out.", body: "A text the day before. One tap confirms the visit or gives the slot back." },
  { title: "The waiting list fills the gap.", body: "When a slot comes free, the next person waiting is offered it straight away." },
  { title: "The day runs to time.", body: "The front desk sees who is due, who has arrived and who is running late." },
]

const LEAN = { large: [-4, 3, -2.5, 4.5, -3, 2], small: [6, -5, 4, -6, 3.5, -4] }
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const two = (n: number) => String(n).padStart(2, "0")

// The drawn large card: a diary with one slot picked, and the step's number.
function LargeArt({ index, accent, glow }: { index: number; accent: string; glow: string }) {
  const picked = (index * 5 + 4) % 12
  return (
    <div
      className="relative size-full"
      style={{ backgroundColor: accent, backgroundImage: `linear-gradient(165deg, color-mix(in oklab, ${accent} 80%, var(--primary-foreground)), ${accent} 45%, color-mix(in oklab, ${accent} 70%, var(--background)))` }}
    >
      <div className="absolute inset-x-[9%] top-[8%] grid grid-cols-3 gap-[5%]">
        {Array.from({ length: 12 }, (_, i) => (
          <span
            key={i}
            className="aspect-[5/3] rounded-[5px]"
            style={
              i === picked
                ? { background: glow, boxShadow: `0 0 22px color-mix(in oklab, ${glow} 70%, transparent)` }
                : { background: "var(--primary-foreground)", opacity: (i + index) % 4 === 0 ? 0.34 : 0.14 }
            }
          />
        ))}
      </div>
      <span className="absolute bottom-[4%] left-[8%] text-[5.5rem] leading-none font-pack-display tracking-display" style={{ color: "var(--primary-foreground)" }}>
        {two(index + 1)}
      </span>
    </div>
  )
}

// The drawn small card: a confirmation note.
function SmallArt({ index, glow }: { index: number; glow: string }) {
  return (
    <div className="relative flex size-full flex-col justify-center gap-[9%] border border-border bg-card p-[13%]">
      <span className="grid aspect-square w-[36%] place-items-center rounded-full" style={{ background: glow, boxShadow: `0 0 26px color-mix(in oklab, ${glow} 60%, transparent)` }}>
        <svg viewBox="0 0 24 24" className="size-[58%]" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--background)" }}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
      <span className="h-2 rounded-full bg-foreground opacity-70" style={{ width: `${62 + ((index * 17) % 30)}%` }} />
      <span className="h-2 rounded-full bg-muted-foreground opacity-50" style={{ width: `${40 + ((index * 23) % 30)}%` }} />
    </div>
  )
}

export function TiltedStepThrough({
  items = DEFAULT_ITEMS,
  label = "How it works",
  interval = 4,
  duration = 0.9,
  tilt = 1,
  numbered = true,
  accent = "var(--primary)",
  glow = "var(--ring)",
  className,
}: TiltedStepThroughProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(root)
  const count = items.length
  const [state, setState] = React.useState({ step: 0, prev: -1 })
  const [held, setHeld] = React.useState(false)
  const step = count ? state.step % count : 0
  const go = React.useCallback((to: number) => setState((s) => (count ? { step: ((to % count) + count) % count, prev: s.step } : s)), [count])

  // Moves on by itself while it is on screen and nobody is using it.
  React.useEffect(() => {
    if (reduced || held || !inView || interval <= 0 || count < 2) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setState((s) => ({ step: (s.step + 1) % count, prev: s.step }))
    }, Math.max(interval, duration + 0.2) * 1000)
    return () => window.clearInterval(timer)
  }, [reduced, held, inView, interval, duration, count, step])

  if (!count) return null

  // Where a piece sits: on stage, gone up and out, or waiting below.
  const place = (i: number) => (i === step ? "on" : i === state.prev ? "out" : "wait")
  const timing = (where: string, delay = 0): React.CSSProperties => ({
    transitionDuration: where === "wait" || reduced ? "0s" : `${duration}s`,
    transitionDelay: where === "wait" || reduced ? "0s" : `${delay}s`,
    transitionTimingFunction: EASE,
  })
  const card = (i: number, kind: "large" | "small"): React.CSSProperties => {
    const where = place(i)
    const lean = LEAN[kind][i % 6] * tilt
    const big = kind === "large"
    const swing = (big ? 7 : -8) * tilt
    const skew = (big ? 2 : -2) * tilt
    const transform =
      where === "on"
        ? `rotate(${lean}deg) skewY(${skew}deg)`
        : where === "out"
          ? `translateY(${big ? -90 : -60}px) rotate(${lean - swing}deg) scale(0.94)`
          : `translateY(${big ? 90 : 120}px) rotate(${lean + swing}deg) skewY(${skew * 2}deg) scale(${big ? 0.92 : 0.9})`
    return { transform, opacity: where === "on" ? 1 : 0, ...timing(where, big ? 0 : 0.08) }
  }
  const words = (i: number): React.CSSProperties => {
    const where = place(i)
    return {
      transform: where === "on" ? "none" : `translateY(${where === "out" ? -28 : 28}px)`,
      filter: where === "on" ? "none" : "blur(14px)",
      opacity: where === "on" ? 1 : 0,
      ...timing(where),
    }
  }
  const moving = "transition-[transform,opacity,filter] will-change-transform motion-reduce:transition-none"
  const button =
    "grid size-10 place-items-center rounded-full border border-input text-foreground transition-colors motion-reduce:transition-none hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      className={cn("@container w-full text-foreground", className)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false)
      }}
    >
      <ol className="sr-only">
        {items.map((item, i) => (
          <li key={i}>
            {item.title} {item.body}
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live={held ? "polite" : "off"}>
        Step {step + 1} of {count}: {items[step].title}
      </p>

      <div className="flex flex-col gap-8 @3xl:flex-row @3xl:items-center @3xl:gap-4">
        <div aria-hidden="true" className="relative mx-auto h-[19rem] w-full max-w-[26rem] shrink-0 @3xl:order-2 @3xl:h-[29rem] @3xl:w-1/2 @3xl:max-w-none">
          {items.map((item, i) => (
            <React.Fragment key={i}>
              <div
                className={cn("absolute right-[10%] top-[4%] aspect-[4/5] w-[52%] overflow-hidden rounded-[18px] @3xl:right-[12%] @3xl:top-[9%] @3xl:w-[50%]", moving)}
                style={{ ...card(i, "large"), boxShadow: `0 36px 80px -34px ${accent}, 0 0 0 1px color-mix(in oklab, var(--primary-foreground) 16%, transparent) inset` }}
              >
                {item.art?.[0] ?? <LargeArt index={i} accent={accent} glow={glow} />}
              </div>
              <div
                className={cn("absolute bottom-[3%] left-[8%] aspect-square w-[38%] overflow-hidden rounded-[16px] @3xl:bottom-[9%] @3xl:left-[6%] @3xl:w-[36%]", moving)}
                style={{ ...card(i, "small"), boxShadow: `0 28px 60px -30px color-mix(in oklab, ${glow} 70%, transparent)` }}
              >
                {item.art?.[1] ?? <SmallArt index={i} glow={glow} />}
              </div>
            </React.Fragment>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col @3xl:order-1">
          <p className="text-sm font-medium text-muted-foreground" aria-hidden="true">
            {label}
          </p>
          <div className="mt-4 grid" aria-hidden="true">
            {items.map((item, i) => (
              <div key={i} className={cn("col-start-1 row-start-1", moving)} style={words(i)}>
                {numbered ? <p className="mb-3 text-sm font-medium tabular-nums text-muted-foreground">Step {two(i + 1)}</p> : null}
                <p className="max-w-[14ch] text-[clamp(2rem,6.4cqw,3.75rem)] leading-[1.03] font-pack-display tracking-display text-balance">{item.title}</p>
                {item.body ? <p className="mt-4 max-w-[38ch] text-body text-muted-foreground">{item.body}</p> : null}
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-4">
            <div className="relative h-0.5 w-32 overflow-hidden rounded-full bg-input @3xl:w-48" aria-hidden="true">
              <div
                className="absolute inset-0 origin-left transition-transform motion-reduce:transition-none"
                style={{ transform: `scaleX(${(step + 1) / count})`, background: glow, boxShadow: `0 0 12px ${glow}`, transitionDuration: `${duration}s`, transitionTimingFunction: EASE }}
              />
            </div>
            <span className="text-xs font-medium tabular-nums text-muted-foreground" aria-hidden="true">
              {two(step + 1)} / {two(count)}
            </span>
            <span className="ml-auto flex gap-2 @3xl:ml-4">
              <button type="button" className={button} aria-label="Previous step" onClick={() => go(step - 1)}>
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M16 10H4m5-5-5 5 5 5" />
                </svg>
              </button>
              <button type="button" className={button} aria-label="Next step" onClick={() => go(step + 1)}>
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
