"use client"

// designlang motion: Side drawer.
// Written for the library; no third-party code.
// A navigation drawer that slides in from the side of the box it is in, over
// a scrim. It arrives on a decelerating curve, fast at first and settling
// late, and leaves in two thirds of the time on an accelerating one, so it
// is out of the way at once. CSS only: @starting-style gives the entrance, a
// transition on data-state the exit, and the kit keeps the drawer in the
// page until the exit has played. Close it mid-entrance and it turns round
// from where it is. With reduced motion the drawer does not slide; it fades
// in and out in 150ms.
//
// It fills its nearest positioned ancestor (give that overflow: clip). Pass
// className="fixed" to cover the screen instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type SideDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The drawer's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** The side it comes from. */
  side?: "left" | "right"
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve it arrives on, as CSS. A decelerating one. */
  easing?: string
  /** The curve it leaves on, as CSS. An accelerating one. */
  exitEasing?: string
  className?: string
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

export function SideDrawer({
  open,
  onOpenChange,
  title,
  children,
  side = "left",
  duration = 300,
  exitDuration = 200,
  easing = "cubic-bezier(0.05, 0.7, 0.1, 1)",
  exitEasing = "cubic-bezier(0.3, 0, 0.8, 0.15)",
  className,
}: SideDrawerProps) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, root)

  // Focus goes in when a person opens it and back to where it was on close.
  const opener = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    if (open) {
      if (!document.hasFocus()) return
      opener.current = document.activeElement as HTMLElement | null
      panel.current?.focus({ preventScroll: true })
      return
    }
    const back = opener.current
    opener.current = null
    const at = document.activeElement
    if (back && (!at || at === document.body || panel.current?.contains(at))) back.focus({ preventScroll: true })
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      onOpenChange(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, onOpenChange])

  // Tab stays inside the drawer.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Tab" || !panel.current) return
    const stops = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const at = document.activeElement
    if (!stops.length) event.preventDefault()
    else if (event.shiftKey && (at === stops[0] || at === panel.current)) {
      event.preventDefault()
      stops[stops.length - 1].focus({ preventScroll: true })
    } else if (!event.shiftKey && at === stops[stops.length - 1]) {
      event.preventDefault()
      stops[0].focus({ preventScroll: true })
    }
  }

  if (!mounted) return null
  return (
    <div
      ref={root}
      data-state={state}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--ease-out": exitEasing, "--from": side === "left" ? "-100%" : "100%" } as React.CSSProperties}
      className={cn(
        "group absolute inset-0 z-10 flex data-[state=closed]:pointer-events-none",
        side === "right" && "justify-end",
        // With reduced motion the whole drawer fades and nothing slides.
        "motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:ease-out motion-reduce:starting:opacity-0 motion-reduce:data-[state=closed]:opacity-0",
        className
      )}
    >
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className="absolute inset-0 bg-background/70 transition-opacity duration-(--in) ease-linear group-data-[state=closed]:opacity-0 group-data-[state=closed]:duration-(--out) starting:opacity-0 motion-reduce:transition-none motion-reduce:starting:opacity-100 motion-reduce:group-data-[state=closed]:opacity-100"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        data-motion-track=""
        onKeyDown={onKeyDown}
        className={cn(
          "relative flex h-full w-64 max-w-[80%] flex-col border-border bg-popover text-popover-foreground shadow-xl outline-none",
          side === "left" ? "border-r" : "border-l",
          // Arriving: the decelerating curve.
          "transition-[translate] duration-(--in) ease-(--ease) starting:translate-x-(--from)",
          // Leaving: sooner, on the accelerating curve.
          "group-data-[state=closed]:translate-x-(--from) group-data-[state=closed]:duration-(--out) group-data-[state=closed]:ease-(--ease-out)",
          "motion-reduce:translate-x-0! motion-reduce:transition-none motion-reduce:starting:translate-x-0!"
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border py-2.5 pr-2.5 pl-5">
          <h2 id={`${id}-title`} className="min-w-0 truncate text-sm font-pack-heading">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => onOpenChange(false)}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-button text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2.5">{children}</div>
      </div>
    </div>
  )
}
