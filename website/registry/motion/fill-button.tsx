"use client"

// designlang motion: Liquid fill button.
// Written for the library; no third-party code.
// An outlined button that fills on hover or keyboard focus: a second layer in
// the filled colours, with the same label, is uncovered by a circle growing
// from under the bottom edge, so the fill arrives with a curved, rising
// front and the label changes colour exactly where the front passes. Moving
// away drains it faster. A press nudges the whole button smaller. Only
// clip-path and scale are animated, in CSS transitions, so it turns round
// mid-fill. With reduced motion the fill fades in and out instead.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FillButtonProps = {
  /** The label. */
  children: string
  /** Milliseconds to fill. */
  duration?: number
  /** Milliseconds to drain. Keep it under the fill. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  className?: string
} & Omit<React.ComponentProps<"button">, "children">

export function FillButton({ children, duration = 700, exitDuration = 450, easing = "cubic-bezier(0.16, 1, 0.3, 1)", className, type = "button", ...rest }: FillButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, ...rest.style } as React.CSSProperties}
      className={cn(
        "group/fill relative inline-flex h-12 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-foreground px-7 text-sm font-medium text-foreground transition-[scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:active:scale-100",
        className
      )}
    >
      {children}
      <span
        aria-hidden="true"
        data-motion-track=""
        className={cn(
          "absolute inset-0 grid place-items-center bg-foreground text-background [clip-path:circle(0%_at_50%_150%)] transition-[clip-path,opacity] duration-(--out) ease-[cubic-bezier(0.5,0,0.9,0.4)]",
          "group-hover/fill:[clip-path:circle(160%_at_50%_150%)] group-hover/fill:duration-(--in) group-hover/fill:ease-(--ease) group-focus-visible/fill:[clip-path:circle(160%_at_50%_150%)] group-focus-visible/fill:duration-(--in) group-focus-visible/fill:ease-(--ease)",
          "motion-reduce:[clip-path:none] motion-reduce:opacity-0 motion-reduce:duration-150 motion-reduce:ease-linear motion-reduce:group-hover/fill:[clip-path:none] motion-reduce:group-hover/fill:opacity-100 motion-reduce:group-focus-visible/fill:[clip-path:none] motion-reduce:group-focus-visible/fill:opacity-100"
        )}
      >
        {children}
      </span>
    </button>
  )
}
