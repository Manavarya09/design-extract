"use client"

// designlang motion: Toast in.
// Written for the library; no third-party code.
// A toast that slides in from the edge it lives on, from its own height
// away, with a fade, and leaves the same way in half the time. CSS only: the
// entrance is @starting-style, the exit a transition on data-state, and the
// kit keeps the toast in the page until the exit has played. Dismiss it
// mid-entrance and it turns round from where it is. It is a status message:
// it is announced politely and never takes focus. Its lifetime is counted on
// the kit's clock and waits while the pointer or focus is on it. With reduced
// motion it fades and does not move.
//
// The region fills the bottom of its nearest positioned ancestor. Pass
// className="fixed" to pin it to the screen instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, usePresence, useReducedMotion } from "./lib/motion"

export type ToastProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** A second, quieter line. */
  description?: string
  /** One button, such as Undo. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Milliseconds it stays before it leaves by itself. 0 keeps it until dismissed. */
  lifetime?: number
  /** The edge it comes from. */
  edge?: "bottom" | "top"
  className?: string
}

export function Toast({
  open,
  onOpenChange,
  title,
  description,
  action,
  duration = 400,
  exitDuration = 200,
  easing = "ease",
  lifetime = 4000,
  edge = "bottom",
  className,
}: ToastProps) {
  const reduced = useReducedMotion()
  const ref = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, ref)
  const [held, setHeld] = React.useState(false)

  React.useEffect(() => {
    if (!open || held || lifetime <= 0) return
    return after(lifetime, () => onOpenChange(false))
  }, [open, held, lifetime, onOpenChange])
  React.useEffect(() => {
    if (!mounted) setHeld(false)
  }, [mounted])

  return (
    // The live region is always in the page, so what arrives in it is announced.
    <div
      role="status"
      aria-live="polite"
      className={cn("pointer-events-none absolute inset-x-0 z-10 flex justify-center p-4 sm:justify-end", edge === "top" ? "top-0" : "bottom-0", className)}
    >
      {mounted ? (
        <div
          ref={ref}
          data-state={state}
          data-edge={edge}
          data-motion-track=""
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          style={{ "--in": `${reduced ? Math.min(duration, 150) : duration}ms`, "--out": `${reduced ? Math.min(exitDuration, 150) : exitDuration}ms`, "--ease": easing } as React.CSSProperties}
          className={cn(
            "pointer-events-auto flex w-full max-w-88 items-center gap-3 rounded-card border border-border bg-popover py-3 pr-2 pl-3.5 text-popover-foreground shadow-lg",
            // At rest, and how long arriving takes.
            "transition-[translate,opacity] duration-(--in) ease-(--ease)",
            // Where it arrives from: its own height toward its edge.
            "starting:translate-y-full starting:opacity-0 data-[edge=top]:starting:-translate-y-full",
            // Where it leaves to, and how long leaving takes.
            "data-[state=closed]:translate-y-full data-[state=closed]:opacity-0 data-[state=closed]:duration-(--out) data-[edge=top]:data-[state=closed]:-translate-y-full",
            // With reduced motion it fades in place.
            "motion-reduce:translate-y-0! motion-reduce:starting:translate-y-0!"
          )}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground">
            <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">{title}</p>
            {description ? <p className="text-muted-foreground">{description}</p> : null}
          </div>
          {action ? (
            <button
              type="button"
              onClick={action.onClick}
              className="h-8 shrink-0 cursor-pointer rounded-button border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {action.label}
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => onOpenChange(false)}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-button text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  )
}
