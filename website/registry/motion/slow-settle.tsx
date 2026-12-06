"use client"

// designlang motion: Slow settle.
// Written for the library; no third-party code.
// A large picture arrives already in motion: it starts a little enlarged
// under a veil of the page's own colour, the veil lifts, and the picture goes
// on easing back to its own size for a couple of seconds after it can be
// seen. The long tail is the point: the page feels as if it is still coming
// to rest. Leaving, the veil comes back quickly and the picture resets
// behind it, unseen. Only scale and opacity are animated, in CSS transitions.
// With reduced motion the veil fades and the picture does not change size.

import * as React from "react"

import { cn } from "@/lib/utils"

export type SlowSettleProps = {
  /** Whether it is shown. */
  show: boolean
  /** The picture. It should fill the frame. */
  children: React.ReactNode
  /** Milliseconds the picture takes to come to rest. */
  duration?: number
  /** Milliseconds the veil takes to lift. */
  veil?: number
  /** Milliseconds to cover it again. */
  exitDuration?: number
  /** The size the picture starts at, where 1 is its own size. */
  zoom?: number
  /** The curve of the settling, as CSS. A long, soft ease-out. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}

export function SlowSettle({ show, children, duration = 2400, veil = 900, exitDuration = 400, zoom = 1.16, easing = "cubic-bezier(0.22, 1, 0.36, 1)", className }: SlowSettleProps) {
  return (
    <div
      data-state={show ? "open" : "closed"}
      style={{ "--in": `${duration}ms`, "--veil": `${veil}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--zoom": String(zoom) } as React.CSSProperties}
      className={cn("group/settle relative overflow-hidden", className)}
    >
      <div
        data-motion-track=""
        className={cn(
          // Closed: back to the enlarged size, at once, after the veil has covered it.
          "size-full scale-(--zoom) transition-[scale] delay-(--out) duration-0 will-change-transform",
          "group-data-[state=open]/settle:scale-100 group-data-[state=open]/settle:delay-0 group-data-[state=open]/settle:duration-(--in) group-data-[state=open]/settle:ease-(--ease)",
          "motion-reduce:scale-100 motion-reduce:transition-none"
        )}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 bg-background transition-opacity duration-(--out) ease-linear",
          "group-data-[state=open]/settle:opacity-0 group-data-[state=open]/settle:duration-(--veil) group-data-[state=open]/settle:ease-[cubic-bezier(0.33,0,0.67,1)]",
          "motion-reduce:duration-150 motion-reduce:group-data-[state=open]/settle:duration-150"
        )}
      />
    </div>
  )
}
