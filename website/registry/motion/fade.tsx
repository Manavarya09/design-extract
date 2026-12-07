"use client"

// designlang motion: Fade.
// Written for the library; no third-party code.
// Something small appears where it stands and later goes, by opacity alone:
// a status chip, a saved note. The entrance is CSS (@starting-style); the
// kit's usePresence keeps the element in the page until the exit has played.
// Hide it mid-entrance, or show it again mid-exit, and the fade turns round
// from where it is. Shown from the first render, it is simply there: only
// later arrivals fade. Reduced motion keeps the fade, since nothing moves,
// and holds it to 150ms at most.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type FadeProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to appear. */
  duration?: number
  /** Milliseconds to go. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. Opacity reads well on ease-out or linear. */
  easing?: string
  /** The element to render: a div, or a span inside a line of text. */
  as?: "div" | "span"
  className?: string
}

export function Fade({ show, children, duration = 150, exitDuration = 100, easing = "ease-out", as = "div", className }: FadeProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(show, ref)
  // Only something that was away arrives; what the page opens with is still.
  const arrives = React.useRef(!show)
  if (!show) arrives.current = true
  if (!mounted) return null
  const Tag = as as "div"
  return (
    <Tag
      ref={ref}
      data-state={state}
      data-motion-track=""
      aria-hidden={state === "closed" ? true : undefined}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing } as React.CSSProperties}
      className={cn(
        "transition-opacity duration-(--in) ease-(--ease)",
        "data-[state=closed]:opacity-0 data-[state=closed]:duration-(--out)",
        arrives.current && "starting:opacity-0",
        "motion-reduce:duration-[min(var(--in),150ms)] motion-reduce:data-[state=closed]:duration-[min(var(--out),150ms)]",
        className
      )}
    >
      {children}
    </Tag>
  )
}
