"use client"

// designlang motion: Fade through.
// Written for the library; no third-party code.
// For views that have nothing to do with each other, such as the destinations
// of a navigation bar. Nothing slides, because there is no direction to
// show: the old view fades out quickly, and only then does the new one fade
// in while it grows the last few percent to full size. The two are never on
// screen together. It is CSS transitions on opacity and scale, with
// @starting-style for the arrival, so choosing the old view again mid-change
// brings it back from where it is. With reduced motion the views do not
// change size: one fades out and the other fades in.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, useReducedMotion } from "./lib/motion"

export type FadeThroughProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /** A name for the view shown now. When it changes, the views swap. */
  viewKey: string
  /** The view shown now. */
  children: React.ReactNode
  /** Milliseconds the new view takes to fade in, once the old one has gone. */
  duration?: number
  /** Milliseconds the old view takes to fade out. Keep it well under the way in. */
  exitDuration?: number
  /** The size the new view grows from, 1 being full size. */
  scale?: number
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function FadeThrough({ viewKey, children, duration = 210, exitDuration = 90, scale = 0.92, className, style, ...rest }: FadeThroughProps) {
  const reduced = useReducedMotion()
  // The view shown now and, for a moment, the one it replaced. The order never
  // changes, so a view that comes back while it is still fading out is the
  // same element and fades back in from where it is.
  const [layers, setLayers] = React.useState<{ key: string; fresh: boolean }[]>([{ key: viewKey, fresh: false }])
  if (!layers.some((l) => l.key === viewKey)) setLayers([...layers, { key: viewKey, fresh: true }])
  const kept = React.useRef(new Map<string, React.ReactNode>())
  useIsoEffect(() => {
    kept.current.set(viewKey, children)
  })
  React.useEffect(() => {
    if (layers.length < 2) return
    return after(exitDuration + 80, () => {
      setLayers((list) => list.filter((l) => l.key === viewKey))
      for (const key of [...kept.current.keys()]) if (key !== viewKey) kept.current.delete(key)
    })
  }, [layers.length, viewKey, exitDuration])

  const out = reduced ? Math.min(exitDuration, 60) : exitDuration
  const into = reduced ? Math.min(duration, 120) : duration
  return (
    <div
      {...rest}
      className={cn("relative", className)}
      style={
        {
          ...style,
          "--ft-small": reduced ? 1 : scale,
          // Arriving: waits for the old view to go, then decelerates in.
          "--ft-in": `${into}ms cubic-bezier(0, 0, 0, 1) ${out}ms`,
          // Leaving: fades on an accelerating curve; once unseen it is made small again, ready to come back.
          "--ft-out": `${out}ms cubic-bezier(0.3, 0, 1, 1)`,
          "--ft-reset": `0s linear ${out}ms`,
        } as React.CSSProperties
      }
    >
      {layers.map((layer) => {
        const on = layer.key === viewKey
        return (
          <div
            key={layer.key}
            inert={!on}
            aria-hidden={on ? undefined : true}
            className={cn(
              on
                ? "relative scale-100 opacity-100 [transition:opacity_var(--ft-in),scale_var(--ft-in)]"
                : "pointer-events-none absolute inset-0 scale-(--ft-small) opacity-0 [transition:opacity_var(--ft-out),scale_var(--ft-reset)]",
              layer.fresh && "starting:scale-(--ft-small) starting:opacity-0"
            )}
          >
            {on ? children : kept.current.get(layer.key)}
          </div>
        )
      })}
    </div>
  )
}
