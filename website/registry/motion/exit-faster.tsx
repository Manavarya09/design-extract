"use client"

// designlang motion: Exit faster than enter.
// Written for the library; no third-party code.
// A wrapper for anything that comes and goes: a panel, a popover, a banner.
// Its children arrive in `duration` milliseconds and leave in a share of
// that, three quarters unless you say. Arriving is watched, so it gets the
// time; by the time something leaves, the person has already looked away,
// and a slow exit only holds them up. It is one CSS transition on translate
// and opacity with two durations, so turning `show` off mid-arrival turns
// the children round from where they are. With reduced motion nothing
// travels: the children fade in place in 150ms or less.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ExitFasterProps = {
  /** True: the children are in. False: they are away, and hidden. */
  show: boolean
  /** Milliseconds to arrive. */
  duration?: number
  /** The exit as a share of the arrival: 0.75 leaves in three quarters of the time. Keep it at 1 or under. */
  exitShare?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Pixels the children travel as they arrive, downward. */
  distance?: number
  children?: React.ReactNode
  className?: string
}

export function ExitFaster({
  show,
  duration = 200,
  exitShare = 0.75,
  easing = "cubic-bezier(0, 0, 0, 1)",
  distance = 8,
  children,
  className,
}: ExitFasterProps) {
  return (
    <div
      data-state={show ? "shown" : "away"}
      data-motion-track=""
      style={
        {
          "--mo-duration": `${duration}ms`,
          "--mo-exit": `${Math.round(duration * exitShare)}ms`,
          "--mo-easing": easing,
          "--mo-away": `0 ${-distance}px`,
        } as React.CSSProperties
      }
      className={cn(
        // Away: where it leaves to, and how long leaving takes.
        "transition-[translate,opacity,visibility] duration-(--mo-exit) ease-(--mo-easing) data-[state=away]:invisible data-[state=away]:[translate:var(--mo-away)] data-[state=away]:opacity-0",
        // In: how long arriving takes.
        "data-[state=shown]:duration-(--mo-duration)",
        // With reduced motion it fades and does not travel.
        "motion-reduce:transition-[opacity,visibility] motion-reduce:ease-linear motion-reduce:[transition-duration:min(var(--mo-exit),150ms)]! motion-reduce:[translate:none]!",
        className
      )}
    >
      {children}
    </div>
  )
}
