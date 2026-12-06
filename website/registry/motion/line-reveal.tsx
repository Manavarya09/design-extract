"use client"

// designlang motion: Line reveal.
// Written for the library; no third-party code.
// A headline arrives one line at a time. Each line sits in a mask exactly its
// own height and rises into it from below, a beat after the line above, on a
// long exponential ease-out: quick to appear, then a slow, soft landing. It
// leaves faster, sinking back under the mask from the last line up. Only
// translate moves, in CSS transitions, so turning it round mid-flight carries
// on from where each line is. You break the lines yourself, so they are the
// lines the reader sees. With reduced motion the lines fade and do not move.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion } from "./lib/motion"

export type LineRevealProps = {
  /** The headline, one entry a line. */
  lines: string[]
  /** Whether it is shown. */
  show: boolean
  as?: "h1" | "h2" | "h3" | "p"
  /** Milliseconds each line takes to rise. */
  duration?: number
  /** Milliseconds each line takes to leave. Keep it under the rise. */
  exitDuration?: number
  /** Milliseconds between one line setting off and the next. */
  stagger?: number
  /** The curve of the rise, as CSS. A long ease-out. */
  easing?: string
  className?: string
}

export function LineReveal({ lines, show, as: Tag = "h2", duration = 1100, exitDuration = 500, stagger = 90, easing = "cubic-bezier(0.16, 1, 0.3, 1)", className }: LineRevealProps) {
  const reduced = useReducedMotion()
  return (
    <Tag className={className} style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing } as React.CSSProperties}>
      {lines.map((line, i) => (
        // The mask: a little deeper than the line, so descenders are not cut.
        <span key={i} className="-mb-[0.16em] block overflow-hidden pb-[0.16em]">
          <span
            data-state={show ? "open" : "closed"}
            data-motion-track={i === 0 ? "" : undefined}
            style={{ transitionDelay: `${reduced ? 0 : show ? i * stagger : (lines.length - 1 - i) * Math.min(stagger, 40)}ms` }}
            className={cn(
              "block translate-y-[125%] transition-[translate,opacity] duration-(--out) ease-[cubic-bezier(0.7,0,0.84,0)] will-change-transform",
              "data-[state=open]:translate-y-0 data-[state=open]:duration-(--in) data-[state=open]:ease-(--ease)",
              "motion-reduce:translate-y-0 motion-reduce:opacity-0 motion-reduce:duration-150 motion-reduce:ease-linear motion-reduce:data-[state=open]:opacity-100"
            )}
          >
            {line}
            {i < lines.length - 1 ? " " : ""}
          </span>
        </span>
      ))}
    </Tag>
  )
}
