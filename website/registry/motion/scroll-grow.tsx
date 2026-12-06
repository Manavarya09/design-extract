"use client"

// designlang motion: Grow to full width.
// Written for the library; no third-party code.
// A picture starts as an inset card with rounded corners and opens out to
// the full width of its column as it is scrolled to the middle of the
// screen, while the picture inside eases back from a larger size. The frame
// itself never changes size, so nothing below it moves: clip-path cuts the
// card out of the full frame and lets go of it as the scroll goes on. It is
// a CSS scroll-driven animation on the frame's own view timeline, tied to
// the scroll position, not to a clock. Where the browser has no view
// timelines, and with reduced motion, the picture is simply shown in full.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ScrollGrowProps = {
  /** The picture. It should fill the frame. */
  children: React.ReactNode
  /** How much of each side is cut away at the start, in percent of the width. */
  inset?: number
  /** The corner radius at the start, in pixels at the default text size. */
  radius?: number
  /** The size the picture starts at, where 1 is its own size. */
  zoom?: number
  /** How the opening follows the scroll, as a CSS easing. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}

const CSS_RULES = [
  "@keyframes mo-scroll-grow-open{from{clip-path:inset(var(--mo-inset-y) var(--mo-inset-x) round var(--mo-radius))}to{clip-path:inset(0 0 round 0rem)}}",
  "@keyframes mo-scroll-grow-settle{from{scale:var(--mo-zoom)}to{scale:1}}",
  ".mo-scroll-grow{view-timeline:--mo-scroll-grow block}",
  "@supports (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){.mo-scroll-grow-clip{animation:mo-scroll-grow-open linear both;animation-timing-function:var(--mo-easing,linear);animation-timeline:--mo-scroll-grow;animation-range:entry 30% cover 55%}.mo-scroll-grow-layer{animation:mo-scroll-grow-settle linear both;animation-timing-function:var(--mo-easing,linear);animation-timeline:--mo-scroll-grow;animation-range:entry 30% cover 55%}}}",
].join("")

export function ScrollGrow({ children, inset = 16, radius = 20, zoom = 1.2, easing = "linear", className }: ScrollGrowProps) {
  return (
    <div
      className={cn("mo-scroll-grow relative", className)}
      style={{ "--mo-inset-x": `${inset}%`, "--mo-inset-y": `${inset * 0.6}%`, "--mo-radius": `${radius / 16}rem`, "--mo-zoom": String(zoom), "--mo-easing": easing } as React.CSSProperties}
    >
      <style href="mo-scroll-grow" precedence="medium">{CSS_RULES}</style>
      <div data-motion-track="" className="mo-scroll-grow-clip size-full overflow-hidden">
        <div className="mo-scroll-grow-layer size-full will-change-transform">{children}</div>
      </div>
    </div>
  )
}
