"use client"

// designlang motion: Switch.
// Written for the library; no third-party code.
// A switch whose thumb slides across on a fast spring while the track changes
// colour on a plain fade. While it is held down the thumb widens toward the
// side it is about to go to, so the press is answered before the release.
// The thumb is one layer cut to shape with clip-path and its two edges ride
// the spring, so pressing, sliding and changing your mind mid-slide are one
// continuous movement. With reduced motion the thumb is at its place at once
// and the colour changes with no fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type MotionSwitchProps = Omit<React.ComponentProps<"button">, "onChange" | "role" | "type"> & {
  /** On or off, when you hold the state yourself. */
  checked?: boolean
  /** On or off at the start, when you do not. */
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  /** The thumb spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The thumb spring's damping. Lower overshoots more. */
  damping?: number
  /** Pixels the thumb widens by while the switch is held down. */
  stretch?: number
  /** Milliseconds the track takes to change colour. */
  duration?: number
  /** Shows the held-down look without a pointer, for demonstrations. */
  pressed?: boolean
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// The track is 48 by 28 and the thumb 22 across, 3 in from the edge.
const WIDTH = 48
const PAD = 3
const THUMB = 22
const clip = ([left, right]: number[]) => `inset(${PAD}px ${(WIDTH - right).toFixed(2)}px ${PAD}px ${left.toFixed(2)}px round 999px)`
const edges = (on: boolean, held: boolean, stretch: number) => {
  const left = on ? WIDTH - PAD - THUMB : PAD
  return on ? [left - (held ? stretch : 0), left + THUMB] : [left, left + THUMB + (held ? stretch : 0)]
}

export function MotionSwitch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  stiffness = 1400,
  damping = 67.3,
  stretch = 6,
  duration = 150,
  pressed = false,
  className,
  onClick,
  ...props
}: MotionSwitchProps) {
  const [own, setOwn] = React.useState(defaultChecked)
  const on = checked ?? own
  const [down, setDown] = React.useState(false)
  const held = down || pressed
  const thumb = React.useRef<HTMLSpanElement>(null)

  const first = React.useRef(edges(on, false, stretch))
  const paint = React.useCallback((v: number[]) => {
    if (thumb.current) thumb.current.style.clipPath = clip(v)
  }, [])
  const spring = useSpring(first.current, { stiffness, damping }, paint, { name: "move" })

  // On, off, held or let go: the two edges head for their new places from where they are.
  const mounted = React.useRef(false)
  useIsoEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    spring.to(edges(on, held, stretch))
  }, [on, held, stretch, spring])

  return (
    <button
      {...props}
      type="button"
      role="switch"
      aria-checked={on}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        if (checked === undefined) setOwn(!on)
        onCheckedChange?.(!on)
      }}
      onPointerDown={() => setDown(true)}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      onKeyDown={(event) => {
        if (event.key === " ") setDown(true)
      }}
      onKeyUp={() => setDown(false)}
      onBlur={() => setDown(false)}
      style={{ "--colour": `${duration}ms`, ...props.style } as React.CSSProperties}
      className={cn(
        "relative inline-block h-7 w-12 shrink-0 cursor-pointer touch-manipulation rounded-full bg-input transition-[background-color] duration-(--colour) ease-out motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-checked:bg-primary",
        className
      )}
    >
      <span
        ref={thumb}
        aria-hidden="true"
        data-motion-track=""
        // The same value on every render: after the first paint the spring owns it.
        style={{ clipPath: clip(first.current) }}
        className={cn(
          "pointer-events-none absolute inset-0 rounded-full transition-[background-color] duration-(--colour) ease-out motion-reduce:transition-none",
          on ? "bg-primary-foreground" : "bg-background"
        )}
      />
    </button>
  )
}
