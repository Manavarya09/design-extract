"use client"

// designlang motion: Tooltip.
// Written for the library; no third-party code.
// A button whose name appears above it after the pointer has rested on it.
// The motion is CSS: the wait is the transition's delay, the arrival a short
// fade from just under full size, growing from the edge nearest the button,
// and the exit a quicker fade with no wait. Tooltips hand off: while one is
// showing, or just after (a timer on the kit's clock), the next button's
// tooltip is there at once, with no wait and no animation, and the old one
// is gone in the same frame. Keyboard focus shows it without the wait. With
// reduced motion it fades and does not grow.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, usePresence, useReducedMotion } from "./lib/motion"

export type TooltipProps = {
  /** The tooltip's words. They are also the button's name for screen readers. */
  label: string
  /** What the button shows: an icon. */
  children: React.ReactNode
  onClick?: () => void
  /** Shows it whatever the pointer is doing, when you hold the state yourself. */
  open?: boolean
  /** Which side of the button it sits on. */
  side?: "top" | "bottom"
  /** Milliseconds the pointer rests before it shows. */
  delay?: number
  /** Milliseconds to fade in. */
  duration?: number
  /** Milliseconds to fade out. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The size it grows from, where 1 is full size. */
  scale?: number
  /** Milliseconds after one tooltip closes during which the next opens at once. */
  handoff?: number
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// One page, one conversation: which tooltip is showing, and whether the
// person is still "in tooltips" (one was open a moment ago).
type Member = { vanish(): void }
const group: { owner: Member | null; warm: boolean; cool: (() => void) | null } = { owner: null, warm: false, cool: null }

export function Tooltip({
  label,
  children,
  onClick,
  open: held,
  side = "top",
  delay = 400,
  duration = 125,
  exitDuration = 80,
  easing = "ease-out",
  scale = 0.97,
  handoff = 300,
  className,
}: TooltipProps) {
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(false)
  // No wait: it was asked for from the keyboard, or handed off from a neighbour.
  const [eager, setEager] = React.useState(false)
  const [instant, setInstant] = React.useState(false)
  const open = held ?? own
  const waits = held === undefined && !eager && delay > 0
  const tip = React.useRef<HTMLSpanElement>(null)
  const me = React.useRef<Member>({ vanish: () => setInstant(true) })
  const { mounted, state } = usePresence(open, tip)

  const show = (now: boolean) => {
    setEager(now)
    setOwn(true)
  }
  const hide = () => setOwn(false)

  // The handoff. Opening while the group is warm: be there at once and tell
  // the one before to go at once. Otherwise the group warms when this one
  // starts to show. Closing: the group stays warm for a moment.
  useIsoEffect(() => {
    const self = me.current
    const take = () => {
      group.cool?.()
      group.cool = null
      group.owner = self
      group.warm = true
    }
    if (!open) {
      if (group.owner !== self) return
      setInstant(false)
      group.cool?.()
      group.cool = after(handoff, () => {
        group.warm = false
        group.owner = null
        group.cool = null
      })
      return
    }
    const warm = group.warm && group.owner !== self
    if (warm) group.owner?.vanish()
    setInstant(warm)
    if (warm || !waits) return take()
    // Still waiting: it counts as showing once its fade begins.
    const el = tip.current
    if (!el) return
    el.addEventListener("transitionstart", take)
    return () => el.removeEventListener("transitionstart", take)
  }, [open, handoff, waits])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOwn(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          // Pressing is acting: the name is no longer wanted.
          hide()
          onClick?.()
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") show(group.warm)
        }}
        onPointerLeave={hide}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) show(true)
        }}
        onBlur={hide}
        className={cn(
          "inline-flex size-9 cursor-pointer items-center justify-center rounded-button border border-input bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          className
        )}
      >
        {children}
      </button>
      {mounted ? (
        <span
          ref={tip}
          // The button already carries the words as its name.
          aria-hidden="true"
          data-state={state}
          data-side={side}
          data-instant={instant ? "" : undefined}
          data-motion-track=""
          style={{ "--wait": `${waits ? delay : 0}ms`, "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--from": reduced ? "1" : String(scale) } as React.CSSProperties}
          className={cn(
            "pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-button bg-foreground px-2.5 py-1 text-xs font-medium whitespace-nowrap text-background shadow-md",
            side === "top" ? "bottom-full mb-2 origin-bottom" : "top-full mt-2 origin-top",
            // Open: where it rests, how long the pointer must rest first, and how long arriving takes.
            "scale-100 opacity-100 transition-[opacity,scale] delay-(--wait) duration-(--in) ease-(--ease)",
            // Where it arrives from.
            "starting:scale-(--from) starting:opacity-0",
            // Closed: a quicker fade, and no shrinking on the way out.
            "data-[state=closed]:opacity-0 data-[state=closed]:delay-0 data-[state=closed]:duration-(--out)",
            // Handed off from a neighbour: there, or gone, in one frame.
            "data-instant:transition-none"
          )}
        >
          {label}
        </span>
      ) : null}
    </span>
  )
}
