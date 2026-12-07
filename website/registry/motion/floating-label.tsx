"use client"

// designlang motion: Floating label.
// Written for the library; no third-party code.
// A text field whose label sits where the text will go and, when the field
// takes focus or holds a value, moves up and shrinks to make room. Only the
// label's translate and scale change, so the field never changes size and
// nothing around it moves. It is CSS only: the label follows the input's own
// :focus and :placeholder-shown, so it is right for typed, pasted and
// autofilled values alike. With reduced motion the label is in its new place
// at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FloatingFieldProps = Omit<React.ComponentProps<"input">, "placeholder"> & {
  /** The field's name. It is the label, and what a screen reader says. */
  label: string
  /** Milliseconds the label takes to move. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The label's size when it has moved up, where 1 is its resting size. */
  scale?: number
  /** Pixels the label moves up. */
  distance?: number
}

export function FloatingField({ label, duration = 150, easing = "cubic-bezier(0.2, 0, 0, 1)", scale = 0.75, distance = 12, id, className, style, ...props }: FloatingFieldProps) {
  const uid = React.useId()
  const field = id ?? uid
  return (
    <div
      style={{ "--move": `${duration}ms`, "--ease": easing, "--small": String(scale), "--up": `calc(-50% - ${distance}px)`, ...style } as React.CSSProperties}
      className={cn("relative", className)}
    >
      <input
        type="text"
        {...props}
        id={field}
        // One space: an empty field then matches :placeholder-shown and shows nothing.
        placeholder=" "
        className="peer h-14 w-full min-w-0 rounded-button border border-input bg-background px-3.5 pt-5 pb-1 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
      />
      <label
        htmlFor={field}
        data-motion-track=""
        className={cn(
          "pointer-events-none absolute top-1/2 left-3.5 max-w-[calc(100%-1.75rem)] origin-left -translate-y-1/2 truncate text-base text-muted-foreground",
          "transition-[translate,scale,color] duration-(--move) ease-(--ease) motion-reduce:transition-none",
          // Up and small while the field has focus, a value, or a value the browser filled in.
          "peer-focus:translate-y-(--up) peer-focus:scale-(--small) peer-focus:text-foreground",
          "peer-[:not(:placeholder-shown)]:translate-y-(--up) peer-[:not(:placeholder-shown)]:scale-(--small)",
          "peer-autofill:translate-y-(--up) peer-autofill:scale-(--small)"
        )}
      >
        {label}
      </label>
    </div>
  )
}
