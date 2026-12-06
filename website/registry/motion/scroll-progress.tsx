"use client"

// designlang motion: Scroll progress bar.
// Written for the library; no third-party code.
// A scrolling panel with a thin bar across its top that is as long as the
// share of the text already scrolled past. Where the browser has CSS
// scroll-driven animations the bar is one keyframe animation whose timeline
// is the panel's scroll, so it runs off the main thread and no script runs
// while scrolling. Elsewhere the same keyframes are held paused, through the
// kit, and set to the scroll position on each scroll event. Only scale is
// animated. The bar is tied to the scroll, not to a clock: it has no duration
// and slow motion does not apply to it. With reduced motion it stays, since
// it moves only as the person scrolls, but always in a straight line: an
// eased mapping would make it surge ahead of the scroll.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, prefersReducedMotion } from "./lib/motion"

export type ScrollProgressProps = {
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** How the bar's length follows the scroll, as a CSS easing. Linear is the honest one. */
  easing?: string
  /** The bar's thickness in pixels. */
  thickness?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}

const CSS_RULES = [
  "@keyframes mo-scroll-progress-grow{from{scale:0 1}to{scale:1 1}}",
  "@supports (animation-timeline:scroll()){.mo-scroll-progress-bar{animation:mo-scroll-progress-grow linear both;animation-timing-function:var(--mo-easing,linear);animation-timeline:scroll(nearest block)}@media (prefers-reduced-motion:reduce){.mo-scroll-progress-bar{animation-timing-function:linear}}}",
].join("")

export function ScrollProgress({ label, easing = "linear", thickness = 3, scrollRef, className, children }: ScrollProgressProps) {
  const panel = React.useRef<HTMLDivElement>(null)
  const bar = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(scrollRef, () => panel.current as HTMLDivElement)

  // Without scroll timelines: the same animation, paused, moved by hand.
  React.useEffect(() => {
    const el = panel.current
    if (!el || !bar.current || (typeof CSS !== "undefined" && CSS.supports?.("animation-timeline: scroll()"))) return
    const held = animate(bar.current, { scale: ["0 1", "1 1"] }, { duration: 1000, easing: prefersReducedMotion() ? "linear" : easing, fill: "both" })
    held?.pause()
    const length = Number(held?.effect?.getComputedTiming().duration) || 1000
    const follow = () => {
      const range = el.scrollHeight - el.clientHeight
      if (held) held.currentTime = range > 0 ? Math.min(Math.max(el.scrollTop / range, 0), 1) * length : 0
    }
    follow()
    el.addEventListener("scroll", follow, { passive: true })
    return () => {
      el.removeEventListener("scroll", follow)
      held?.cancel()
    }
  }, [easing])

  return (
    <div
      ref={panel}
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn("relative overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", className)}
    >
      <style href="mo-scroll-progress" precedence="medium">{CSS_RULES}</style>
      {/* A sticky line of no height, so the bar takes no room from the text. */}
      <div aria-hidden="true" className="pointer-events-none sticky top-0 z-10 h-0">
        <div
          ref={bar}
          data-motion-track=""
          style={{ height: thickness, "--mo-easing": easing } as React.CSSProperties}
          className="mo-scroll-progress-bar origin-left scale-x-0 bg-primary will-change-transform"
        />
      </div>
      {children}
    </div>
  )
}
