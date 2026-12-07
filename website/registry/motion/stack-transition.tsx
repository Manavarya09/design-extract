"use client"

// designlang motion: Stacked page change.
// Written for the library; no third-party code.
// One view replaces another the way a card is laid on a pile: the old view
// sinks back, a little smaller and dimmer, while the new one slides up over
// it from the bottom edge with rounded top corners that square off as it
// lands. Going back runs the other way: the top view slides down and away
// and the one underneath comes forward. Both views are on the page only
// while it runs; afterwards the old one is gone. Only translate, scale,
// opacity and the corner radius are animated, through the kit, so slow
// motion reaches it. With reduced motion the views swap with a short fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, prefersReducedMotion } from "./lib/motion"

export type StackTransitionProps = {
  /** A name for the view being shown. When it changes, the change is animated. */
  view: string
  /** "forward" lays the new view on top; "back" lifts the old one off. */
  direction?: "forward" | "back"
  /** The view. */
  children: React.ReactNode
  /** Milliseconds for the change. */
  duration?: number
  /** The size the view underneath sinks to, where 1 is its own size. */
  depth?: number
  /** The curve, as CSS. A slow start and a slow end. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}

export function StackTransition({ view, direction = "forward", children, duration = 1000, depth = 0.92, easing = "cubic-bezier(0.76, 0, 0.24, 1)", className }: StackTransitionProps) {
  const [current, setCurrent] = React.useState(view)
  const [old, setOld] = React.useState<{ key: string; node: React.ReactNode; direction: "forward" | "back" } | null>(null)
  const last = React.useRef<React.ReactNode>(children)
  const oldEl = React.useRef<HTMLDivElement>(null)
  const newEl = React.useRef<HTMLDivElement>(null)

  if (view !== current) {
    setOld({ key: current, node: last.current, direction })
    setCurrent(view)
  }
  React.useLayoutEffect(() => {
    last.current = children
  })

  React.useLayoutEffect(() => {
    if (!old) return
    let cancelled = false
    const done = () => {
      if (!cancelled) setOld((o) => (o === old ? null : o))
    }
    const timing = { duration, easing, fill: "both" as FillMode }
    const under = { scale: String(depth), opacity: 0.45, translate: "0 -2%" }
    const flat = { scale: "1", opacity: 1, translate: "0 0" }
    const away = { translate: "0 100%", borderRadius: "1.5rem 1.5rem 0 0" }
    const landed = { translate: "0 0", borderRadius: "0rem 0rem 0 0" }
    let running: (Animation | null)[]
    if (prefersReducedMotion()) {
      running = [animate(newEl.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "linear" }), null]
    } else if (old.direction === "forward") {
      running = [animate(newEl.current, [away, landed], timing), animate(oldEl.current, [flat, under], timing)]
    } else {
      running = [animate(oldEl.current, [landed, away], timing), animate(newEl.current, [under, flat], timing)]
    }
    const main = running[0]
    if (!main) done()
    else main.finished.then(done, () => {})
    return () => {
      cancelled = true
      for (const a of running) a?.cancel()
    }
    // The timing is read when a change starts; changing it mid-flight does not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [old])

  const back = old?.direction === "back"
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      {old ? (
        <div key={old.key} ref={oldEl} inert aria-hidden="true" className={cn("absolute inset-0 overflow-hidden bg-card will-change-transform", back ? "z-10" : "z-0")}>
          {old.node}
        </div>
      ) : null}
      <div key={current} ref={newEl} data-motion-track="" className={cn("relative size-full overflow-hidden bg-card will-change-transform", back ? "z-0" : "z-10")}>
        {children}
      </div>
    </div>
  )
}
