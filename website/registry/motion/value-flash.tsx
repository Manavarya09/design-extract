"use client"

// designlang motion: Value flash.
// Written for the library; no third-party code.
// A value that tints the moment it changes and lets the tint fade, so the eye
// is drawn to what is new in a table of numbers. The new value is shown at
// once; only a tint layer behind it and a small arrow beside it (up or down,
// for numbers) are animated, both in opacity, through the kit so slow motion
// reaches them. A second change mid-fade starts the tint again from full.
// Nothing flashes on first paint. The tint and arrow are decoration: say what
// changed in a status line of your own. With reduced motion the tint appears
// at once, stays for the same length of time and leaves with a short fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, prefersReducedMotion } from "./lib/motion"

export type ValueFlashProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The value. A change in it sets off the flash. */
  value: string | number
  /** What to show, when it is not the value as it is. */
  children?: React.ReactNode
  /** Milliseconds the tint takes to fade. */
  duration?: number
  /** The curve of the fade, as CSS. */
  easing?: string
  /** How strong the tint is at the start, from 0 to 1. */
  strength?: number
}

export function ValueFlash({ value, children, duration = 800, easing = "ease-out", strength = 0.3, className, ...props }: ValueFlashProps) {
  const tint = React.useRef<HTMLSpanElement>(null)
  const arrow = React.useRef<SVGSVGElement>(null)
  const before = React.useRef(value)
  const running = React.useRef<(Animation | null)[]>([])
  const feel = React.useRef({ duration, easing, strength })
  feel.current = { duration, easing, strength }

  React.useEffect(() => {
    const was = before.current
    if (Object.is(was, value)) return
    before.current = value
    for (const a of running.current) a?.cancel()
    const { duration, easing, strength } = feel.current
    // Reduced motion: no long fade. Hold, then leave quickly.
    const still = prefersReducedMotion()
    const hold = still ? Math.max(1 - 150 / Math.max(duration, 150), 0) : 0
    const frames = (from: number) => (still ? [{ opacity: from }, { opacity: from, offset: hold }, { opacity: 0 }] : [{ opacity: from }, { opacity: 0 }])
    const timing = { duration: Math.max(duration, 1), easing: still ? "linear" : easing }
    const numbers = typeof was === "number" && typeof value === "number"
    if (arrow.current) arrow.current.style.rotate = numbers && value < was ? "180deg" : "0deg"
    running.current = [animate(tint.current, frames(strength), timing), numbers ? animate(arrow.current, frames(1), timing) : null]
  }, [value])
  React.useEffect(() => () => running.current.forEach((a) => a?.cancel()), [])

  return (
    <span {...props} className={cn("relative isolate flex items-center justify-end gap-1.5", className)}>
      <span ref={tint} data-motion-track="" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-primary opacity-0" />
      <svg ref={arrow} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3 shrink-0 opacity-0">
        <path d="M6 10V2M2.5 5.5L6 2l3.5 3.5" />
      </svg>
      <span>{children ?? value}</span>
    </span>
  )
}
