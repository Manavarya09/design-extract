"use client"

// designlang effects: Phone tour.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A product walk-through: a short list of steps beside a phone. The phone
// plays each step in turn on a soft shape that changes outline, colour and
// lean as it goes; the screen blurs across to the next one, the phone settles
// with a small spring, and a bar under the current step shows how long is left.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type PhoneTourStep = {
  /** The sentence for this step. */
  text: string
  /** What the phone shows during this step. Drawn at the phone's width. */
  screen: React.ReactNode
  /** Which way the shape behind the phone leans, in degrees. */
  tilt?: number
}

/** Outlines the shape behind the phone moves between. */
const OUTLINES = [
  "62% 38% 46% 54% / 48% 58% 42% 52%",
  "44% 56% 60% 40% / 56% 44% 58% 42%",
  "54% 46% 38% 62% / 40% 54% 46% 60%",
  "40% 60% 52% 48% / 60% 40% 54% 46%",
]

/** Quick away, slow to settle, no wobble. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"

// ---------------------------------------------------------------------------
// The sample screens: a patient booking a visit. Each row arrives a beat
// after the one above when its screen comes up.

const row = (n: number): React.CSSProperties => ({ transitionDelay: `${180 + n * 90}ms` })
const ROW =
  "transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none motion-safe:translate-y-2 motion-safe:opacity-0 motion-safe:group-data-[on=true]/screen:translate-y-0 motion-safe:group-data-[on=true]/screen:opacity-100"

function Top({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-between px-4 pt-9 pb-3">
      <span className="text-[13px] font-semibold">{title}</span>
      <span aria-hidden="true" className="size-6 rounded-full bg-[linear-gradient(135deg,var(--primary),var(--ring))]" />
    </div>
  )
}

const SLOTS = ["9:00", "9:40", "10:20", "11:00", "13:30", "14:10", "15:30", "16:10"]

const sampleSteps: PhoneTourStep[] = [
  {
    text: "Pick a time that suits you. Only free slots are shown.",
    tilt: -4,
    screen: (
      <div className="flex h-full flex-col text-[11px]">
        <Top title="Tidewater Dental" />
        <div className={cn("flex gap-1.5 px-4", ROW)} style={row(0)}>
          {["Mon 12", "Tue 13", "Wed 14"].map((day, i) => (
            <span key={day} className={cn("flex-1 rounded-button border py-1.5 text-center font-medium", i === 1 ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
              {day}
            </span>
          ))}
        </div>
        <p className={cn("px-4 pt-4 pb-2 text-muted-foreground", ROW)} style={row(1)}>
          Check-up, 30 minutes
        </p>
        <div className="grid grid-cols-2 gap-1.5 px-4">
          {SLOTS.map((slot, i) => (
            <span
              key={slot}
              style={row(2 + Math.floor(i / 2))}
              className={cn(
                "rounded-button border py-2.5 text-center font-semibold tabular-nums",
                ROW,
                i === 3 ? "border-primary bg-primary text-primary-foreground shadow-[0_0_18px_-2px_var(--primary)]" : "border-border bg-card"
              )}
            >
              {slot}
            </span>
          ))}
        </div>
        <div className={cn("mx-4 mt-auto mb-6", ROW)} style={row(7)}>
          <span className="block rounded-button bg-primary py-3 text-center text-[12px] font-semibold text-primary-foreground shadow-[0_8px_24px_-6px_var(--primary)]">
            Continue with 11:00
          </span>
        </div>
      </div>
    ),
  },
  {
    text: "Confirm with one tap. No account and no password.",
    tilt: 5,
    screen: (
      <div className="flex h-full flex-col text-[11px]">
        <Top title="Your visit" />
        <div className={cn("mx-4 rounded-card border border-border bg-card p-3", ROW)} style={row(0)}>
          <p className="text-muted-foreground">Tuesday 13 May</p>
          <p className="mt-0.5 text-[22px] leading-none font-bold tabular-nums">11:00</p>
          <p className="mt-2 border-t border-border pt-2 font-medium">Check-up with Dr. Okafor</p>
          <p className="text-muted-foreground">4 Quay Street, first floor</p>
        </div>
        <div className={cn("mx-4 mt-2 flex items-center gap-2 rounded-card border border-border bg-card p-3", ROW)} style={row(1)}>
          <span aria-hidden="true" className="size-2 rounded-full bg-ring shadow-[0_0_8px_1px_var(--ring)]" />
          <span>Text me a reminder the day before</span>
        </div>
        <div className={cn("mx-4 mt-auto mb-6", ROW)} style={row(3)}>
          <span className="block rounded-button bg-primary py-3 text-center text-[12px] font-semibold text-primary-foreground shadow-[0_8px_24px_-6px_var(--primary)]">
            Confirm booking
          </span>
        </div>
      </div>
    ),
  },
  {
    text: "A reminder arrives the day before. Reply to move the visit.",
    tilt: -3,
    screen: (
      <div className="flex h-full flex-col text-[11px]">
        <Top title="Messages" />
        <p className={cn("text-center text-[10px] text-muted-foreground", ROW)} style={row(0)}>
          Monday, 6:00 pm
        </p>
        <p className={cn("mx-4 mt-2 mr-10 rounded-card rounded-bl-none border border-border bg-card p-3", ROW)} style={row(1)}>
          Tidewater Dental: your check-up is tomorrow at 11:00. Reply 1 to confirm or 2 to choose another time.
        </p>
        <p className={cn("mt-2 mr-4 ml-auto rounded-card rounded-br-none bg-primary px-4 py-2 font-semibold text-primary-foreground", ROW)} style={row(4)}>
          1
        </p>
        <p className={cn("mx-4 mt-2 mr-10 rounded-card rounded-bl-none border border-border bg-card p-3", ROW)} style={row(6)}>
          Confirmed. See you at 11:00.
        </p>
      </div>
    ),
  },
  {
    text: "If an earlier slot opens, the waiting list offers it to you first.",
    tilt: 4,
    screen: (
      <div className="flex h-full flex-col text-[11px]">
        <Top title="Waiting list" />
        <div className={cn("mx-4 rounded-card border border-primary bg-card p-3 shadow-[0_0_28px_-8px_var(--primary)]", ROW)} style={row(0)}>
          <p className="flex items-center gap-1.5 font-medium">
            <span aria-hidden="true" className="size-2 rounded-full bg-ring shadow-[0_0_8px_1px_var(--ring)]" />
            A slot has opened
          </p>
          <p className="mt-2 text-[22px] leading-none font-bold tabular-nums">Today, 15:30</p>
          <p className="mt-1 text-muted-foreground">Held for you for 20 minutes</p>
          <span className="mt-3 block rounded-button bg-primary py-2.5 text-center font-semibold text-primary-foreground">Take it</span>
        </div>
        {["Tuesday 13 May, 11:00", "Thursday 15 May, 9:40"].map((line, i) => (
          <p key={line} className={cn("mx-4 mt-2 rounded-card border border-border px-3 py-2.5 text-muted-foreground", ROW)} style={row(2 + i)}>
            {line}
          </p>
        ))}
      </div>
    ),
  },
]

// ---------------------------------------------------------------------------

export type PhoneTourProps = {
  /** The steps, in order: a sentence and what the phone shows for it. */
  steps?: PhoneTourStep[]
  /** Seconds each step stays up before the next one plays. */
  stepSeconds?: number
  /** Move through the steps by itself. Off, it waits to be clicked. */
  autoplay?: boolean
  /** Which side the phone stands on when there is room for two columns. */
  side?: "right" | "left"
  /** Width of the phone in pixels. */
  phoneWidth?: number
  /** How strongly the shape behind the phone leans. 0 keeps it level. */
  lean?: number
  /** Colour of the shape on the odd steps. Any CSS colour. */
  shapeColor?: string
  /** Colour of the shape on the even steps. Any CSS colour. */
  secondColor?: string
  /** Show the list of steps. Off, the phone stands alone with its dots. */
  showSteps?: boolean
  className?: string
}

export function PhoneTour({
  steps = sampleSteps,
  stepSeconds = 4,
  autoplay = true,
  side = "right",
  phoneWidth = 240,
  lean = 1,
  shapeColor = "var(--primary)",
  secondColor = "var(--ring)",
  showSteps = true,
  className,
}: PhoneTourProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const phone = React.useRef<HTMLDivElement>(null)
  const bars = React.useRef<(HTMLSpanElement | null)[]>([])
  const reduced = useReducedMotion()
  const [at, setAt] = React.useState(0)
  const [paused, setPaused] = React.useState(false)
  const elapsed = React.useRef(0)
  const count = steps.length
  const now = Math.min(at, Math.max(count - 1, 0))
  const running = autoplay && !paused && !reduced && count > 1

  const fill = React.useCallback(
    (share: number) => {
      bars.current.forEach((bar, i) => {
        if (bar) bar.style.transform = `scaleX(${i < now ? 1 : i === now ? share : 0})`
      })
    },
    [now]
  )

  const go = React.useCallback((i: number) => {
    elapsed.current = 0
    setAt(i)
  }, [])

  useFrame(
    root,
    (_time, delta) => {
      elapsed.current += delta
      const share = clamp(elapsed.current / Math.max(stepSeconds, 0.5))
      fill(share)
      if (share >= 1) go((now + 1) % count)
    },
    running
  )

  // On a new step the bars catch up and the phone settles with a small spring.
  const first = React.useRef(true)
  React.useEffect(() => {
    fill(running ? clamp(elapsed.current / Math.max(stepSeconds, 0.5)) : 0)
    if (first.current) {
      first.current = false
      return
    }
    const el = phone.current
    if (!el || reduced || typeof el.animate !== "function") return
    const turn = ((steps[now]?.tilt ?? 0) >= 0 ? 1.2 : -1.2) * Math.min(lean, 2)
    const settle = el.animate(
      [
        { transform: "scale(0.965) rotate(0deg)" },
        { transform: `scale(1.012) rotate(${turn}deg)`, offset: 0.55 },
        { transform: "scale(1) rotate(0deg)" },
      ],
      { duration: 750, easing: EASE }
    )
    return () => settle.cancel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now])

  if (!count) return null
  const step = steps[now]
  const ease = (list: string) => (reduced ? "none" : list)
  const shape = now % 2 ? secondColor : shapeColor
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

  return (
    <div
      ref={root}
      className={cn(
        "grid w-full grid-cols-[minmax(0,1fr)] items-center gap-x-12 gap-y-8 text-foreground",
        showSteps ? "md:grid-cols-2" : "justify-items-center",
        className
      )}
    >
      {showSteps ? (
        <ol className={cn("m-0 grid list-none gap-5 p-0 max-md:order-2", side === "left" && "md:order-2")}>
          {steps.map((item, i) => {
            const on = i === now
            return (
              <li
                key={i}
                className="flex gap-4"
                style={{
                  opacity: on ? 1 : 0.62,
                  transform: on ? "none" : "translateX(-6px)",
                  transition: ease(`opacity 700ms ${EASE}, transform 700ms ${EASE}`),
                }}
              >
                <span aria-hidden="true" className="pt-1 font-mono text-sm text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <button
                    type="button"
                    aria-current={on ? "step" : undefined}
                    onClick={() => go(i)}
                    className={cn("cursor-pointer rounded-button text-left text-xl leading-snug font-semibold tracking-tight text-balance md:text-2xl", focus)}
                  >
                    {item.text}
                  </button>
                  <div className="mt-3 flex h-8 items-center gap-3">
                    {on && autoplay && !reduced ? (
                      <button
                        type="button"
                        aria-label={paused ? "Play the tour" : "Pause the tour"}
                        aria-pressed={paused}
                        onClick={() => setPaused((value) => !value)}
                        className={cn("grid size-8 cursor-pointer place-items-center rounded-full border border-input bg-card transition-transform duration-200 active:scale-90 motion-reduce:transition-none", focus)}
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="currentColor">
                          {paused ? <path d="M2 1.2v7.6L8.6 5z" /> : <path d="M1 1h3v8H1zM6 1h3v8H6z" />}
                        </svg>
                      </button>
                    ) : null}
                    <span aria-hidden="true" className="h-1.5 w-24 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]">
                      <span
                        ref={(el) => {
                          bars.current[i] = el
                        }}
                        className="block h-full w-full origin-left rounded-full bg-[linear-gradient(90deg,var(--primary),var(--ring))]"
                        style={{ transform: `scaleX(${i < now ? 1 : 0})` }}
                      />
                    </span>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      ) : null}

      <div className="relative mx-auto grid max-w-full place-items-center py-6" style={{ width: phoneWidth * 1.75 }}>
        <div
          aria-hidden="true"
          className="absolute"
          style={{
            width: "94%",
            height: "78%",
            background: shape,
            borderRadius: OUTLINES[now % OUTLINES.length],
            boxShadow: `0 0 90px -10px color-mix(in oklab, ${shape} 70%, transparent)`,
            transform: `rotate(${(step.tilt ?? 0) * 1.6 * lean}deg)`,
            transition: ease(`background-color 900ms ${EASE}, box-shadow 900ms ${EASE}, border-radius 1200ms ${EASE}, transform 1200ms ${EASE}`),
          }}
        />
        <div
          ref={phone}
          aria-hidden="true"
          className="relative aspect-[9/19] max-w-full rounded-[2.6rem] border border-input bg-[color-mix(in_oklab,var(--foreground)_24%,var(--background))] p-2 shadow-[0_40px_80px_-30px_color-mix(in_oklab,var(--primary)_70%,transparent)]"
          style={{ width: phoneWidth }}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[2.15rem] bg-background">
            {steps.map((item, i) => {
              const on = i === now
              return (
                <div
                  key={i}
                  data-on={on}
                  className="group/screen absolute inset-0 bg-background text-left"
                  style={{
                    opacity: on ? 1 : 0,
                    visibility: on ? "visible" : "hidden",
                    filter: on ? "none" : "blur(10px)",
                    transform: on ? "scale(1)" : "scale(1.04)",
                    transition: ease(`opacity 650ms ${EASE}, filter 650ms ${EASE}, transform 900ms ${EASE}, visibility 0s ${on ? "0s" : "650ms"}`),
                  }}
                >
                  {item.screen}
                </div>
              )
            })}
            <span className="absolute top-2.5 left-1/2 h-4 w-[30%] -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_24%,var(--background))]" />
          </div>
        </div>
        {/* Where you are in the steps; any dot jumps there. */}
        <div className="absolute top-1/2 right-0 flex -translate-y-1/2 flex-col rounded-full border border-border bg-card py-1">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show step ${i + 1}`}
              aria-current={i === now ? "step" : undefined}
              onClick={() => go(i)}
              className={cn("grid w-6 cursor-pointer place-items-center rounded-full py-1", focus)}
            >
              <span
                className="block w-2 rounded-full bg-foreground transition-[height,opacity] duration-500 motion-reduce:transition-none"
                style={{ height: i === now ? 22 : 8, opacity: i === now ? 1 : 0.3 }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
