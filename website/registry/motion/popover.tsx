"use client"

// designlang motion: Origin-aware popover.
// Written for the library; no third-party code.
// A popover that grows out of the button that opened it: it starts at 95% of
// its size with transform-origin on the corner nearest the button, and fades.
// It leaves the same way in less time. The motion is two CSS transitions;
// @starting-style gives the entrance and the kit's usePresence keeps the
// panel in the page until the exit has played, so pressing the button again
// mid-flight turns it round from where it is. With reduced motion it fades
// and does not change size. It is placed with plain CSS beside its button
// (no collision handling): choose the side and the alignment yourself.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence, useReducedMotion } from "./lib/motion"

export type OriginPopoverProps = {
  /** The button's label. */
  label: React.ReactNode
  /** The panel's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Which side of the button the panel sits on. */
  side?: "bottom" | "top"
  /** Which edge of the button the panel lines up with. */
  align?: "start" | "end"
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The size it grows from, where 1 is full size. Never 0. */
  scale?: number
  /** Classes for the button. */
  buttonClassName?: string
  className?: string
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

// Where the panel sits, and the corner it grows from: the one touching the button.
const PLACE = {
  "bottom-start": "top-full left-0 mt-2 origin-top-left",
  "bottom-end": "top-full right-0 mt-2 origin-top-right",
  "top-start": "bottom-full left-0 mb-2 origin-bottom-left",
  "top-end": "bottom-full right-0 mb-2 origin-bottom-right",
}

export function OriginPopover({
  label,
  title,
  children,
  open: held,
  onOpenChange,
  side = "bottom",
  align = "start",
  duration = 150,
  exitDuration = 100,
  easing = "cubic-bezier(0, 0, 0, 1)",
  scale = 0.95,
  buttonClassName,
  className,
}: OriginPopoverProps) {
  const id = React.useId()
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(false)
  const open = held ?? own
  const root = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, panel)
  // Focus goes into the panel only when a person opened it from the button.
  const asked = React.useRef(false)

  const set = React.useCallback(
    (next: boolean) => {
      if (held === undefined) setOwn(next)
      onOpenChange?.(next)
    },
    [held, onOpenChange]
  )

  React.useEffect(() => {
    const el = panel.current
    if (open) {
      if (!asked.current || !el) return
      asked.current = false
      const first = el.querySelector<HTMLElement>(FOCUSABLE) || el
      first.focus({ preventScroll: true })
    } else if (el && el.contains(document.activeElement)) {
      // Closing with focus inside: hand it back to the button.
      button.current?.focus({ preventScroll: true })
    }
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.stopPropagation()
      set(false)
    }
    const onPress = (event: PointerEvent) => {
      if (root.current && event.target instanceof Node && !root.current.contains(event.target)) set(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPress)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPress)
    }
  }, [open, set])

  return (
    <div
      ref={root}
      className="relative inline-block"
      // Tabbing out of the panel closes it.
      onBlur={(event) => {
        if (open && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) set(false)
      }}
    >
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={mounted ? `${id}-panel` : undefined}
        onClick={() => {
          asked.current = !open
          set(!open)
        }}
        className={cn(
          "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          buttonClassName
        )}
      >
        {label}
      </button>
      {mounted ? (
        <div
          ref={panel}
          id={`${id}-panel`}
          role="dialog"
          aria-labelledby={`${id}-title`}
          tabIndex={-1}
          inert={!open}
          data-state={state}
          data-motion-track=""
          style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--from": reduced ? "1" : String(scale) } as React.CSSProperties}
          className={cn(
            "absolute z-20 w-72 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-popover p-4 text-popover-foreground shadow-xl outline-none",
            PLACE[`${side}-${align}`],
            // Open: where it rests, and how long arriving takes.
            "scale-100 opacity-100 transition-[opacity,scale] duration-(--in) ease-(--ease)",
            // Where it arrives from.
            "starting:scale-(--from) starting:opacity-0",
            // Closed: where it leaves to, and how long leaving takes.
            "data-[state=closed]:pointer-events-none data-[state=closed]:scale-(--from) data-[state=closed]:opacity-0 data-[state=closed]:duration-(--out)",
            className
          )}
        >
          <h3 id={`${id}-title`} className="text-sm font-pack-heading">
            {title}
          </h3>
          <div className="mt-3 text-sm">{children}</div>
        </div>
      ) : null}
    </div>
  )
}
