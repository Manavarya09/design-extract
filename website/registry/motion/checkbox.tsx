"use client"

// designlang motion: Checkbox.
// Written for the library; no third-party code.
// A checkbox that fills first and then draws its tick: the box takes its
// colour in 100ms and the tick is drawn from its short stroke to its long one,
// starting a moment later, so the two read as one quick gesture. Unchecking
// is quicker: the tick is pulled back and the fill goes together. It is the
// browser's own checkbox with its look replaced, so the keyboard, forms and
// screen readers get the real thing, and the motion is CSS only. With reduced
// motion the box and the tick change at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type MotionCheckboxProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** Milliseconds the box takes to fill. */
  duration?: number
  /** Milliseconds the tick takes to draw. */
  tickDuration?: number
  /** Milliseconds the tick waits after the fill starts. */
  delay?: number
  /** Milliseconds to uncheck. Keep it under the others. */
  exitDuration?: number
  /** The tick's curve, as CSS. An ease-out: it should start fast. */
  easing?: string
}

export function MotionCheckbox({ duration = 100, tickDuration = 150, delay = 50, exitDuration = 80, easing = "ease-out", className, style, ...props }: MotionCheckboxProps) {
  return (
    <span
      style={{ "--fill": `${duration}ms`, "--tick": `${tickDuration}ms`, "--wait": `${delay}ms`, "--out": `${exitDuration}ms`, "--ease": easing, ...style } as React.CSSProperties}
      className={cn("relative inline-grid size-5 shrink-0", className)}
    >
      <input
        {...props}
        type="checkbox"
        className={cn(
          "peer m-0 size-5 cursor-pointer appearance-none rounded-[min(var(--radius-button),0.375rem)] border border-input bg-background",
          // Unchecked: how long leaving takes. Checked: how long the fill takes. The edge
          // keeps its colour, so the box is found even where the accent is pale.
          "transition-[background-color] duration-(--out) ease-out checked:bg-primary checked:duration-(--fill) motion-reduce:transition-none",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
        )}
      />
      {/* The tick is one stroke of length 1; the offset says how much of it is still to draw. */}
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        data-motion-track=""
        className={cn(
          "pointer-events-none absolute inset-0 size-full text-primary-foreground [stroke-dasharray:1_1.1] [stroke-dashoffset:1.02]",
          "transition-[stroke-dashoffset] duration-(--out) ease-(--ease) motion-reduce:transition-none",
          "peer-checked:[stroke-dashoffset:0] peer-checked:delay-(--wait) peer-checked:duration-(--tick)"
        )}
      >
        <path d="M5.5 10.4l3 3.1 6-7" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
