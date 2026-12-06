"use client"

// designlang motion: Scale in.
// Written for the library; no third-party code.
// A chip or small card grows in from just under full size while it fades,
// and leaves the same way in less time. It never grows from nothing: 0.95 is
// enough to read as arriving. It grows from the corner nearest whatever
// called it (the origin prop). The entrance is CSS (@starting-style); the
// kit's usePresence keeps the element in the page until the exit has played,
// and reversing mid-flight turns round from where it is. Shown from the
// first render, it is simply there. With reduced motion it fades and does
// not change size.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type ScaleInProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The size it grows from, where 1 is full size. 0.9 or more; never 0. */
  scale?: number
  /** The point it grows from, as CSS transform-origin: the side its trigger is on. */
  origin?: string
  className?: string
}

export function ScaleIn({ show, children, duration = 150, exitDuration = 100, easing = "cubic-bezier(0, 0, 0, 1)", scale = 0.95, origin = "center", className }: ScaleInProps) {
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
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--from": String(scale), transformOrigin: origin } as React.CSSProperties}
      className={cn(
        "transition-[opacity,scale] duration-(--in) ease-(--ease)",
        // Leaving: back to the size it came from.
        "data-[state=closed]:scale-(--from) data-[state=closed]:opacity-0 data-[state=closed]:duration-(--out)",
        // Where it arrives from.
        arrives.current && "starting:scale-(--from) starting:opacity-0",
        // With reduced motion it fades, briefly, and keeps its size.
        "motion-reduce:transition-opacity motion-reduce:duration-[min(var(--in),150ms)] motion-reduce:data-[state=closed]:scale-100 motion-reduce:data-[state=closed]:duration-[min(var(--out),150ms)] motion-reduce:starting:scale-100",
        className
      )}
    >
      {children}
    </div>
  )
}
