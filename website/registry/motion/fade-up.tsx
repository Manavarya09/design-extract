"use client"

// designlang motion: Fade up.
// Written for the library; no third-party code.
// Content arrives with a small rise: it fades in while it travels up a few
// pixels, and leaves by the same path in less time. The entrance is CSS
// (@starting-style); the kit's usePresence keeps the element in the page
// until the exit has played. Hide it mid-rise and it turns round from where
// it is. Shown from the first render, it is simply there. With reduced
// motion it fades and does not travel.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type FadeUpProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Pixels it rises. Small: 8 to 12. */
  distance?: number
  className?: string
}

export function FadeUp({ show, children, duration = 220, exitDuration = 150, easing = "cubic-bezier(0, 0, 0, 1)", distance = 10, className }: FadeUpProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(show, ref)
  // Only something that was away arrives; what the page opens with is still.
  const arrives = React.useRef(!show)
  if (!show) arrives.current = true
  if (!mounted) return null
  return (
    <div
      ref={ref}
      data-state={state}
      data-motion-track=""
      aria-hidden={state === "closed" ? true : undefined}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--rise": `${distance}px` } as React.CSSProperties}
      className={cn(
        "transition-[opacity,translate] duration-(--in) ease-(--ease)",
        // Leaving: back down the way it came.
        "data-[state=closed]:translate-y-(--rise) data-[state=closed]:opacity-0 data-[state=closed]:duration-(--out)",
        // Where it arrives from.
        arrives.current && "starting:translate-y-(--rise) starting:opacity-0",
        // With reduced motion it fades, briefly, and stays where it is.
        "motion-reduce:transition-opacity motion-reduce:duration-[min(var(--in),150ms)] motion-reduce:data-[state=closed]:translate-y-0 motion-reduce:data-[state=closed]:duration-[min(var(--out),150ms)] motion-reduce:starting:translate-y-0",
        className
      )}
    >
      {children}
    </div>
  )
}
