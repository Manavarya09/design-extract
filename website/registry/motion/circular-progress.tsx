"use client"

// designlang motion: Circular progress.
// Written for the library; no third-party code.
// A ring that fills toward each new value. The arc is one circle whose path
// length is called 1, so the part that is drawn is simply the value as a
// fraction; a change in it is a CSS transition on stroke-dashoffset, and a
// value that arrives mid-flight redirects the same transition. Whatever you
// put inside (a count, a percentage) sits in the middle and changes at once.
// It is a progressbar with its values. With reduced motion the arc is at
// each new value at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type CircularProgressProps = Omit<React.ComponentProps<"div">, "role"> & {
  /** How far along, from 0 to max. */
  value: number
  /** The value that means finished. */
  max?: number
  /** The ring's name for screen readers. */
  label: string
  /** The value in words, such as "4 of 6 checked in". */
  valueText?: string
  /** Milliseconds the arc takes to reach each new value. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The ring's width and height in pixels. */
  size?: number
  /** The stroke's width in pixels. */
  thickness?: number
}

export function CircularProgress({
  value,
  max = 100,
  label,
  valueText,
  duration = 300,
  easing = "cubic-bezier(0.2, 0, 0, 1)",
  size = 88,
  thickness = 8,
  className,
  style,
  children,
  ...props
}: CircularProgressProps) {
  const now = Math.min(Math.max(value, 0), max)
  const part = max > 0 ? now / max : 0
  const radius = (size - thickness) / 2
  const circle = { cx: size / 2, cy: size / 2, r: radius, fill: "none", strokeWidth: thickness }

  return (
    <div
      {...props}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={now}
      aria-valuetext={valueText}
      style={{ width: size, height: size, "--mo-duration": `${duration}ms`, "--mo-easing": easing, ...style } as React.CSSProperties}
      className={cn("relative grid shrink-0 place-items-center", className)}
    >
      {/* Turned a quarter back, so the arc starts at the top. */}
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <circle {...circle} className="stroke-foreground/15" />
        <circle
          {...circle}
          data-motion-track=""
          pathLength={1}
          strokeDasharray="1 1"
          strokeLinecap="round"
          style={{ strokeDashoffset: 1 - part }}
          className={cn(
            "stroke-primary motion-reduce:transition-none",
            // At nothing the round end would still show as a dot: it is hidden once the arc has run back.
            part === 0
              ? "opacity-0 [transition:stroke-dashoffset_var(--mo-duration)_var(--mo-easing),opacity_0ms_linear_var(--mo-duration)]"
              : "opacity-100 [transition:stroke-dashoffset_var(--mo-duration)_var(--mo-easing)]"
          )}
        />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  )
}
