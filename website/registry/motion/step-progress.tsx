"use client"

// designlang motion: Step progress.
// Written for the library; no third-party code.
// The steps of a short flow. Moving on fills the line to the next step from
// left to right, and when the line gets there the step's marker pops: a
// filled disc grows over the outline with a small overshoot. Going back is
// quicker and has no order: the disc and the line leave together. The line
// is scaled, not resized, and the sequence is two CSS transitions, the second
// delayed by the length of the first, so going back mid-fill turns the line
// round before the marker has moved. With reduced motion the line and the
// marker change at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type StepProgressProps = {
  /** The steps' names, in order. */
  steps: string[]
  /** The current step, counted from 0. */
  value: number
  /** Milliseconds the line takes to fill. */
  duration?: number
  /** Milliseconds the marker's pop takes, once the line has arrived. */
  popDuration?: number
  /** Milliseconds to go back a step. Keep it under the fill. */
  exitDuration?: number
  /** The line's curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}

const TIMED = "duration-(--out) ease-out motion-reduce:transition-none"

export function StepProgress({ steps, value, duration = 300, popDuration = 150, exitDuration = 150, easing = "ease-out", label = "Progress", className }: StepProgressProps) {
  const current = Math.min(Math.max(value, 0), steps.length - 1)
  return (
    <ol
      aria-label={label}
      style={{ "--fill": `${duration}ms`, "--pop": `${popDuration}ms`, "--out": `${exitDuration}ms`, "--ease": easing } as React.CSSProperties}
      className={cn("flex", className)}
    >
      {steps.map((step, i) => {
        const reached = i <= current
        const last = i === steps.length - 1
        return (
          <li key={step} aria-current={i === current ? "step" : undefined} className={cn("min-w-0", last ? "flex-none" : "flex-1")}>
            <div className="flex items-center">
              <span aria-hidden="true" className="relative grid size-7 shrink-0 place-items-center rounded-full border border-input bg-background text-xs font-medium text-muted-foreground tabular-nums">
                {i + 1}
                {/* The disc that pops over the outline once the line has reached it. */}
                <span
                  data-on={reached}
                  className={cn(
                    "absolute -inset-px grid scale-50 place-items-center rounded-full bg-primary text-primary-foreground opacity-0 transition-[scale,opacity]",
                    TIMED,
                    "data-[on=true]:scale-100 data-[on=true]:opacity-100 data-[on=true]:delay-(--fill) data-[on=true]:duration-(--pop) data-[on=true]:ease-[cubic-bezier(0.3,1.4,0.6,1)]"
                  )}
                >
                  {i < current ? (
                    <svg viewBox="0 0 16 16" className="size-3.5">
                      <path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
              </span>
              {last ? null : (
                <span aria-hidden="true" className="mx-2 h-0.5 min-w-3 flex-1 overflow-hidden rounded-full bg-border">
                  <span
                    data-on={i < current}
                    {...(i === 0 ? { "data-motion-track": "" } : null)}
                    className={cn("block h-full origin-left scale-x-0 rounded-full bg-primary transition-[scale]", TIMED, "data-[on=true]:scale-x-100 data-[on=true]:duration-(--fill) data-[on=true]:ease-(--ease)")}
                  />
                </span>
              )}
            </div>
            <span
              data-on={reached}
              className={cn("mt-2 block truncate pr-2 text-xs font-medium text-muted-foreground transition-[color]", TIMED, "data-[on=true]:text-foreground data-[on=true]:delay-(--fill) data-[on=true]:duration-(--pop)")}
            >
              <span className="sr-only">{i < current ? "Done: " : i === current ? "Now: " : "To do: "}</span>
              {step}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
