"use client"

// designlang motion: Inline message.
// Written for the library; no third-party code.
// The line under a form field that says what is wrong with it. It opens by
// growing from no height while the words fade in, and closes faster. When
// the message changes while it is open the words are swapped where they
// stand: nothing closes, reopens or shifts as the person types. While it
// closes it keeps the words it had. CSS only: a grid row going from 0fr to
// 1fr, so the height never has to be measured, and it turns round mid-flight.
//
// This one animates a layout property, and the meta file says so: the fields
// below belong to the form, not to this component, so there is nothing of
// its own to move with a transform, and the row is a single line of text.
// With reduced motion the row is its full height at once and the words fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence, useReducedMotion } from "./lib/motion"

export type InlineMessageProps = {
  /** The id the field points at with aria-describedby. */
  id: string
  /** What is wrong, or nothing when the field is fine. */
  message?: string | null
  /** Milliseconds to open. */
  duration?: number
  /** Milliseconds to close. Keep it under the opening. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out. */
  easing?: string
  className?: string
}

export function InlineMessage({ id, message, duration = 180, exitDuration = 130, easing = "ease-out", className }: InlineMessageProps) {
  const reduced = useReducedMotion()
  const ref = React.useRef<HTMLDivElement>(null)
  const open = Boolean(message)
  // The words stay in the page until the row has closed, then go, so the
  // same message is announced again if it comes back.
  const { mounted, state } = usePresence(open, ref)
  const last = React.useRef(message)
  if (message) last.current = message

  return (
    // The live region is always in the page; what arrives in it is announced.
    <div
      ref={ref}
      aria-live="polite"
      data-state={state}
      data-motion-track=""
      style={{ "--in": `${reduced ? Math.min(duration, 150) : duration}ms`, "--out": `${reduced ? Math.min(exitDuration, 150) : exitDuration}ms`, "--ease": easing } as React.CSSProperties}
      className={cn(
        "group grid grid-rows-[0fr] transition-[grid-template-rows] duration-(--out) ease-(--ease) motion-reduce:transition-none",
        "data-[state=open]:grid-rows-[1fr] data-[state=open]:duration-(--in)",
        className
      )}
    >
      <div className="min-h-0 overflow-hidden">
        {mounted ? (
          <p
            id={id}
            className="flex items-start gap-1.5 pt-2 text-sm font-medium text-foreground opacity-0 transition-opacity duration-(--out) ease-(--ease) group-data-[state=open]:opacity-100 group-data-[state=open]:duration-(--in) starting:opacity-0"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 size-4 shrink-0">
              <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4.75v3.75M8 11v.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span>{message || last.current}</span>
          </p>
        ) : null}
      </div>
    </div>
  )
}
