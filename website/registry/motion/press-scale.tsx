"use client"

// designlang motion: Press scale.
// Written for the library; no third-party code.
// A button that shrinks a little while it is held and springs back when it is
// let go. Two springs share one value: a fast one with no overshoot takes it
// down, so the press answers at once, and a livelier one brings it back. Let
// go before it is fully down (a quick tap) and the release sets off from where
// the button is, at the speed it has. Space and Enter press it as a pointer
// does. With reduced motion the size never changes: the button dims while it
// is held, at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion, useSpring, type Spring } from "./lib/motion"

export type PressScaleProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** The size while held, where 1 is full size. */
  scale?: number
  /** The stiffness of the spring that brings it back. */
  stiffness?: number
  /** The damping of the spring that brings it back. Lower overshoots more. */
  damping?: number
  /** Show it held, whatever the pointer is doing. */
  pressed?: boolean
}

// The way down: Material's fast spatial spring. There in about 120ms, no overshoot.
const DOWN: Spring = { stiffness: 1400, damping: 67.3 }
const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function PressScale({ scale = 0.97, stiffness = 439, damping = 29.3, pressed, className, children, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, onKeyUp, onBlur, ...props }: PressScaleProps) {
  const reduced = useReducedMotion()
  const ref = React.useRef<HTMLButtonElement>(null)
  const [held, setHeld] = React.useState(false)
  const on = pressed ?? held

  const paint = React.useCallback(([s]: number[]) => {
    if (ref.current) ref.current.style.scale = Math.abs(s - 1) < 0.00005 ? "" : s.toFixed(4)
  }, [])
  const down = useSpring([1], DOWN, paint, { name: "press" })
  const up = useSpring([1], { stiffness, damping }, paint, { name: "release" })

  // Hand the value, and its speed, from one spring to the other.
  const was = React.useRef(false)
  useIsoEffect(() => {
    if (was.current === on) return
    was.current = on
    const [leaving, taking] = on ? [up, down] : [down, up]
    const speed = leaving.moving() ? [...leaving.velocity()] : [0]
    const at = [...leaving.get()]
    leaving.stop()
    taking.jump(at)
    taking.to([on && !reduced ? scale : 1], speed)
  }, [on, reduced, scale, up, down])

  const key = (event: React.KeyboardEvent) => event.key === " " || event.key === "Enter"

  return (
    <button
      type="button"
      {...props}
      ref={ref}
      data-pressed={on ? "" : undefined}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (event.pointerType !== "mouse" || event.button === 0) setHeld(true)
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event)
        setHeld(false)
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        setHeld(false)
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event)
        setHeld(false)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (key(event) && !event.repeat) setHeld(true)
      }}
      onKeyUp={(event) => {
        onKeyUp?.(event)
        if (key(event)) setHeld(false)
      }}
      onBlur={(event) => {
        onBlur?.(event)
        setHeld(false)
      }}
      className={cn(
        "inline-flex h-10 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        // With reduced motion the held button dims and keeps its size.
        reduced && on && "opacity-75",
        className
      )}
    >
      {children}
    </button>
  )
}
