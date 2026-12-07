"use client"

// designlang motion: Hold to confirm.
// Written for the library; no third-party code.
// A button for something that cannot be taken back lightly: a fill sweeps
// across it for as long as it is held, and the action happens only when the
// fill arrives. Let go early and the fill runs back, quickly. CSS only: the
// fill is a second copy of the label in the button's filled colours, cut with
// clip-path, on a straight-line transition (a hold is a clock, so it is not
// eased); the action is taken when that transition ends, so nothing is timed
// in script. A pointer holds it, and so does Space or Enter. A click that
// comes with no press behind it (a screen reader's) starts the fill by itself
// and a second one stops it. With reduced motion the fill still sweeps,
// because it is the only thing that shows how long is left; the way back is
// instant.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HoldToConfirmProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Called once, when the fill arrives. */
  onConfirm?: () => void
  /** Shown on the full button until it is let go, such as "Cancelled". */
  confirmed?: React.ReactNode
  /** Milliseconds it has to be held. */
  duration?: number
  /** Milliseconds the fill takes to run back after an early release. */
  exitDuration?: number
  /** The curve of the way back, as CSS. */
  easing?: string
  /** Show it held, whatever the pointer is doing. */
  held?: boolean
}

export function HoldToConfirm({ onConfirm, confirmed, duration = 1500, exitDuration = 200, easing = "ease-out", held, className, style, children, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, onKeyUp, onBlur, onClick, ...props }: HoldToConfirmProps) {
  const uid = React.useId()
  const [own, setOwn] = React.useState(false)
  const [done, setDone] = React.useState(false)
  const on = held ?? own
  const live = React.useRef({ on, onConfirm })
  live.current = { on, onConfirm }
  // When a key or the pointer last went down or came up, to tell a real press from a bare click.
  const pressedAt = React.useRef(-1e9)
  // Whether the fill is running by itself, for a click that came with no press.
  const alone = React.useRef(false)

  // A new hold starts with the plain label on the fill.
  React.useEffect(() => {
    if (on) setDone(false)
  }, [on])

  const start = () => setOwn(true)
  const release = () => {
    alone.current = false
    setOwn(false)
  }
  const key = (event: React.KeyboardEvent) => event.key === " " || event.key === "Enter"
  const seconds = Math.round(duration / 100) / 10

  return (
    <button
      type="button"
      {...props}
      aria-describedby={`${uid}-how`}
      data-held={on ? "" : undefined}
      style={{ "--in": `${duration}ms`, "--back": `${exitDuration}ms`, "--ease": easing, ...style } as React.CSSProperties}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        pressedAt.current = event.timeStamp
        if (event.pointerType !== "mouse" || event.button === 0) start()
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event)
        pressedAt.current = event.timeStamp
        release()
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        if (!alone.current) release()
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event)
        release()
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (!key(event)) return
        pressedAt.current = event.timeStamp
        if (!event.repeat) start()
      }}
      onKeyUp={(event) => {
        onKeyUp?.(event)
        if (!key(event)) return
        pressedAt.current = event.timeStamp
        release()
      }}
      onBlur={(event) => {
        onBlur?.(event)
        release()
      }}
      onClick={(event) => {
        onClick?.(event)
        // A click with no pointer and no key behind it: start, or stop, the fill by itself.
        if (event.detail !== 0 || event.timeStamp - pressedAt.current < 80) return
        if (alone.current) return release()
        alone.current = true
        start()
      }}
      className={cn(
        "group relative isolate inline-flex h-10 cursor-pointer touch-none items-center justify-center rounded-button border border-input bg-background px-4 text-sm font-medium whitespace-nowrap text-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      {children}
      <span
        aria-hidden="true"
        data-motion-track=""
        onTransitionEnd={(event) => {
          if (event.target !== event.currentTarget || event.propertyName !== "clip-path" || !live.current.on) return
          setDone(true)
          if (alone.current) release()
          live.current.onConfirm?.()
        }}
        className={cn(
          "pointer-events-none absolute -inset-px grid place-items-center rounded-button bg-primary px-4 text-primary-foreground",
          // Let go: the way back, which reduced motion makes instant.
          "[--out:var(--back)] [clip-path:inset(0_100%_0_0)] transition-[clip-path] duration-(--out) ease-(--ease) motion-reduce:[--out:0ms]",
          // Held: the fill, on a straight line.
          "group-data-held:[clip-path:inset(0_-1%_0_0)] group-data-held:duration-(--in) group-data-held:ease-linear"
        )}
      >
        {done && confirmed ? confirmed : children}
      </span>
      <span id={`${uid}-how`} className="sr-only">
        Hold for {seconds} seconds to confirm. With a screen reader, activate it once and wait, or activate it again to stop.
      </span>
    </button>
  )
}
