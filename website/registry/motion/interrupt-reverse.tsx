"use client"

// designlang motion: Interrupt and reverse.
// Written for the library; no third-party code.
// Something that travels from one end of a lane to the other, and what it
// does when the person changes their mind half way. In "spring" mode it is a
// real spring from the kit: sent back mid-flight it carries on a little the
// way it was going, slows, and turns, because it keeps its speed. The other
// two modes are there to set beside it. "transition" is the same spring baked
// into a CSS linear() easing: it turns from where it is, but from a
// standstill. "restart" is a keyframe animation: it jumps to the far end and
// plays the whole way back. Only translate is animated. With reduced motion
// all three are simply at the other end.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, springEasing, useReducedMotion, useSpring } from "./lib/motion"

export type InterruptReverseProps = {
  /** Whether the thing is at the far end of its lane. */
  on: boolean
  /** How it is moved. "spring" is the one to use; the others are for comparison. */
  mode?: "spring" | "transition" | "restart"
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** What travels. */
  children: React.ReactNode
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function InterruptReverse({ on, mode = "spring", stiffness = 439, damping = 36, children, className }: InterruptReverseProps) {
  const reduced = useReducedMotion()
  const lane = React.useRef<HTMLDivElement>(null)
  const mover = React.useRef<HTMLDivElement>(null)
  const travel = React.useRef(0)
  const [ready, setReady] = React.useState(false)
  const baked = React.useMemo(() => springEasing({ stiffness, damping }), [stiffness, damping])

  // The spring runs from 0 (home) to 1 (the far end), so a lane that changes
  // width mid-flight does not throw it.
  const paint = React.useCallback(([p]: number[]) => {
    if (mover.current) mover.current.style.translate = `calc(var(--mo-travel, 0px) * ${p.toFixed(4)}) 0`
  }, [])
  const spring = useSpring([on ? 1 : 0], { stiffness, damping }, paint, { name: "move" })

  // How far there is to go: the lane's width less the mover's.
  useIsoEffect(() => {
    const measure = () => {
      if (!lane.current || !mover.current) return
      travel.current = Math.max(lane.current.clientWidth - mover.current.offsetWidth, 0)
      lane.current.style.setProperty("--mo-travel", `${travel.current}px`)
    }
    measure()
    setReady(true)
    if (typeof ResizeObserver === "undefined" || !lane.current) return
    const observer = new ResizeObserver(measure)
    observer.observe(lane.current)
    return () => observer.disconnect()
  }, [])

  const running = React.useRef<Animation | null>(null)
  const before = React.useRef(on)
  useIsoEffect(() => {
    if (before.current === on) {
      // Nothing changed: put a resting spring where it belongs (the first paint).
      if (mode === "spring" && !spring.moving()) spring.jump([on ? 1 : 0])
      return
    }
    before.current = on
    if (mode === "spring") return spring.to([on ? 1 : 0])
    if (mode !== "restart" || reduced) return
    // Keyframes know nothing of where the thing is: from one end to the other, every time.
    running.current?.cancel()
    const ends = [`${on ? 0 : travel.current}px 0`, `${on ? travel.current : 0}px 0`]
    running.current = animate(mover.current, { translate: ends }, { duration: baked.duration, easing: baked.easing })
  }, [on, mode, reduced, spring, baked])
  React.useEffect(() => () => running.current?.cancel(), [])

  return (
    <div ref={lane} className={cn("relative", className)}>
      <div
        ref={mover}
        data-motion-track={mode === "spring" ? "" : undefined}
        data-on={on ? "" : undefined}
        style={mode === "transition" ? ({ "--mo-duration": `${baked.duration}ms`, "--mo-easing": baked.easing } as React.CSSProperties) : undefined}
        className={cn(
          "w-fit will-change-transform",
          mode !== "spring" && "data-on:translate-x-(--mo-travel)",
          mode === "transition" && ready && "transition-[translate] duration-(--mo-duration) ease-(--mo-easing) motion-reduce:transition-none"
        )}
      >
        {children}
      </div>
    </div>
  )
}
