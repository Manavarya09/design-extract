"use client"

// designlang motion: Banner push.
// Written for the library; no third-party code.
// A banner that opens above some content and pushes it down. No height is
// animated. The banner takes its room at once; the content is put back where
// it was with a transform and travels to its new place (FLIP, through the
// kit) while the banner slides down from behind the top edge on the same
// clock, so the two read as one piece moving. Closing, the banner is laid
// out just above the top edge and travels there while the content follows
// it, in less time. Both moves are the kit's FLIP, so they stay together.
// Change your mind mid-flight and both set off again from where they are.
// With reduced motion the content takes its place at once; the banner fades
// in, and is gone at once.
//
// The children are what gets pushed. Anything after this component in the
// page would jump, so wrap all of it.

import * as React from "react"

import { cn } from "@/lib/utils"

import { flip, usePresence, type Box } from "./lib/motion"

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const boxOf = (el: Element | null): Box | null => {
  const r = el?.getBoundingClientRect()
  return r && r.width && r.height ? { left: r.left, top: r.top, width: r.width, height: r.height } : null
}

export type BannerPushProps = {
  open: boolean
  /** What the banner says. */
  banner: React.ReactNode
  /** The content it pushes down. */
  children?: React.ReactNode
  /** Milliseconds to open. */
  duration?: number
  /** Milliseconds to close. Keep it under the opening. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out. */
  easing?: string
  className?: string
}

export function BannerPush({ open, banner, children, duration = 250, exitDuration = 180, easing = "ease-out", className }: BannerPushProps) {
  const strip = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, strip)

  // Measure where both are before the banner changes the layout.
  const seen = React.useRef(open)
  const before = React.useRef<{ strip: Box | null; content: Box | null } | null>(null)
  if (seen.current !== open) {
    seen.current = open
    before.current = { strip: boxOf(strip.current), content: boxOf(content.current) }
  }
  // Then send each from where it was to where it is now.
  useIsoEffect(() => {
    const was = before.current
    before.current = null
    if (!was || !was.content) return
    const timing = { duration: open ? duration : exitDuration, easing }
    if (content.current) flip(content.current, was.content, timing, { size: false, name: "push" })
    const now = boxOf(strip.current)
    // A banner that was not there yet starts just above the content.
    if (strip.current && now) flip(strip.current, was.strip ?? { ...now, top: was.content.top - now.height }, timing, { size: false, name: "push" })
  })

  return (
    <div className={cn("relative overflow-clip", className)}>
      {/* The live region is always in the page, so the banner is announced when it opens. */}
      <div role="status">
        {mounted ? (
          <div
            ref={strip}
            data-state={state}
            className={cn(
              "z-10",
              // Leaving, it is laid out above the top edge, out of sight, and travels there.
              "data-[state=closed]:absolute data-[state=closed]:inset-x-0 data-[state=closed]:bottom-full",
              // With reduced motion nothing travels: it fades in, and is gone at once.
              "motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:ease-out motion-reduce:starting:opacity-0"
            )}
          >
            {banner}
          </div>
        ) : null}
      </div>
      <div ref={content} data-motion-track="">
        {children}
      </div>
    </div>
  )
}
