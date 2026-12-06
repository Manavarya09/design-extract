"use client"

// designlang motion: Copy confirmed.
// Written for the library; no third-party code.
// A copy button whose icon turns into a tick when it is pressed and back
// again a little under two seconds later. The two icons sit on the same spot
// and swap in place: the one leaving shrinks, blurs and fades while the one
// arriving does the opposite, as CSS transitions, so pressing again mid-swap
// carries on from where it is. The wait is on the kit's clock. The result is
// also said, politely, in a status line beside the button, and the button
// keeps its name. With reduced motion the icons change at once, with no
// shrinking or blur.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after } from "./lib/motion"

export type CopyConfirmedProps = Omit<React.ComponentProps<"button">, "ref" | "children" | "value"> & {
  /** The text to copy. */
  value: string
  /** The button's name, such as "Copy booking link". */
  label: string
  /** What is announced once it is copied. */
  copiedLabel?: string
  onCopy?: (value: string) => void
  /** Milliseconds the tick takes to arrive. */
  duration?: number
  /** Milliseconds the copy icon takes to come back. Keep it under the arrival. */
  exitDuration?: number
  /** Milliseconds the tick stays. */
  hold?: number
  /** The size an icon shrinks to as it leaves, where 1 is full size. */
  scale?: number
  /** The curve, as CSS. */
  easing?: string
  /** Show the tick, whatever has been pressed. */
  copied?: boolean
}

const ICON = cn(
  "col-start-1 row-start-1 size-4 transition-[opacity,scale,filter] duration-(--out) ease-(--ease) motion-reduce:transition-none",
  "group-data-copied:duration-(--in)"
)
const AWAY = "opacity-0 motion-safe:scale-(--from) motion-safe:blur-[2px]"
const HERE = "opacity-100 motion-safe:scale-100 motion-safe:blur-none"

export function CopyConfirmed({ value, label, copiedLabel = "Copied", onCopy, duration = 200, exitDuration = 150, hold = 1800, scale = 0.5, easing = "ease-out", copied, className, style, onClick, ...props }: CopyConfirmedProps) {
  const [own, setOwn] = React.useState(false)
  const on = copied ?? own
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])

  const copy = () => {
    // The tick does not wait for the clipboard, and a refusal is not an error here.
    try {
      navigator.clipboard?.writeText(value).catch(() => {})
    } catch {
      /* no clipboard in this browser or frame */
    }
    onCopy?.(value)
    stop.current?.()
    setOwn(true)
    stop.current = after(hold, () => setOwn(false))
  }

  return (
    <span className="inline-flex">
      <button
        type="button"
        {...props}
        aria-label={label}
        data-copied={on ? "" : undefined}
        style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--from": String(scale), ...style } as React.CSSProperties}
        onClick={(event) => {
          onClick?.(event)
          copy()
        }}
        className={cn(
          "group grid size-9 shrink-0 cursor-pointer place-items-center rounded-button border border-input bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          className
        )}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className={cn(ICON, on ? AWAY : HERE)}>
          <rect x="5.75" y="5.75" width="7.5" height="7.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10.25 3.5v-.25a1.5 1.5 0 0 0-1.5-1.5h-4.5a1.5 1.5 0 0 0-1.5 1.5v4.5a1.5 1.5 0 0 0 1.5 1.5h.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <svg viewBox="0 0 16 16" aria-hidden="true" data-motion-track="" className={cn(ICON, on ? HERE : AWAY)}>
          <path d="M3.25 8.5l3 3 6.5-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <span role="status" className="sr-only">
        {on ? copiedLabel : ""}
      </span>
    </span>
  )
}
