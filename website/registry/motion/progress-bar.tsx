"use client"

// designlang motion: Progress bar.
// Written for the library; no third-party code.
// A bar that eases toward each new value instead of jumping to it. The fill
// is as wide as the track and is scaled along x from its left edge, so only
// a transform is animated; a value that arrives mid-flight turns the same
// transition toward the new place. The bar never travels backwards: a lower
// value is ignored, and a value of 0 starts a new job, which puts the bar
// back at the start at once. It is a progressbar with its values, so screen
// readers hear the numbers. With reduced motion the fill is at each new value
// at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ProgressBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** How far along, from 0 to max. */
  value: number
  /** The value that means finished. */
  max?: number
  /** The bar's name for screen readers. */
  label: string
  /** The value in words, such as "2 of 5 forms", when a percentage would not say enough. */
  valueText?: string
  /** Milliseconds the bar takes to reach each new value. */
  duration?: number
  /** The curve, as CSS. An ease-out: it should set off at once. */
  easing?: string
}

export function ProgressBar({
  value,
  max = 100,
  label,
  valueText,
  duration = 250,
  easing = "ease-out",
  className,
  style,
  ...props
}: ProgressBarProps) {
  const given = Math.min(Math.max(value, 0), max)
  // The furthest the bar has been in this job. Zero starts a new job.
  const [far, setFar] = React.useState(given)
  const shown = given === 0 ? 0 : Math.max(far, given)
  if (shown !== far) setFar(shown)
  const part = max > 0 ? shown / max : 0

  return (
    <div
      {...props}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={shown}
      aria-valuetext={valueText}
      style={{ "--mo-duration": `${duration}ms`, "--mo-easing": easing, ...style } as React.CSSProperties}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-foreground/15", className)}
    >
      <div
        data-motion-track=""
        style={{ scale: `${part} 1` }}
        className={cn(
          "h-full w-full origin-left bg-primary transition-[scale] duration-(--mo-duration) ease-(--mo-easing) motion-reduce:transition-none",
          // Back to the start for a new job: at once, never as a journey backwards.
          shown === 0 && "transition-none"
        )}
      />
    </div>
  )
}
