"use client"

// designlang motion: Emphasized pair.
// Written for the library; no third-party code.
// A wrapper for the few large arrivals a product has: a visit opening, a
// summary taking over the page. It uses two curves, not one. The children
// arrive on an emphasized decelerate, which covers most of the distance in
// the first moments and then takes its time settling, so the arrival has
// weight. They leave on an emphasized accelerate in under half the time: a
// brief hesitation, then gone. Both are CSS transitions on translate and
// opacity, so turning `show` off mid-arrival turns the children round from
// where they are. With reduced motion nothing travels: a fading wrapper
// fades in place in 150ms or less, and one that does not fade is simply
// there.

import * as React from "react"

import { cn } from "@/lib/utils"

export type EmphasizedPairProps = {
  /** True: the children are home. False: they wait `distance` away. */
  show: boolean
  /** Milliseconds to arrive. 400 to 500 for something large. */
  duration?: number
  /** Milliseconds to leave. About 200. */
  exitDuration?: number
  /** The arriving curve, as CSS. */
  easing?: string
  /** The leaving curve, as CSS. */
  exitEasing?: string
  /** How far off the children wait: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** Fade as well as travel, and be hidden while away. */
  fade?: boolean
  children?: React.ReactNode
  className?: string
}

export function EmphasizedPair({
  show,
  duration = 450,
  exitDuration = 200,
  easing = "cubic-bezier(0.05, 0.7, 0.1, 1)",
  exitEasing = "cubic-bezier(0.3, 0, 0.8, 0.15)",
  distance = 48,
  axis = "y",
  fade = true,
  children,
  className,
}: EmphasizedPairProps) {
  const away = typeof distance === "number" ? `${distance}px` : distance
  return (
    <div
      data-state={show ? "shown" : "away"}
      data-motion-track=""
      style={
        {
          "--mo-duration": `${duration}ms`,
          "--mo-exit": `${exitDuration}ms`,
          "--mo-easing": easing,
          "--mo-exit-easing": exitEasing,
          "--mo-away": axis === "x" ? `${away} 0` : `0 ${away}`,
        } as React.CSSProperties
      }
      className={cn(
        // Away: where it waits, and how it leaves.
        "transition-[translate,opacity,visibility] duration-(--mo-exit) ease-(--mo-exit-easing) data-[state=away]:[translate:var(--mo-away)]",
        // Home: how it arrives.
        "data-[state=shown]:duration-(--mo-duration) data-[state=shown]:ease-(--mo-easing)",
        fade
          ? "data-[state=away]:invisible data-[state=away]:opacity-0 motion-reduce:transition-[opacity,visibility] motion-reduce:[transition-duration:min(var(--mo-exit),150ms)]! motion-reduce:[transition-timing-function:linear]! motion-reduce:[translate:none]!"
          : "motion-reduce:transition-none",
        className
      )}
    >
      {children}
    </div>
  )
}
