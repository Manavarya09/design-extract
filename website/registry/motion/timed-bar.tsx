"use client"

// designlang motion: Timed bar.
// Written for the library; no third-party code.
// A toast with a thin bar along its foot that shows how long it has left.
// The bar empties at a steady rate: it is a clock, and a clock that eased
// would lie about the time remaining. The bar is the timer, not a picture of
// one: the toast is dismissed when the bar's animation ends, so the two can
// never disagree. Pointing at the toast or moving focus into it pauses the
// bar where it is, and it carries on from there afterwards. The bar is one
// Web Animation on scale, run through the kit so slow motion reaches it; the
// toast itself arrives and leaves on CSS transitions. With reduced motion
// the bar does not shrink: it dims at the same steady rate, and the toast
// fades.
//
// The region fills the bottom of its nearest positioned ancestor. Pass
// className="fixed" to pin it to the screen instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, animate, usePresence, useReducedMotion } from "./lib/motion"

export type TimedBarProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** A second, quieter line. */
  description?: string
  /** One button, such as Undo. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds the toast stays, which is how long the bar takes to empty. */
  lifetime?: number
  /** The bar's thickness in pixels. */
  thickness?: number
  className?: string
}

export function TimedBar({ open, onOpenChange, title, description, action, lifetime = 4000, thickness = 2, className }: TimedBarProps) {
  const reduced = useReducedMotion()
  const ref = React.useRef<HTMLDivElement>(null)
  const bar = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, ref)
  const [held, setHeld] = React.useState(false)
  const live = React.useRef({ held, onOpenChange })
  live.current = { held, onOpenChange }
  const running = React.useRef<Animation | null>(null)

  // The countdown. It starts when the toast opens and freezes where it is as the toast leaves.
  React.useEffect(() => {
    if (!open || lifetime <= 0) return
    if (bar.current) {
      bar.current.style.scale = ""
      bar.current.style.opacity = ""
    }
    const frames = reduced ? [{ opacity: 1 }, { opacity: 0.25 }] : [{ scale: "1 1" }, { scale: "0 1" }]
    const animation = animate(bar.current, frames, { duration: lifetime, easing: "linear", fill: "forwards" })
    running.current = animation
    // Where there are no Web Animations the kit's clock keeps the time.
    if (!animation) return after(lifetime, () => live.current.onOpenChange(false))
    if (live.current.held) animation.pause()
    let current = true
    animation.finished.then(
      () => {
        if (current) live.current.onOpenChange(false)
      },
      () => {}
    )
    return () => {
      current = false
      // Keep the bar where it has got to while the toast leaves. The animation
      // itself must end, or the toast would wait for it and never go.
      const el = bar.current
      if (el) {
        const now = getComputedStyle(el)
        el.style.scale = now.scale
        el.style.opacity = now.opacity
      }
      animation.cancel()
    }
  }, [open, lifetime, reduced])

  // Pointing at it, or focus inside it, stops the clock.
  React.useEffect(() => {
    const animation = running.current
    if (!animation || !open || animation.playState === "finished") return
    if (held) animation.pause()
    else animation.play()
  }, [held, open])
  React.useEffect(() => {
    if (!mounted) setHeld(false)
  }, [mounted])

  return (
    // The live region is always in the page, so what arrives in it is announced.
    <div role="status" aria-live="polite" className={cn("pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center p-4 sm:justify-end", className)}>
      {mounted ? (
        <div
          ref={ref}
          data-state={state}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false)
          }}
          className={cn(
            "pointer-events-auto relative flex w-full max-w-88 items-center gap-3 overflow-hidden rounded-card border border-border bg-popover py-3 pr-3 pl-3.5 text-popover-foreground shadow-lg",
            "transition-[translate,opacity] duration-400 ease-[ease] starting:translate-y-full starting:opacity-0",
            "data-[state=closed]:translate-y-full data-[state=closed]:opacity-0 data-[state=closed]:duration-200",
            "motion-reduce:translate-y-0! motion-reduce:duration-150 motion-reduce:starting:translate-y-0!"
          )}
        >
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
          <div ref={bar} aria-hidden="true" data-motion-track="" style={{ height: thickness }} className="absolute inset-x-0 bottom-0 origin-left bg-primary" />
        </div>
      ) : null}
    </div>
  )
}
