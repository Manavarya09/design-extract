"use client"

// designlang motion: Clip reveal.
// Written for the library; no third-party code.
// A panel is wiped open along one edge. The panel itself does not move or
// change size: clip-path uncovers it from the edge it hangs from, and covers
// it again, faster, when it closes. So the contents stay put and are simply
// shown, which reads as a blind being drawn. The entrance is CSS
// (@starting-style); the kit's usePresence keeps the panel in the page until
// the exit has played, and reversing mid-flight turns round from where it
// is. Shown from the first render, it is simply there. With reduced motion
// it fades in and out and nothing is wiped.
// The panel is clipped 4px outside its own box on three sides, so a focus
// ring on its edge still shows; a shadow wider than that is cut.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type ClipRevealProps = {
  /** Whether it is open. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to open. */
  duration?: number
  /** Milliseconds to close. Keep it under the opening. */
  exitDuration?: number
  /** The curve, as CSS. A strong ease-out: quick to start, slow to finish. */
  easing?: string
  /** The edge it opens from: the one its trigger is on. */
  edge?: "top" | "right" | "bottom" | "left"
  id?: string
  className?: string
}

// Open: nothing cut. Closed: everything cut away up to the edge it opens from.
const OPEN = {
  top: "inset(-4px -4px 0% -4px)",
  right: "inset(-4px -4px -4px 0%)",
  bottom: "inset(0% -4px -4px -4px)",
  left: "inset(-4px 0% -4px -4px)",
}
const SHUT = {
  top: "inset(-4px -4px 100% -4px)",
  right: "inset(-4px -4px -4px 100%)",
  bottom: "inset(100% -4px -4px -4px)",
  left: "inset(-4px 100% -4px -4px)",
}

export function ClipReveal({ show, children, duration = 350, exitDuration = 200, easing = "cubic-bezier(0.05, 0.7, 0.1, 1)", edge = "top", id, className }: ClipRevealProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(show, ref)
  // Only something that was away arrives; what the page opens with is still.
  const arrives = React.useRef(!show)
  if (!show) arrives.current = true
  if (!mounted) return null
  return (
    <div
      ref={ref}
      id={id}
      data-state={state}
      data-motion-track=""
      inert={state === "closed"}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--open": OPEN[edge], "--shut": SHUT[edge] } as React.CSSProperties}
      className={cn(
        "[clip-path:var(--open)] transition-[clip-path] duration-(--in) ease-(--ease)",
        // Closing: covered again, toward the same edge.
        "data-[state=closed]:[clip-path:var(--shut)] data-[state=closed]:duration-(--out) data-[state=closed]:ease-[cubic-bezier(0.3,0,1,1)]",
        // Where it opens from.
        arrives.current && "starting:[clip-path:var(--shut)]",
        // With reduced motion nothing is wiped: it fades, briefly.
        "motion-reduce:transition-opacity motion-reduce:duration-[min(var(--in),150ms)] motion-reduce:data-[state=closed]:[clip-path:var(--open)] motion-reduce:data-[state=closed]:opacity-0 motion-reduce:data-[state=closed]:duration-[min(var(--out),150ms)]",
        arrives.current && "motion-reduce:starting:[clip-path:var(--open)] motion-reduce:starting:opacity-0",
        className
      )}
    >
      {children}
    </div>
  )
}
