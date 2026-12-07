"use client"

// designlang motion: Success state.
// Written for the library; no third-party code.
// A button that turns into a confirmed state and back. The fill changes
// colour, the label gives way to a tick that draws itself and a word, the
// button holds like that for a moment and then returns, quicker than it came.
// Both labels sit in one grid cell, so the button is as wide as the wider one
// throughout. Everything is a CSS transition (the tick is a stroke-dashoffset
// on a path of length 1), so it can be turned round mid-flight; the hold is a
// timer on the kit's clock. A status line tells screen readers it worked.
// With reduced motion the tick is simply there and the colours change with a
// short fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after } from "./lib/motion"

export type SuccessButtonProps = Omit<React.ComponentProps<"button">, "type"> & {
  /** True from the moment the action has worked. */
  done: boolean
  /** Called with false when the hold is over. */
  onDoneChange?: (done: boolean) => void
  /** The word shown beside the tick, and told to screen readers. */
  doneLabel?: string
  /** Milliseconds the fill and the labels take to change. */
  duration?: number
  /** Milliseconds the tick takes to draw. */
  draw?: number
  /** Milliseconds the confirmed state is held. */
  hold?: number
  /** Milliseconds the way back takes. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
}

export function SuccessButton({
  done,
  onDoneChange,
  doneLabel = "Done",
  duration = 150,
  draw = 250,
  hold = 1500,
  exitDuration = 200,
  easing = "cubic-bezier(0.2, 0, 0, 1)",
  className,
  style,
  onClick,
  children,
  ...props
}: SuccessButtonProps) {
  const back = React.useRef(onDoneChange)
  back.current = onDoneChange
  // Hold, then go back.
  React.useEffect(() => {
    if (!done) return
    return after(hold, () => back.current?.(false))
  }, [done, hold])

  const layer = "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity] duration-(--mo-time) ease-(--mo-easing) motion-reduce:duration-[min(var(--mo-time),150ms)]"
  return (
    <>
      <button
        {...props}
        type="button"
        aria-disabled={done || props["aria-disabled"] || undefined}
        onClick={(event) => {
          // Confirmed: there is nothing to do twice.
          if (done) return event.preventDefault()
          onClick?.(event)
        }}
        style={
          {
            "--mo-time": `${done ? duration : exitDuration}ms`,
            "--mo-draw": `${done ? draw : 0}ms`,
            // The tick sets off halfway through the colour change, and is put back only once it is out of sight.
            "--mo-wait": `${done ? duration / 2 : exitDuration}ms`,
            "--mo-easing": easing,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "inline-grid h-10 cursor-pointer place-items-center rounded-button px-4 text-sm font-medium",
          "transition-[background-color,color] duration-(--mo-time) ease-(--mo-easing) motion-reduce:duration-[min(var(--mo-time),150ms)]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          done ? "cursor-default bg-foreground text-background" : "bg-primary text-primary-foreground",
          className
        )}
      >
        <span aria-hidden={done || undefined} className={cn(layer, done ? "opacity-0" : "opacity-100")}>
          {children}
        </span>
        <span data-motion-track="" aria-hidden={!done || undefined} className={cn(layer, done ? "opacity-100" : "opacity-0")}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
            <path
              d="M3 8.5l3.2 3.2L13 4.8"
              pathLength={1}
              strokeDasharray="1 1"
              style={{ strokeDashoffset: done ? 0 : 1 }}
              className="transition-[stroke-dashoffset] delay-(--mo-wait) duration-(--mo-draw) ease-(--mo-easing) motion-reduce:transition-none"
            />
          </svg>
          {doneLabel}
        </span>
      </button>
      <span role="status" className="sr-only">
        {done ? doneLabel : ""}
      </span>
    </>
  )
}
