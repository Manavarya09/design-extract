"use client"

// designlang motion: Pull to refresh.
// Written for the library; no third-party code.
// A list that can be pulled down from its top to ask for newer content. The
// list follows the pointer at a share of its distance (the resistance), a
// ring above it fills as the pull nears the threshold, and letting go past
// the threshold starts the refresh: the list settles a little way down with
// the ring turning, and goes back up when `refreshing` turns false. Let go
// short of the threshold and it goes straight back. Every return is the
// kit's spring, held at the pointer while pulling, so the release has no seam
// and carries the speed of the hand. The parent holds `refreshing`, so a
// Refresh button that calls the same handler does exactly what the pull does.
// Only translate, opacity and the ring's dash are animated. With reduced
// motion the list still follows the pointer, since that is the person's own
// movement, takes and leaves its waiting place at once, and the ring
// breathes in opacity instead of turning.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useDrag, useSpring } from "./lib/motion"

export type PullToRefreshProps = {
  /** Whether new content is being fetched. Set it true in onRefresh and false when done. */
  refreshing: boolean
  /** Called when a pull is let go past the threshold. */
  onRefresh: () => void
  /** Pixels the list must be down for a release to refresh. */
  threshold?: number
  /** The share of the pointer's travel the list follows: 0.5 is half. */
  resistance?: number
  /** Stiffness of the spring that returns the list. */
  stiffness?: number
  /** Damping of that spring. */
  damping?: number
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}

const HOLD = 52
const ROUND = 2 * Math.PI * 7
const KEYFRAMES = "@keyframes mo-pull-to-refresh-turn{to{rotate:1turn}}@keyframes mo-pull-to-refresh-breathe{0%,100%{opacity:.35}50%{opacity:1}}"
const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function PullToRefresh({ refreshing, onRefresh, threshold = 70, resistance = 0.5, stiffness = 439, damping = 42, label, scrollRef, className, children }: PullToRefreshProps) {
  const list = React.useRef<HTMLDivElement>(null)
  const sign = React.useRef<HTMLDivElement>(null)
  const ring = React.useRef<SVGCircleElement>(null)
  React.useImperativeHandle(scrollRef, () => list.current as HTMLDivElement)
  const [ready, setReady] = React.useState(false)
  const live = React.useRef({ refreshing, threshold, resistance, onRefresh, ready })
  live.current = { refreshing, threshold, resistance, onRefresh, ready }

  // y is how far down the list is, in pixels.
  const paint = React.useCallback(([y]: number[]) => {
    const down = Math.max(y, 0)
    if (list.current) list.current.style.translate = `0 ${y.toFixed(2)}px`
    if (sign.current) {
      sign.current.style.translate = `0 ${((down - HOLD) / 2).toFixed(2)}px`
      sign.current.style.opacity = Math.min(down / (HOLD * 0.6), 1).toFixed(3)
    }
    const full = live.current.refreshing ? 0.72 : Math.min(down / Math.max(live.current.threshold, 1), 1)
    if (ring.current) ring.current.style.strokeDashoffset = (ROUND * (1 - full)).toFixed(2)
    const past = down >= live.current.threshold
    if (past !== live.current.ready) setReady(past)
  }, [])
  const spring = useSpring([0], { stiffness, damping }, paint, { name: "return" })

  // Fetching: wait a little way down. Done: back to the top.
  const first = React.useRef(true)
  useIsoEffect(() => {
    if (first.current) {
      first.current = false
      if (refreshing) spring.jump([HOLD])
      return
    }
    spring.to([refreshing ? HOLD : 0])
  }, [refreshing, spring])

  // A pull begins only at the top of the list, and only downward.
  const pull = React.useRef<{ from: number } | null>(null)
  useDrag(list, {
    onStart: (event) => {
      pull.current = null
      if (live.current.refreshing || (event.target as Element).closest("button, a, input, select, textarea")) return false
    },
    onMove: (dx, dy) => {
      const el = list.current
      if (!el) return
      if (!pull.current) {
        if (el.scrollTop > 0 || dy <= 2 || Math.abs(dx) > dy) return
        pull.current = { from: dy }
        spring.stop()
        el.setAttribute("data-pulling", "")
      }
      spring.jump([Math.max(dy - pull.current.from, 0) * live.current.resistance])
    },
    onEnd: (_vx, vy) => {
      if (!pull.current) return
      pull.current = null
      list.current?.removeAttribute("data-pulling")
      const far = spring.get()[0] >= live.current.threshold
      spring.to([0], [vy * live.current.resistance])
      if (far) live.current.onRefresh()
    },
  })

  // A finger that is pulling must not also scroll the page behind.
  React.useEffect(() => {
    const el = list.current
    if (!el) return
    const hold = (event: TouchEvent) => {
      if (pull.current && event.cancelable) event.preventDefault()
    }
    el.addEventListener("touchmove", hold, { passive: false })
    return () => el.removeEventListener("touchmove", hold)
  }, [])

  return (
    <div className={cn("relative overflow-clip", className)}>
      <style href="mo-pull-to-refresh" precedence="medium">{KEYFRAMES}</style>
      <div ref={sign} aria-hidden="true" style={{ height: HOLD }} className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center gap-2.5 text-sm text-muted-foreground opacity-0">
        <svg
          viewBox="0 0 20 20"
          className={cn(
            "size-5 -rotate-90 text-foreground",
            refreshing && "motion-safe:animate-[mo-pull-to-refresh-turn_700ms_linear_infinite] motion-reduce:animate-[mo-pull-to-refresh-breathe_1200ms_ease-in-out_infinite]"
          )}
        >
          <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.2" />
          <circle ref={ring} cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={ROUND} strokeDashoffset={ROUND} />
        </svg>
        <span>{refreshing ? "Refreshing" : ready ? "Let go to refresh" : "Pull to refresh"}</span>
      </div>
      <div
        ref={list}
        role="region"
        aria-label={label}
        aria-busy={refreshing}
        tabIndex={0}
        data-motion-track=""
        className="relative h-full overflow-y-auto overscroll-contain will-change-transform focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-pulling:select-none"
      >
        {children}
      </div>
      <span role="status" className="sr-only">
        {refreshing ? "Refreshing" : ""}
      </span>
    </div>
  )
}
