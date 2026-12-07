"use client"

// designlang motion: Blur in.
// Written for the library; no third-party code.
// Text or a picture resolves into focus: it fades in while a few pixels of
// blur clear, and leaves the same way in half the time. Nothing travels, so
// it suits content that should arrive quietly where it will be read. The
// entrance is CSS (@starting-style); the kit's usePresence keeps the element
// in the page until the exit has played, and reversing mid-flight turns
// round from where it is. Shown from the first render, it is simply there.
// With reduced motion it fades and is never blurred.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type BlurInProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to come into focus. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Pixels of blur it starts with. 4 to 8. */
  blur?: number
  className?: string
}

export function BlurIn({ show, children, duration = 300, exitDuration = 150, easing = "ease-out", blur = 6, className }: BlurInProps) {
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
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--blur": `${blur}px` } as React.CSSProperties}
      className={cn(
        "blur-[0px] transition-[opacity,filter] duration-(--in) ease-(--ease)",
        // Leaving: back out of focus.
        "data-[state=closed]:opacity-0 data-[state=closed]:blur-(--blur) data-[state=closed]:duration-(--out)",
        // Where it arrives from.
        arrives.current && "starting:opacity-0 starting:blur-(--blur)",
        // With reduced motion it fades, briefly, and stays sharp.
        "motion-reduce:transition-opacity motion-reduce:duration-[min(var(--in),150ms)] motion-reduce:data-[state=closed]:blur-[0px] motion-reduce:data-[state=closed]:duration-[min(var(--out),150ms)] motion-reduce:starting:blur-[0px]",
        className
      )}
    >
      {children}
    </div>
  )
}
