"use client"

// designlang motion: Radio.
// Written for the library; no third-party code.
// A radio button whose dot grows in from half size as the ring fills, while
// the dot of the one that was chosen before shrinks away in less time, so the
// choice is seen to move. It is the browser's own radio input with its look
// replaced: give a set the same name and the arrow keys, forms and screen
// readers work as they always do. The motion is CSS only. With reduced motion
// the dot is there, or gone, at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type MotionRadioProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** Milliseconds the dot takes to arrive. */
  duration?: number
  /** Milliseconds the previous dot takes to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The size the dot grows from, where 1 is full size. Never 0. */
  scale?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
}

export function MotionRadio({ duration = 150, exitDuration = 100, scale = 0.5, easing = "ease-out", className, style, ...props }: MotionRadioProps) {
  return (
    <span
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--from": String(scale), "--ease": easing, ...style } as React.CSSProperties}
      className={cn("relative inline-grid size-5 shrink-0 place-items-center", className)}
    >
      <input
        {...props}
        type="radio"
        className={cn(
          "peer m-0 size-5 cursor-pointer appearance-none rounded-full border border-input bg-background [grid-area:1/1]",
          "transition-[background-color] duration-(--out) ease-out checked:bg-primary checked:duration-(--in) motion-reduce:transition-none",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
        )}
      />
      <span
        aria-hidden="true"
        data-motion-track=""
        className={cn(
          "pointer-events-none size-2 rounded-full bg-primary-foreground [grid-area:1/1]",
          // Not chosen: where the dot leaves to. Chosen: where it rests.
          "scale-(--from) opacity-0 transition-[scale,opacity] duration-(--out) ease-(--ease) motion-reduce:transition-none",
          "peer-checked:scale-100 peer-checked:opacity-100 peer-checked:duration-(--in)"
        )}
      />
    </span>
  )
}
