"use client"

// designlang motion: Staggered rise.
// Written for the library; no third-party code.
// A row of things arrives in turn: each rises a short way into place and
// fades in, a beat after the one before, on a long ease-out. The fade is
// over in the first half of the rise, so nothing is seen through for long.
// They leave together and quickly, sinking a little as they fade. Only
// translate and opacity are animated, in CSS transitions. With reduced
// motion they fade together and do not move.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion } from "./lib/motion"

export type RiseInProps = {
  /** Whether the children are shown. */
  show: boolean
  /** Each child is wrapped, and rises in turn. */
  children: React.ReactNode
  /** Milliseconds each one takes to rise. */
  duration?: number
  /** Milliseconds they take to leave, together. */
  exitDuration?: number
  /** Milliseconds between one setting off and the next. */
  stagger?: number
  /** How far each one rises, in pixels at the default text size. */
  distance?: number
  /** The curve of the rise, as CSS. */
  easing?: string
  /** Lays the children out: a grid or a flex row. */
  className?: string
}

export function RiseIn({ show, children, duration = 1000, exitDuration = 350, stagger = 110, distance = 48, easing = "cubic-bezier(0.16, 1, 0.3, 1)", className }: RiseInProps) {
  const reduced = useReducedMotion()
  return (
    <div className={className} style={{ "--in": `${duration}ms`, "--fade": `${Math.round(duration * 0.5)}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--far": `${distance / 16}rem` } as React.CSSProperties}>
      {React.Children.toArray(children).map((child, i) => (
        <div
          key={i}
          data-state={show ? "open" : "closed"}
          data-motion-track={i === 0 ? "" : undefined}
          inert={!show}
          style={{ transitionDelay: `${show && !reduced ? i * stagger : 0}ms` }}
          className={cn(
            "min-w-0 translate-y-(--far) opacity-0 transition-[translate,opacity] duration-(--out) ease-[cubic-bezier(0.5,0,0.9,0.3)] will-change-transform",
            "data-[state=open]:translate-y-0 data-[state=open]:opacity-100 data-[state=open]:[transition:translate_var(--in)_var(--ease),opacity_var(--fade)_linear]",
            "motion-reduce:translate-y-0 motion-reduce:[transition:opacity_150ms_linear] motion-reduce:data-[state=open]:[transition:opacity_150ms_linear]"
          )}
        >
          {child}
        </div>
      ))}
    </div>
  )
}
