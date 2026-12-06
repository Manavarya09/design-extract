"use client"

// designlang motion: Spring in CSS.
// Written for the library; no third-party code.
// A spring with no script running it. The kit works out where a spring of
// this stiffness and damping is at each moment, writes those positions into
// a CSS linear() easing, and pairs it with the time the spring takes to
// settle. The move itself is then one CSS transition on translate, which the
// browser can run off the main thread. What is lost is the spring's memory:
// a new `at` mid-flight sets off from where the children are, but from a
// standstill, because a transition does not know how fast it was going. Use
// it where nothing can interrupt, and the kit's spring where a person can.
// With reduced motion the children are at the new place at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { springEasing } from "./lib/motion"

export type SpringInCssProps = {
  /** Where the children are, in steps of `distance`. 0 is where the layout put them. */
  at?: number
  /** One step: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  children?: React.ReactNode
  className?: string
}

export function SpringInCss({ at = 0, distance = 120, axis = "x", stiffness = 439, damping = 35.6, children, className }: SpringInCssProps) {
  const baked = React.useMemo(() => springEasing({ stiffness, damping }), [stiffness, damping])
  const travel = `calc(${typeof distance === "number" ? `${distance}px` : distance} * ${at})`
  return (
    <div
      data-motion-track=""
      style={
        {
          "--mo-duration": `${baked.duration}ms`,
          "--mo-easing": baked.easing,
          translate: axis === "x" ? `${travel} 0` : `0 ${travel}`,
        } as React.CSSProperties
      }
      className={cn("transition-[translate] duration-(--mo-duration) ease-(--mo-easing) motion-reduce:transition-none", className)}
    >
      {children}
    </div>
  )
}
