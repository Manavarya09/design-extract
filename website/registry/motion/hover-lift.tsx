"use client"

// designlang motion: Hover lift.
// Written for the library; no third-party code.
// A card that rises a few pixels under the pointer. CSS only. The button is
// the part that listens and it never moves, so the card cannot slide out from
// under a pointer resting on its bottom edge and flicker; the face inside it
// is what rises. The deeper shadow is a second layer that is always drawn and
// only fades in, so no box-shadow is animated. It answers hover on devices
// that have a pointer that hovers, and keyboard focus everywhere. With
// reduced motion the card stays where it is and the edge and shadow appear at
// once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HoverLiftProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Pixels the card rises. */
  distance?: number
  /** Milliseconds to rise. */
  duration?: number
  /** Milliseconds to settle back. Keep it under the rise. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Show it lifted, whatever the pointer is doing. */
  hovered?: boolean
}

export function HoverLift({ distance = 3, duration = 180, exitDuration = 130, easing = "ease-out", hovered, className, style, children, ...props }: HoverLiftProps) {
  return (
    <button
      type="button"
      {...props}
      data-hovered={hovered ? "" : undefined}
      style={{ "--lift": `${-distance}px`, "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, ...style } as React.CSSProperties}
      className="group block w-full cursor-pointer rounded-card text-left outline-none"
    >
      <span
        data-motion-track=""
        className={cn(
          "relative block rounded-card border border-border bg-card text-card-foreground",
          // At rest: how long settling back takes.
          "transition-[translate] duration-(--out) ease-(--ease) motion-reduce:transition-none",
          // Lifted: by the pointer, by the keyboard, or because it was asked to be.
          "group-hover:duration-(--in) group-focus-visible:duration-(--in) group-data-hovered:duration-(--in)",
          "motion-safe:group-hover:translate-y-(--lift) motion-safe:group-focus-visible:translate-y-(--lift) motion-safe:group-data-hovered:translate-y-(--lift)",
          "group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring",
          className
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-px rounded-card opacity-0 shadow-lg ring-1 ring-foreground/25",
            "transition-opacity duration-(--out) ease-(--ease) motion-reduce:transition-none",
            "group-hover:opacity-100 group-hover:duration-(--in) group-focus-visible:opacity-100 group-focus-visible:duration-(--in) group-data-hovered:opacity-100 group-data-hovered:duration-(--in)"
          )}
        />
        <span className="relative block">{children}</span>
      </span>
    </button>
  )
}
