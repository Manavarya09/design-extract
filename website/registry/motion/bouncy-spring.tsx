"use client"

// designlang motion: Bouncy spring.
// Written for the library; no third-party code.
// A wrapper for a small, playful confirmation: a tick, a badge, a count that
// just went up. When `show` turns true its children pop in, growing from a
// part of their size on a spring that goes a little past full size and
// settles back. It is the kit's real spring, so turning `show` off mid-pop
// turns the children round from where they are, at the speed they have.
// Keep it for small things that happen now and then: on a panel or a page
// the same overshoot looks like a mistake. Only scale and opacity are
// written, frame by frame. With reduced motion the children are simply
// there, or not.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type BouncySpringProps = {
  /** True: the children are in. False: they are hidden. */
  show: boolean
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The size the children grow from, where 1 is full size. */
  scale?: number
  children?: React.ReactNode
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function BouncySpring({ show, stiffness = 439, damping = 29.3, scale = 0.5, children, className }: BouncySpringProps) {
  const el = React.useRef<HTMLSpanElement>(null)
  const from = React.useRef(scale)
  from.current = scale
  // p runs from 0 (hidden) to 1 (in), and a little past 1 on the way.
  const look = (p: number) => ({
    scale: (from.current + (1 - from.current) * p).toFixed(4),
    opacity: Math.min(Math.max(p * 2.5, 0), 1).toFixed(3),
    visibility: p > 0.001 ? "visible" : "hidden",
  })
  const spring = useSpring([show ? 1 : 0], { stiffness, damping }, ([p]) => {
    if (el.current) Object.assign(el.current.style, look(p))
  }, { name: "pop" })

  const before = React.useRef(show)
  useIsoEffect(() => {
    if (before.current === show) return
    before.current = show
    spring.to([show ? 1 : 0])
  }, [show, spring])

  // The look at the first paint; after that the spring writes it.
  const first = React.useRef<React.CSSProperties>(null)
  if (!first.current) first.current = look(show ? 1 : 0) as React.CSSProperties

  return (
    <span ref={el} data-motion-track="" style={first.current} className={cn("inline-flex will-change-[scale]", className)}>
      {children}
    </span>
  )
}
