"use client"

// designlang motion: Height auto.
// Written for the library; no third-party code.
// A card that grows or shrinks to fit whatever content it is given, while the
// old content fades out and the new fades in. No height is animated. The page
// takes its new layout at once; the card's surface is a layer of its own that
// is scaled from the old height to the new one, the content is uncovered by a
// clip-path that keeps pace with it, and the footer and whatever follows the
// card travel from their old places with a transform (FLIP). The text itself
// is never scaled, so it cannot stretch. Change the content again mid-flight
// and everything carries on from where it is. With reduced motion the card is
// its new size at once and the content changes with a short fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, animate, flip, prefersReducedMotion, useReducedMotion, type Box } from "./lib/motion"

export type HeightAutoProps = {
  /** A name for what is shown now. When it changes, the content crossfades and the card resizes. */
  contentKey: string
  /** The content that changes. */
  children: React.ReactNode
  /** What stays at the top, whatever the content. */
  header?: React.ReactNode
  /** What stays at the bottom and travels with the edge. */
  footer?: React.ReactNode
  /** Milliseconds the resize takes. The new content fades in over the same time; the old is gone in half of it. */
  duration?: number
  /** The curve, as CSS. An ease-out: the card should start to move at once. */
  easing?: string
  /** The surface: its border, background and corners. */
  surfaceClassName?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect()
  return { left: r.left, top: r.top, width: r.width, height: r.height }
}

export function HeightAuto({ contentKey, children, header, footer, duration = 250, easing = "cubic-bezier(0.23, 1, 0.32, 1)", surfaceClassName, className }: HeightAutoProps) {
  const reduced = useReducedMotion()
  const root = React.useRef<HTMLDivElement>(null)
  const surface = React.useRef<HTMLDivElement>(null)
  const clip = React.useRef<HTMLDivElement>(null)
  const foot = React.useRef<HTMLDivElement>(null)
  const uncover = React.useRef<Animation | null>(null)

  // What is in the card: the content shown now and, for a moment, the content
  // it replaced. The order never changes, so content that comes back while it
  // is still fading out is the same element and fades back in from where it is.
  const [layers, setLayers] = React.useState<{ key: string; fresh: boolean }[]>([{ key: contentKey, fresh: false }])
  if (!layers.some((l) => l.key === contentKey)) setLayers([...layers, { key: contentKey, fresh: true }])
  const kept = React.useRef(new Map<string, React.ReactNode>())
  useIsoEffect(() => {
    kept.current.set(contentKey, children)
  })
  React.useEffect(() => {
    if (layers.length < 2) return
    return after(duration / 2 + 80, () => {
      setLayers((list) => list.filter((l) => l.key === contentKey))
      for (const key of [...kept.current.keys()]) if (key !== contentKey) kept.current.delete(key)
    })
  }, [layers.length, contentKey, duration])

  // Measured while React is working out the change, when the page still shows
  // the old layout: where the surface, the footer and what follows the card are.
  const before = React.useRef<{ surface: Box; foot: Box | null; rest: [HTMLElement, Box][] } | null>(null)
  if (root.current && surface.current) {
    const rest: [HTMLElement, Box][] = []
    for (let el = root.current.nextElementSibling; el; el = el.nextElementSibling) if (el instanceof HTMLElement) rest.push([el, boxOf(el)])
    before.current = { surface: boxOf(surface.current), foot: foot.current ? boxOf(foot.current) : null, rest }
  }
  useIsoEffect(() => {
    const was = before.current
    before.current = null
    if (!was || !root.current || !surface.current) return
    const grown = root.current.getBoundingClientRect().height - was.surface.height
    if (Math.abs(grown) < 0.5) return
    const timing = { duration, easing }
    flip(surface.current, was.surface, timing, { name: "resize" })
    if (foot.current && was.foot) flip(foot.current, was.foot, timing, { size: false })
    for (const [el, box] of was.rest) if (el.isConnected) flip(el, box, timing, { size: false })
    uncover.current?.cancel()
    // Past its bottom edge the content is covered by this much, less and less.
    // A negative number uncovers the old, taller content while the card shrinks.
    if (!prefersReducedMotion()) uncover.current = animate(clip.current, [{ clipPath: `inset(0px 0px ${grown.toFixed(2)}px 0px)` }, { clipPath: "inset(0px 0px 0px 0px)" }], timing)
  })

  const fade = reduced ? Math.min(duration, 150) : duration
  return (
    <div ref={root} className={cn("relative isolate text-card-foreground", className)} style={{ "--ha-in": `${fade}ms`, "--ha-out": `${Math.round(fade / 2)}ms` } as React.CSSProperties}>
      <div ref={surface} aria-hidden="true" data-motion-track="" className={cn("pointer-events-none absolute inset-0 -z-10 rounded-card border border-border bg-card", surfaceClassName)} />
      {header}
      <div ref={clip} className="relative">
        {layers.map((layer) => {
          const on = layer.key === contentKey
          return (
            <div
              key={layer.key}
              inert={!on}
              aria-hidden={on ? undefined : true}
              className={cn(
                "transition-opacity ease-out motion-reduce:ease-linear",
                on ? "relative opacity-100 duration-(--ha-in)" : "pointer-events-none absolute inset-x-0 top-0 opacity-0 duration-(--ha-out)",
                layer.fresh && "starting:opacity-0"
              )}
            >
              {on ? children : kept.current.get(layer.key)}
            </div>
          )
        })}
      </div>
      {footer ? <div ref={foot}>{footer}</div> : null}
    </div>
  )
}
