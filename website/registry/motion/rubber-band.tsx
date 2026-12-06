"use client"

// designlang motion: Rubber band.
// Written for the library; no third-party code.
// A list you drag up and down inside a window. Inside its limits it moves
// with the pointer, one for one, and coasts when thrown. Past the first or
// last row it still follows, but less and less the further it is pulled, so
// the limit can be felt before it is seen; on release a spring takes it
// back, starting at the speed the pointer had. A throw that reaches the end
// runs a little past it and settles. The position is one number on the kit's
// spring, held at the pointer while dragging. From the keyboard the arrow
// keys move a row at a time and the list gives a small nudge at either end.
// With reduced motion a drag still follows the pointer, and everything the
// spring would do happens at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { project, rubber, useDrag, useSpring } from "./lib/motion"

export type RubberBandProps = {
  children?: React.ReactNode
  /** The name of the list for screen readers. */
  label?: string
  /** The spring that takes it back. Higher stiffness is quicker. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** How much of a pull past the limit is followed at first: 1 is all of it, 0.55 a little over half. */
  resistance?: number
  /** Pixels to hold the list past its top, as a finger would. 0 lets it go. For showing the effect without a drag. */
  pull?: number
  /** Pixels one press of an arrow key moves it. */
  step?: number
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function RubberBand({ children, label = "List", stiffness = 439, damping = 42, resistance = 0.55, pull = 0, step = 56, className }: RubberBandProps) {
  const view = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)

  // y is how far the content has moved: 0 at the top, negative further down the list.
  const paint = React.useCallback(([y]: number[]) => {
    if (content.current) content.current.style.translate = `0 ${y.toFixed(2)}px`
  }, [])
  // A held pull arrives more gently than the release, as a finger does.
  const spring = useSpring([0], pull ? { stiffness: stiffness / 2, damping: damping / Math.SQRT2 } : { stiffness, damping }, paint, { name: "release" })

  const range = () => view.current?.clientHeight || 1
  /** The furthest the content may go: the last row at the foot of the window. */
  const least = () => Math.min(0, range() - (content.current?.scrollHeight || 0))
  const clamp = (y: number) => Math.min(0, Math.max(least(), y))
  /** Where the content shows when asked to be at y: past a limit it lags. */
  const shown = (y: number) => {
    const edge = clamp(y)
    return y === edge ? y : edge + rubber(y - edge, range(), resistance)
  }
  // Where the list is heading, for the keys and the wheel.
  const aim = React.useRef(0)

  const before = React.useRef(pull)
  useIsoEffect(() => {
    if (before.current === pull) return
    before.current = pull
    aim.current = 0
    spring.to([pull ? shown(pull) : 0])
  })

  const drag = React.useRef(0)
  useDrag(view, {
    onStart: () => {
      drag.current = spring.get()[0]
      spring.stop()
      view.current?.setAttribute("data-dragging", "")
    },
    onMove: (_dx, dy) => spring.jump([shown(drag.current + dy)]),
    onEnd: (_vx, vy) => {
      view.current?.removeAttribute("data-dragging")
      const y = spring.get()[0]
      const speed = Math.max(-3000, Math.min(3000, vy))
      // Inside the limits it coasts to where the throw would take it; past them it comes back.
      aim.current = clamp(y === clamp(y) ? y + project(speed) : y)
      spring.to([aim.current], [speed])
    },
  })

  // The wheel moves it directly, and leaves the page alone unless the list is at its end.
  React.useEffect(() => {
    const el = view.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      const next = clamp(aim.current - event.deltaY)
      if (next === aim.current) return
      event.preventDefault()
      aim.current = next
      spring.jump([next])
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  })

  const onKeyDown = (event: React.KeyboardEvent) => {
    const page = range() - step
    const by = { ArrowUp: step, ArrowDown: -step, PageUp: page, PageDown: -page, Home: Infinity, End: -Infinity }[event.key]
    if (by === undefined) return
    event.preventDefault()
    const next = clamp(aim.current + by)
    // At an end there is nowhere to go: a push that way and the spring answers.
    if (next === aim.current) return spring.to([next], [Math.sign(by) * 700])
    aim.current = next
    spring.to([next])
  }

  return (
    <div
      ref={view}
      role="group"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn(
        "cursor-grab touch-none overflow-clip select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-dragging:cursor-grabbing",
        className
      )}
    >
      <div ref={content} data-motion-track="">
        {children}
      </div>
    </div>
  )
}
