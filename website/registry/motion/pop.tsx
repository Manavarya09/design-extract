"use client"

// designlang motion: Pop.
// Written for the library; no third-party code.
// A badge, a count or a tick appears with some life: it grows from half its
// size on a bouncy spring, going a little past full size before it settles.
// It leaves without the bounce, on a stiffer spring that does not overshoot.
// The spring is the kit's, a real one: hide the badge while it is still
// arriving and it turns back from where it is, at the speed it has. For
// small things only; a bounce on a panel looks like a mistake. Shown from
// the first render, it is simply there. With reduced motion it appears and
// goes at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type PopProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower bounces more. */
  damping?: number
  /** The size it grows from, where 1 is full size. */
  scale?: number
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function Pop({ show, children, stiffness = 439, damping = 29.3, scale = 0.5, className }: PopProps) {
  const el = React.useRef<HTMLSpanElement>(null)
  const [mounted, setMounted] = React.useState(show)
  if (show && !mounted) setMounted(true)
  const wanted = React.useRef(show)
  wanted.current = show

  // One number, 0 away and 1 there. It passes 1 on the way in: that is the pop.
  const paint = ([p]: number[]) => {
    const node = el.current
    if (!node) return
    node.style.scale = (scale + (1 - scale) * p).toFixed(4)
    // Opaque by the time it is 40% of the way, so the overshoot is seen whole.
    node.style.opacity = Math.min(Math.max(p / 0.4, 0), 1).toFixed(3)
  }
  // Leaving: twice as stiff and critically damped, so it is quicker and does not bounce.
  const spring = show ? { stiffness, damping } : { stiffness: stiffness * 2, damping: 2 * Math.sqrt(stiffness * 2) }
  const handle = useSpring([show ? 1 : 0], spring, paint, {
    name: "pop",
    onRest: () => {
      if (!wanted.current) setMounted(false)
    },
  })

  // Put the element where the spring is, when it joins the page or its size changes.
  useIsoEffect(() => {
    if (mounted) paint(handle.get())
  }, [mounted, scale])

  const before = React.useRef(show)
  useIsoEffect(() => {
    if (before.current === show) return
    before.current = show
    handle.to([show ? 1 : 0])
  }, [show, handle])

  if (!mounted) return null
  return (
    <span ref={el} data-motion-track="" aria-hidden={show ? undefined : true} className={cn("inline-grid place-items-center will-change-[scale,opacity]", className)}>
      {children}
    </span>
  )
}
