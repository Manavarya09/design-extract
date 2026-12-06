"use client"

// designlang motion: Focus ring.
// Written for the library; no third-party code.
// A button whose focus ring is there on the very frame the keyboard reaches
// it, and then steps out from the edge by two pixels in a tenth of a second.
// CSS only. The ring's colour and width are never transitioned, so it is
// never late and never faint; only outline-offset moves, which costs no
// layout. It shows for keyboard focus (:focus-visible), not for a mouse
// press, and it goes at once when focus leaves. At rest there is no outline
// at all, so forced-colours modes draw nothing extra. With reduced motion
// the ring appears already in place.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FocusRingProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Pixels between the edge and the ring once it has settled. */
  distance?: number
  /** Milliseconds the ring takes to step out. 0 puts it there at once. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Show the ring, wherever focus is. */
  focused?: boolean
}

export function FocusRing({ distance = 2, duration = 100, easing = "ease-out", focused, className, style, children, ...props }: FocusRingProps) {
  return (
    <button
      type="button"
      {...props}
      data-focused={focused ? "" : undefined}
      data-motion-track=""
      style={{ "--gap": `${distance}px`, "--t": `${duration}ms`, "--ease": easing, ...style } as React.CSSProperties}
      className={cn(
        "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground",
        // Only the offset is transitioned. The ring itself is on or off.
        "outline-offset-0 transition-[outline-offset] duration-(--t) ease-(--ease) motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-(--gap) focus-visible:outline-ring",
        "data-focused:outline-2 data-focused:outline-offset-(--gap) data-focused:outline-ring",
        className
      )}
    >
      {children}
    </button>
  )
}
