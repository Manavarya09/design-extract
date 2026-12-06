"use client"

// designlang motion: Smooth wheel scroll.
// Written for the library; no third-party code.
// A scrolling panel whose mouse wheel is eased. A notched wheel moves a page
// in jumps; here each turn of the wheel only sets where the panel is heading,
// and the panel glides there, closing a fixed share of the remaining
// distance every moment, so it starts at once and lands softly. More turns
// while it is moving simply move the target, and it carries on without a
// stop. Everything else is left to the browser: touch, the keyboard, the
// scrollbar and "find in page" scroll exactly as they always do, and at
// either end the wheel is handed back so the page outside can scroll. The
// glide runs on the kit's frame loop. With reduced motion the wheel is not
// touched at all.

import * as React from "react"

import { cn } from "@/lib/utils"

import { onFrame, prefersReducedMotion } from "./lib/motion"

export type SmoothScrollProps = {
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** Milliseconds in which the panel closes about two thirds of the distance left. Higher is softer and slower. */
  smoothing?: number
  /** How far one notch of the wheel moves the target, as a multiple of the browser's own distance. */
  reach?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}

export function SmoothScroll({ label, smoothing = 220, reach = 1, scrollRef, className, children }: SmoothScrollProps) {
  const panel = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(scrollRef, () => panel.current as HTMLDivElement)
  const live = React.useRef({ smoothing, reach })
  live.current = { smoothing, reach }

  React.useEffect(() => {
    const el = panel.current
    if (!el) return
    let target = 0
    let at = 0
    let stop: (() => void) | null = null
    const halt = () => {
      stop?.()
      stop = null
    }
    const wheel = (event: WheelEvent) => {
      // A pinch, a sideways swipe, or a person who asked for less motion: the browser's own.
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || prefersReducedMotion()) return
      const max = el.scrollHeight - el.clientHeight
      if (!stop) at = target = el.scrollTop
      const step = event.deltaY * (event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? el.clientHeight : 1) * live.current.reach
      const next = Math.min(Math.max(target + step, 0), max)
      // At an end, heading out: let the page behind have the wheel.
      if (next === target && Math.abs(at - target) < 1) return
      event.preventDefault()
      target = next
      if (stop) return
      stop = onFrame((dt) => {
        at += (target - at) * (1 - Math.exp((-dt * 1000) / Math.max(live.current.smoothing, 1)))
        if (Math.abs(target - at) < 0.5) {
          at = target
          halt()
        }
        el.scrollTop = at
      })
    }
    // Anything else that scrolls it (a key, a finger, the scrollbar) takes over at once.
    const taken = () => halt()
    el.addEventListener("wheel", wheel, { passive: false })
    el.addEventListener("keydown", taken)
    el.addEventListener("pointerdown", taken)
    el.addEventListener("touchstart", taken, { passive: true })
    return () => {
      halt()
      el.removeEventListener("wheel", wheel)
      el.removeEventListener("keydown", taken)
      el.removeEventListener("pointerdown", taken)
      el.removeEventListener("touchstart", taken)
    }
  }, [])

  return (
    <div ref={panel} role="region" aria-label={label} tabIndex={0} data-motion-track="" className={cn("overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", className)}>
      {children}
    </div>
  )
}
