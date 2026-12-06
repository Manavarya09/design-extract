"use client"

// designlang motion: Layout shift.
// Written for the library; no third-party code.
// A container whose marked children glide to their new places when the layout
// changes: one grows, one is added, a row wraps. Nothing in the layout is
// animated. The page changes at once, each child marked data-flip is put back
// where it was with a transform, and a spring carries it home (FLIP). A child
// that changed size stretches while whatever it marks data-flip-counter is
// scaled the other way, so text keeps its shape. Change the layout again
// mid-flight and every child sets off from where it is, at the speed it has.
// With reduced motion everything is in its new place at once.

import * as React from "react"

import { useFlip } from "./lib/motion"

export type LayoutShiftProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Anything. Give each element that should glide data-flip="a name of its
   * own"; inside one that changes size, wrap the contents in an element
   * marked data-flip-counter.
   */
  children: React.ReactNode
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it stops overshooting. */
  damping?: number
}

export function LayoutShift({ children, stiffness = 439, damping = 41.9, ...rest }: LayoutShiftProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const flipper = useFlip(root, { spring: { stiffness, damping } })
  // This runs while React is working out the change, when the page still
  // shows the old layout: the last moment the old places can be measured.
  // So the state that changes the layout must live in whatever renders this.
  flipper.read()
  return (
    <div ref={root} {...rest}>
      {children}
    </div>
  )
}
