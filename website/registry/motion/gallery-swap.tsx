"use client"

// designlang motion: Gallery wipe.
// Written for the library; no third-party code.
// The main picture of a gallery changes by a slow wipe with depth: the next
// picture is uncovered from the side you are heading toward, by clip-path,
// while it slides the last of the way into place, and the picture it
// replaces slides a little the other way underneath, so the two seem to be
// on different planes. Going back wipes from the other side. Both pictures
// are on the page only while it runs. Only clip-path and translate are
// animated, through the kit, so slow motion reaches it. With reduced motion
// the pictures swap with a short fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { animate, prefersReducedMotion } from "./lib/motion"

export type GallerySwapProps = {
  /** Which slide is shown, from 0. */
  index: number
  /** The slides. Each should fill the frame. */
  slides: React.ReactNode[]
  /** Milliseconds for the change. */
  duration?: number
  /** How far each picture slides during the wipe, in percent of the width. */
  drift?: number
  /** The curve, as CSS. A slow start and a slow end. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}

export function GallerySwap({ index, slides, duration = 1100, drift = 14, easing = "cubic-bezier(0.76, 0, 0.24, 1)", className }: GallerySwapProps) {
  const [current, setCurrent] = React.useState(index)
  const [old, setOld] = React.useState<{ index: number; forward: boolean } | null>(null)
  const oldEl = React.useRef<HTMLDivElement>(null)
  const newEl = React.useRef<HTMLDivElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)

  if (index !== current) {
    setOld({ index: current, forward: index > current })
    setCurrent(index)
  }

  React.useLayoutEffect(() => {
    if (!old) return
    let cancelled = false
    const done = () => {
      if (!cancelled) setOld((o) => (o === old ? null : o))
    }
    const timing = { duration, easing, fill: "both" as FillMode }
    const side = old.forward ? 1 : -1
    let running: (Animation | null)[]
    if (prefersReducedMotion()) {
      running = [animate(newEl.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "linear" })]
    } else {
      running = [
        // Uncovered from the side it comes from.
        animate(newEl.current, [{ clipPath: old.forward ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], timing),
        animate(inner.current, [{ translate: `${side * drift}% 0` }, { translate: "0 0" }], timing),
        animate(oldEl.current, [{ translate: "0 0" }, { translate: `${-side * drift}% 0` }], timing),
      ]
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

  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      {old ? (
        <div key={`old-${old.index}`} ref={oldEl} aria-hidden="true" className="absolute inset-0 will-change-transform">
          {slides[old.index]}
        </div>
      ) : null}
      <div key={current} ref={newEl} data-motion-track="" className="absolute inset-0 overflow-hidden">
        <div ref={inner} className="size-full will-change-transform">
          {slides[current]}
        </div>
      </div>
    </div>
  )
}
