"use client"

// designlang motion: Ease in-out.
// Written for the library; no third-party code.
// A wrapper for things that move across the screen and stay: a card changing
// column, a block changing slot. Its children sit `at` steps of `distance`
// from where the layout put them, and travel to a new `at` on a curve that
// eases away, moves, and eases to a stop, so the eye can follow them from
// one resting place to the other. It is one CSS transition on translate, so
// a new `at` mid-flight turns the children toward it from where they are.
// With reduced motion they are at the new place at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type EaseInOutProps = {
  /** Where the children are, in steps of `distance`. 0 is where the layout put them. */
  at?: number
  /** One step: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** Milliseconds for the move. 200 to 300 suits a move within the page. */
  duration?: number
  /** The curve, as CSS. It should ease at both ends. */
  easing?: string
  children?: React.ReactNode
  className?: string
}

export function EaseInOut({
  at = 0,
  distance = 120,
  axis = "x",
  duration = 300,
  easing = "cubic-bezier(0.2, 0, 0, 1)",
  children,
  className,
}: EaseInOutProps) {
  const travel = `calc(${typeof distance === "number" ? `${distance}px` : distance} * ${at})`
  return (
    <div
      data-motion-track=""
      style={
        {
          "--mo-duration": `${duration}ms`,
          "--mo-easing": easing,
          translate: axis === "x" ? `${travel} 0` : `0 ${travel}`,
        } as React.CSSProperties
      }
      className={cn("transition-[translate] duration-(--mo-duration) ease-(--mo-easing) motion-reduce:transition-none", className)}
    >
      {children}
    </div>
  )
}
