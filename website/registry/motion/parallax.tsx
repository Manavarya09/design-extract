"use client"

// designlang motion: Parallax picture.
// Written for the library; no third-party code.
// A picture in a frame moves more slowly than the page it is on: as the
// frame crosses the screen, the picture inside drifts the other way by a
// set distance, so it seems to sit behind a window. It is a CSS scroll-driven
// animation on the frame's own view timeline, so it is tied to the scroll
// position exactly, runs off the main thread and needs no script. Where the
// browser has no view timelines the picture simply stays still. It is tied
// to the scroll, not to a clock: it has no duration and slow motion does not
// apply to it. With reduced motion the picture does not drift.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ParallaxProps = {
  /** The picture. It should fill the layer it is given. */
  children: React.ReactNode
  /** How far the picture drifts each way, in pixels at the default text size. */
  shift?: number
  /** How the drift follows the scroll, as a CSS easing. Linear is the honest one. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}

const CSS_RULES = [
  "@keyframes mo-parallax-drift{from{translate:0 calc(var(--mo-shift) * -1)}to{translate:0 var(--mo-shift)}}",
  ".mo-parallax-frame{view-timeline:--mo-parallax block}",
  "@supports (animation-timeline:view()){@media (prefers-reduced-motion:no-preference){.mo-parallax-layer{animation:mo-parallax-drift linear both;animation-timing-function:var(--mo-easing,linear);animation-timeline:--mo-parallax}}}",
].join("")

export function Parallax({ children, shift = 48, easing = "linear", className }: ParallaxProps) {
  return (
    <div className={cn("mo-parallax-frame relative overflow-hidden", className)} style={{ "--mo-shift": `${shift / 16}rem`, "--mo-easing": easing } as React.CSSProperties}>
      <style href="mo-parallax" precedence="medium">{CSS_RULES}</style>
      {/* Taller than the frame by the drift, each way, so no edge ever shows. */}
      <div data-motion-track="" className="mo-parallax-layer absolute inset-x-0 -inset-y-(--mo-shift) will-change-transform">
        {children}
      </div>
    </div>
  )
}
