"use client"

// designlang motion: Error shake.
// Written for the library; no third-party code.
// A text field that shakes its head when a value is rejected: a few swings
// from side to side, each smaller than the last, over in about a third of a
// second. The swings are worked out as one decaying wave and played as a
// single Web Animation through the kit, so slow motion reaches it; nothing
// in the layout moves. The shake only says "no". What is wrong is said by the
// message under the field, which is announced, and by the field's edge.
// With reduced motion there is no shake: the edge and the message change and
// that is all.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, prefersReducedMotion } from "./lib/motion"

export type ShakeFieldProps = Omit<React.ComponentProps<"input">, "ref"> & {
  /** The field's name, shown above it. */
  label: string
  /** What is wrong, in a sentence. Empty when nothing is. */
  error?: string
  /** Change this number to shake again (count the rejected attempts). */
  attempt?: number
  /** Pixels the first swing travels. */
  distance?: number
  /** Milliseconds for the whole shake. */
  duration?: number
  /** How many swings, counting each side once. */
  swings?: number
}

/** The shake as keyframes: a sine wave that dies away, left first. */
function wave(distance: number, swings: number): Keyframe[] {
  const count = Math.max(1, Math.round(swings))
  const peak = 1 / (2 * count)
  const steps = count * 8
  const frames: Keyframe[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = i === steps ? 0 : -distance * Math.exp(-2.6 * (t - peak)) * Math.sin(Math.PI * count * t)
    frames.push({ translate: `${x.toFixed(2)}px 0`, offset: t })
  }
  return frames
}

export function ShakeField({ label, error = "", attempt = 0, distance = 7, duration = 360, swings = 4, className, id, ...props }: ShakeFieldProps) {
  const uid = React.useId()
  const name = id || `${uid}-field`
  const box = React.useRef<HTMLInputElement>(null)
  const running = React.useRef<Animation | null>(null)
  const feel = React.useRef({ distance, duration, swings })
  feel.current = { distance, duration, swings }

  const seen = React.useRef(attempt)
  React.useEffect(() => {
    if (seen.current === attempt) return
    seen.current = attempt
    running.current?.cancel()
    if (prefersReducedMotion()) return
    const now = feel.current
    running.current = animate(box.current, wave(now.distance, now.swings), { duration: now.duration, easing: "linear" })
  }, [attempt])
  React.useEffect(() => () => running.current?.cancel(), [])

  return (
    <div className={className}>
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        {...props}
        ref={box}
        id={name}
        data-motion-track=""
        aria-invalid={error ? true : undefined}
        aria-describedby={`${name}-error`}
        className={cn(
          "mt-2 block h-10 w-full rounded-button border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
          error ? "border-foreground" : "border-input"
        )}
      />
      <p id={`${name}-error`} role="alert" className="mt-2 flex min-h-5 items-start gap-1.5 text-sm text-foreground">
        {error ? (
          <>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 size-4 shrink-0">
              <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4.75v3.75" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="8" cy="11" r="0.9" fill="currentColor" />
            </svg>
            <span>{error}</span>
          </>
        ) : null}
      </p>
    </div>
  )
}
