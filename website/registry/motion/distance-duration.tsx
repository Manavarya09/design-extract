"use client"

// designlang motion: Distance-scaled duration.
// Written for the library; no third-party code.
// A wrapper for things that move by different amounts: a visit dragged one
// hour or five. Its children sit `at` steps of `distance` pixels from where
// the layout put them. When `at` changes, the time the move takes is worked
// out from how far it is: a base of 100ms, plus `rate` milliseconds for
// every pixel, held between `min` and `max`. A long move takes longer than a
// short one, but not in proportion, so short hops are not sluggish and long
// ones are not a blur. The move is one CSS transition on translate, so a new
// `at` mid-flight turns the children toward it from where they are. With
// reduced motion they are at the new place at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type DistanceDurationOptions = {
  /** Milliseconds added for every pixel travelled. */
  rate?: number
  /** Milliseconds every move starts with. */
  base?: number
  /** The shortest a move may take, in milliseconds. */
  min?: number
  /** The longest a move may take, in milliseconds. */
  max?: number
}

/** How long a move of `pixels` should take, in milliseconds. */
export function distanceDuration(pixels: number, { rate = 0.3, base = 100, min = 150, max = 500 }: DistanceDurationOptions = {}): number {
  return Math.round(Math.min(Math.max(base + Math.abs(pixels) * rate, min), Math.max(min, max)))
}

export type DistanceDurationProps = DistanceDurationOptions & {
  /** Where the children are, in steps of `distance`. 0 is where the layout put them. */
  at?: number
  /** One step, in pixels. */
  distance?: number
  /** The direction of travel. */
  axis?: "x" | "y"
  /** The curve, as CSS. It should ease at both ends. */
  easing?: string
  children?: React.ReactNode
  className?: string
}

export function DistanceDuration({
  at = 0,
  distance = 120,
  axis = "x",
  rate = 0.3,
  base = 100,
  min = 150,
  max = 500,
  easing = "cubic-bezier(0.2, 0, 0, 1)",
  children,
  className,
}: DistanceDurationProps) {
  // The move in hand: where it set off from decides how long it takes.
  const move = React.useRef({ from: at, to: at })
  if (move.current.to !== at) move.current = { from: move.current.to, to: at }
  const duration = distanceDuration((move.current.to - move.current.from) * distance, { rate, base, min, max })
  const travel = `${(at * distance).toFixed(2)}px`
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
