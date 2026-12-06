"use client"

// designlang motion: Ease out.
// Written for the library; no third-party code.
// A wrapper for anything that arrives or answers the user. While `show` is
// false its children wait a little way off; when it turns true they travel
// home on an ease-out curve: fast at once, so the answer is felt on the same
// frame, then slowing to a stop. It is one CSS transition on translate and
// opacity, so turning `show` off mid-flight turns the children round from
// where they are. They leave on the same curve in three quarters of the time.
// With reduced motion nothing travels: a fading wrapper fades in place in
// 150ms or less, and one that does not fade is simply there.

import * as React from "react"

import { cn } from "@/lib/utils"

export type EaseOutProps = {
  /** True: the children are home. False: they wait `distance` away. */
  show: boolean
  /** Milliseconds to arrive. 150 to 250 suits most interface. */
  duration?: number
  /** Milliseconds to leave. Three quarters of the arrival unless you say. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** How far off the children wait: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** Fade as well as travel, and be hidden while away. */
  fade?: boolean
  children?: React.ReactNode
  className?: string
}

export function EaseOut({
  show,
  duration = 200,
  exitDuration,
  easing = "cubic-bezier(0, 0, 0, 1)",
  distance = 16,
  axis = "y",
  fade = true,
  children,
  className,
}: EaseOutProps) {
  const away = typeof distance === "number" ? `${distance}px` : distance
  return (
    <div
      data-state={show ? "shown" : "away"}
      data-motion-track=""
      style={
        {
          "--mo-duration": `${duration}ms`,
          "--mo-exit": `${exitDuration ?? Math.round(duration * 0.75)}ms`,
          "--mo-easing": easing,
          "--mo-away": axis === "x" ? `${away} 0` : `0 ${away}`,
        } as React.CSSProperties
      }
      className={cn(
        // Away: where it waits, and how long leaving takes.
        "transition-[translate,opacity,visibility] duration-(--mo-exit) ease-(--mo-easing) data-[state=away]:[translate:var(--mo-away)]",
        // Home: how long arriving takes.
        "data-[state=shown]:duration-(--mo-duration)",
        fade
          ? "data-[state=away]:invisible data-[state=away]:opacity-0 motion-reduce:transition-[opacity,visibility] motion-reduce:ease-linear motion-reduce:[transition-duration:min(var(--mo-exit),150ms)]! motion-reduce:[translate:none]!"
          : "motion-reduce:transition-none",
        className
      )}
    >
      {children}
    </div>
  )
}
