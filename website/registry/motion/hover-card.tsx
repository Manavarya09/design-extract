"use client"

// designlang motion: Hover card.
// Written for the library; no third-party code.
// A preview that appears beside a name after the pointer has paused on it,
// and stays long enough for the pointer to travel into it. It is patient on
// purpose: a long wait before it opens, so passing over the name shows
// nothing, and a shorter wait before it closes. Both waits are the delays of
// two CSS transitions, so they slow down with everything else; the arrival
// is a fade from 96% growing out of the name's corner, the exit a quicker
// fade. Coming back before it has gone cancels the exit where it is. Keyboard
// focus opens it without the wait. With reduced motion it fades and does not
// grow; the waits are unchanged.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence, useReducedMotion } from "./lib/motion"

export type HoverCardProps = {
  /** What is hovered: a name, as a rule. */
  label: React.ReactNode
  /** What the card shows. */
  children: React.ReactNode
  /** The card's name for screen readers. */
  cardLabel?: string
  onClick?: () => void
  /** Shows it whatever the pointer is doing, when you hold the state yourself. */
  open?: boolean
  /** Which side of the name the card sits on. */
  side?: "bottom" | "top"
  /** Milliseconds the pointer rests on the name before the card opens. */
  delay?: number
  /** Milliseconds the card stays after the pointer has left. */
  closeDelay?: number
  /** Milliseconds to fade in. */
  duration?: number
  /** Milliseconds to fade out. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The size it grows from, where 1 is full size. */
  scale?: number
  className?: string
}

export function HoverCard({
  label,
  children,
  cardLabel,
  onClick,
  open: held,
  side = "bottom",
  delay = 600,
  closeDelay = 300,
  duration = 150,
  exitDuration = 100,
  easing = "cubic-bezier(0, 0, 0, 1)",
  scale = 0.96,
  className,
}: HoverCardProps) {
  const id = React.useId()
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(false)
  // No wait: it was asked for from the keyboard.
  const [eager, setEager] = React.useState(false)
  // Whether it can be seen yet. Until then the pointer passes through it.
  const [seen, setSeen] = React.useState(false)
  const open = held ?? own
  const card = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, card)
  const waits = held === undefined && !eager

  React.useEffect(() => {
    const el = card.current
    if (!mounted || !el) {
      setSeen(false)
      return
    }
    const show = () => setSeen(true)
    if (!waits || delay <= 0) show()
    el.addEventListener("transitionstart", show)
    return () => el.removeEventListener("transitionstart", show)
  }, [mounted, waits, delay])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOwn(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <span
      className="relative inline-block"
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return
        setEager(false)
        setOwn(true)
      }}
      onPointerLeave={() => setOwn(false)}
      onFocus={(event) => {
        if (!(event.target instanceof HTMLElement) || !event.target.matches(":focus-visible")) return
        setEager(true)
        setOwn(true)
      }}
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setOwn(false)
      }}
    >
      <button
        type="button"
        aria-describedby={mounted && seen ? `${id}-card` : undefined}
        onClick={onClick}
        className={cn(
          "cursor-pointer rounded-sm text-left font-medium text-foreground underline decoration-border decoration-1 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          className
        )}
      >
        {label}
      </button>
      {mounted ? (
        <div
          ref={card}
          id={`${id}-card`}
          role="group"
          aria-label={cardLabel}
          data-state={state}
          data-motion-track=""
          style={
            {
              "--wait": `${waits ? delay : 0}ms`,
              "--stay": `${held === undefined ? closeDelay : 0}ms`,
              "--in": `${duration}ms`,
              "--out": `${exitDuration}ms`,
              "--ease": easing,
              "--from": reduced ? "1" : String(scale),
            } as React.CSSProperties
          }
          className={cn(
            "absolute left-0 z-20 w-72 max-w-[calc(100vw-6.5rem)] rounded-card border border-border bg-popover p-4 text-left text-sm font-normal text-popover-foreground shadow-xl",
            side === "bottom" ? "top-full mt-2 origin-top-left" : "bottom-full mb-2 origin-bottom-left",
            seen ? "pointer-events-auto" : "pointer-events-none",
            // Open: where it rests, how long the pointer must pause first, and how long arriving takes.
            "scale-100 opacity-100 transition-[opacity,scale] delay-(--wait) duration-(--in) ease-(--ease)",
            // Where it arrives from.
            "starting:scale-(--from) starting:opacity-0",
            // Closed: it stays a moment, then fades without shrinking.
            "data-[state=closed]:opacity-0 data-[state=closed]:delay-(--stay) data-[state=closed]:duration-(--out)"
          )}
        >
          {children}
        </div>
      ) : null}
    </span>
  )
}
