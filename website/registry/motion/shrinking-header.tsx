"use client"

// designlang motion: Shrinking header.
// Written for the library; no third-party code.
// A scrolling panel whose tall header condenses into a short bar over the
// first stretch of scroll: the title shrinks and rises into the top row, the
// line under it fades, and the header's bottom edge comes up. Nothing changes
// size in the layout. The header keeps its tall box and stays stuck to the
// top; its backing plate is slid up behind the panel's edge, and the title is
// moved and scaled, so only translate, scale and opacity are animated. Where
// the browser has CSS scroll-driven animations those are three keyframe
// animations on the panel's scroll timeline, ranged over the first `distance`
// pixels, and no script runs while scrolling. Elsewhere the same keyframes
// are held paused, through the kit, and set from the scroll position. It is
// tied to the scroll, not to a clock, so slow motion does not apply. With
// reduced motion (prefers-reduced-motion) there is no in-between: the header
// is tall until the stretch has been scrolled, then short.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, prefersReducedMotion } from "./lib/motion"

export type ShrinkingHeaderProps = {
  title: string
  /** A quieter line under the title, which goes as the header condenses. */
  subtitle?: string
  /** A button or two for the top right, which stay put. */
  action?: React.ReactNode
  /** The panel's name, for screen readers, if it is not the title. */
  label?: string
  /** Pixels of scroll over which the header condenses. */
  distance?: number
  /** The title's size when condensed, as a share of its full size. */
  scale?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}

// The header is 112px tall and condenses to 56px; the title's middle rises 38px to the middle of the top row.
const RISE = { plate: "0 -56px", title: "0 -38px", sub: "0 -14px" }
const CSS_RULES = [
  `@keyframes mo-shrinking-header-plate{to{translate:${RISE.plate}}}`,
  `@keyframes mo-shrinking-header-title{to{translate:${RISE.title};scale:var(--mo-scale,.8)}}`,
  `@keyframes mo-shrinking-header-sub{60%{opacity:0}to{opacity:0;translate:${RISE.sub}}}`,
  "@supports (animation-timeline:scroll()){",
  ".mo-shrinking-header-plate,.mo-shrinking-header-title,.mo-shrinking-header-sub{animation-duration:auto;animation-timing-function:linear;animation-fill-mode:both;animation-timeline:scroll(nearest block);animation-range:0px var(--mo-distance,96px)}",
  ".mo-shrinking-header-plate{animation-name:mo-shrinking-header-plate}.mo-shrinking-header-title{animation-name:mo-shrinking-header-title}.mo-shrinking-header-sub{animation-name:mo-shrinking-header-sub}",
  "@media (prefers-reduced-motion:reduce){.mo-shrinking-header-plate,.mo-shrinking-header-title,.mo-shrinking-header-sub{animation-timing-function:step-end}}",
  "}",
].join("")

export function ShrinkingHeader({ title, subtitle, action, label, distance = 96, scale = 0.8, scrollRef, className, children }: ShrinkingHeaderProps) {
  const panel = React.useRef<HTMLDivElement>(null)
  const plate = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const sub = React.useRef<HTMLParagraphElement>(null)
  React.useImperativeHandle(scrollRef, () => panel.current as HTMLDivElement)

  // Without scroll timelines: the same three animations, paused, moved by hand.
  React.useEffect(() => {
    const el = panel.current
    if (!el || (typeof CSS !== "undefined" && CSS.supports?.("animation-timeline: scroll()"))) return
    const timing = { duration: 1000, easing: prefersReducedMotion() ? "step-end" : "linear", fill: "both" as const }
    const held = [
      animate(plate.current, { translate: ["0 0", RISE.plate] }, timing),
      animate(heading.current, { translate: ["0 0", RISE.title], scale: ["1", String(scale)] }, timing),
      animate(sub.current, { opacity: [1, 0, 0], translate: ["0 0", "0 0", RISE.sub], offset: [0, 0.6, 1] }, timing),
    ]
    for (const a of held) a?.pause()
    const follow = () => {
      const p = Math.min(Math.max(el.scrollTop / Math.max(distance, 1), 0), 1)
      for (const a of held) if (a) a.currentTime = p * (Number(a.effect?.getComputedTiming().duration) || 1000)
    }
    follow()
    el.addEventListener("scroll", follow, { passive: true })
    return () => {
      el.removeEventListener("scroll", follow)
      for (const a of held) a?.cancel()
    }
  }, [distance, scale])

  return (
    <div
      ref={panel}
      role="region"
      aria-label={label ?? title}
      tabIndex={0}
      className={cn("relative overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", className)}
    >
      <style href="mo-shrinking-header" precedence="medium">{CSS_RULES}</style>
      <div className="pointer-events-none sticky top-0 z-10 h-28" style={{ "--mo-distance": `${distance}px`, "--mo-scale": scale } as React.CSSProperties}>
        <div ref={plate} aria-hidden="true" data-motion-track="" className="mo-shrinking-header-plate absolute inset-0 border-b border-border bg-card will-change-transform" />
        {action ? <div className="pointer-events-auto absolute top-0 right-4 flex h-14 items-center gap-2">{action}</div> : null}
        <h3 ref={heading} className="mo-shrinking-header-title absolute bottom-8 left-4 origin-left text-xl leading-7 font-medium whitespace-nowrap will-change-transform">
          {title}
        </h3>
        {subtitle ? (
          <p ref={sub} className="mo-shrinking-header-sub absolute right-4 bottom-3 left-4 truncate text-sm leading-5 text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </div>
      {children}
    </div>
  )
}
