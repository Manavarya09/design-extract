"use client"

// designlang motion: Hide on scroll down.
// Written for the library; no third-party code.
// A scrolling panel whose header gets out of the way while you read down and
// comes back the moment you scroll up. The direction is read from the panel's
// own scroll position; a turn has to go further than a small threshold before
// it counts, so a trembling finger or a wheel settling does not flap the
// header. The header is sticky and moves by its own height on one CSS
// transition, so a change of mind mid-slide turns it round from where it is.
// It also comes back when focus moves into it, and it is always there at the
// top of the panel. With reduced motion it is shown or hidden at once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HideOnScrollProps = {
  /** What goes in the header. */
  header: React.ReactNode
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** Milliseconds the header takes to slide, either way. */
  duration?: number
  /** The curve of the slide, as CSS. */
  easing?: string
  /** Pixels a scroll has to travel one way before the header answers. */
  threshold?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}

export function HideOnScroll({ header, label, duration = 200, easing = "ease-out", threshold = 8, scrollRef, className, children }: HideOnScrollProps) {
  const [hidden, setHidden] = React.useState(false)
  const bar = React.useRef<HTMLDivElement>(null)
  // Where the scroll was last, which way it was going, and where it last turned.
  const seen = React.useRef({ y: 0, way: 0, turn: 0 })

  const onScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const y = Math.max(event.currentTarget.scrollTop, 0)
    const s = seen.current
    const way = Math.sign(y - s.y)
    if (!way) return
    if (way !== s.way) {
      s.way = way
      s.turn = s.y
    }
    s.y = y
    const inside = bar.current?.contains(document.activeElement)
    if (way > 0 && y - s.turn > threshold && y > (bar.current?.offsetHeight ?? 0) && !inside) setHidden(true)
    else if (y <= 0 || (way < 0 && s.turn - y > threshold)) setHidden(false)
  }

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label={label}
      tabIndex={0}
      onScroll={onScroll}
      className={cn("relative overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", className)}
    >
      <div
        ref={bar}
        data-motion-track=""
        data-hidden={hidden ? "" : undefined}
        onFocus={() => setHidden(false)}
        style={{ "--mo-duration": `${duration}ms`, "--mo-easing": easing } as React.CSSProperties}
        className="sticky top-0 z-10 transition-[translate] duration-(--mo-duration) ease-(--mo-easing) will-change-transform data-hidden:-translate-y-full motion-reduce:transition-none"
      >
        {header}
      </div>
      {children}
    </div>
  )
}
