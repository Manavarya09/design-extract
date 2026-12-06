"use client"

// designlang motion: Scroll edge fade.
// Written for the library; no third-party code.
// A scrolling panel that fades out at whichever edge still has something
// beyond it: nothing at the top until it has been scrolled, nothing at the
// bottom once the end is reached. Each fade is a strip stuck to its edge, a
// gradient from the panel's own colour to clear, and only its opacity
// changes. Where the browser has CSS scroll-driven animations each strip is
// a keyframe animation on the panel's scroll timeline, ranged over the first
// or last few pixels of the scroll, and no script runs while scrolling.
// Elsewhere the same keyframes are held paused, through the kit, and set from
// the scroll position. A panel with nothing to scroll shows no fade. It is
// tied to the scroll, not to a clock, so slow motion does not apply. Reduced
// motion gets the same thing: it is a fade, and nothing travels.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate } from "./lib/motion"

export type ScrollEdgeFadeProps = {
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** The height of each fade, in pixels. */
  size?: number
  /** Pixels of scroll over which a fade comes or goes. */
  distance?: number
  /** The gradient's solid end, as a class: the colour of whatever the panel sits on. */
  tone?: string
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}

const CSS_RULES = [
  "@keyframes mo-scroll-edge-fade-in{from{opacity:0}to{opacity:1}}",
  "@keyframes mo-scroll-edge-fade-out{from{opacity:1}to{opacity:0}}",
  "@supports (animation-timeline:scroll()){",
  ".mo-scroll-edge-fade-top,.mo-scroll-edge-fade-bottom{animation-duration:auto;animation-timing-function:linear;animation-fill-mode:both;animation-timeline:scroll(nearest block)}",
  ".mo-scroll-edge-fade-top{animation-name:mo-scroll-edge-fade-in;animation-range:0px var(--mo-distance,16px)}",
  ".mo-scroll-edge-fade-bottom{animation-name:mo-scroll-edge-fade-out;animation-range:calc(100% - var(--mo-distance,16px)) 100%}",
  "}",
].join("")

export function ScrollEdgeFade({ label, size = 32, distance = 16, tone = "from-background", scrollRef, className, children }: ScrollEdgeFadeProps) {
  const panel = React.useRef<HTMLDivElement>(null)
  const top = React.useRef<HTMLDivElement>(null)
  const bottom = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(scrollRef, () => panel.current as HTMLDivElement)

  // Without scroll timelines: the same two animations, paused, moved by hand.
  React.useEffect(() => {
    const el = panel.current
    if (!el || (typeof CSS !== "undefined" && CSS.supports?.("animation-timeline: scroll()"))) return
    const timing = { duration: 1000, easing: "linear", fill: "both" as const }
    const above = animate(top.current, { opacity: [0, 1] }, timing)
    const below = animate(bottom.current, { opacity: [1, 0] }, timing)
    above?.pause()
    below?.pause()
    const set = (a: Animation | null, p: number) => {
      if (a) a.currentTime = Math.min(Math.max(p, 0), 1) * (Number(a.effect?.getComputedTiming().duration) || 1000)
    }
    const follow = () => {
      const range = el.scrollHeight - el.clientHeight
      const stretch = Math.max(distance, 1)
      set(above, range > 0 ? el.scrollTop / stretch : 0)
      set(below, range > 0 ? 1 - (range - el.scrollTop) / stretch : 1)
    }
    follow()
    el.addEventListener("scroll", follow, { passive: true })
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(follow)
    observer?.observe(el)
    return () => {
      el.removeEventListener("scroll", follow)
      observer?.disconnect()
      above?.cancel()
      below?.cancel()
    }
  }, [distance])

  const strip = "pointer-events-none absolute inset-x-0 opacity-0 will-change-[opacity]"
  return (
    <div
      ref={panel}
      role="region"
      aria-label={label}
      tabIndex={0}
      style={{ "--mo-distance": `${distance}px` } as React.CSSProperties}
      className={cn("relative overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", className)}
    >
      <style href="mo-scroll-edge-fade" precedence="medium">{CSS_RULES}</style>
      {/* Sticky lines of no height, so the fades take no room from the content. */}
      <div aria-hidden="true" className="sticky top-0 z-10 h-0">
        <div ref={top} data-motion-track="" style={{ height: size }} className={cn("mo-scroll-edge-fade-top top-0 bg-linear-to-b to-transparent", strip, tone)} />
      </div>
      {children}
      <div aria-hidden="true" className="sticky bottom-0 z-10 h-0">
        <div ref={bottom} style={{ height: size }} className={cn("mo-scroll-edge-fade-bottom bottom-0 bg-linear-to-t to-transparent", strip, tone)} />
      </div>
    </div>
  )
}
