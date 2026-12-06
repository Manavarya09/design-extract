"use client"

// designlang motion: Snappy spring.
// Written for the library; no third-party code.
// A wrapper for things a person presses, toggles or moves. Its children sit
// `at` steps of `distance` from where the layout put them and travel to a
// new `at` on a real spring from the kit, not a baked curve: change `at`
// while they are still travelling and they turn toward the new place from
// where they are, at the speed they have, with no restart. The spring has no
// duration; stiffness and damping decide how soon it arrives and whether it
// overshoots. Only translate is written, frame by frame. With reduced motion
// the children are at the new place at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type SpringProps = {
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

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function Spring({ at = 0, distance = 120, axis = "x", stiffness = 439, damping = 35.6, children, className }: SpringProps) {
  const el = React.useRef<HTMLDivElement>(null)
  const step = typeof distance === "number" ? `${distance}px` : distance
  const place = (p: number) => (axis === "x" ? `calc(${step} * ${p.toFixed(4)}) 0px` : `0px calc(${step} * ${p.toFixed(4)})`)
  const live = React.useRef(place)
  live.current = place
  const spring = useSpring([at], { stiffness, damping }, ([p]) => {
    if (el.current) el.current.style.translate = live.current(p)
  }, { name: "move" })

  // A new place: head there from wherever the children are.
  const before = React.useRef(at)
  useIsoEffect(() => {
    if (before.current === at) return
    before.current = at
    spring.to([at])
  }, [at, spring])

  // A new step or direction: redraw where they are now.
  useIsoEffect(() => {
    if (el.current) el.current.style.translate = live.current(spring.get()[0])
  }, [step, axis, spring])

  return (
    <div ref={el} data-motion-track="" className={cn("will-change-[translate]", className)}>
      {children}
    </div>
  )
}
