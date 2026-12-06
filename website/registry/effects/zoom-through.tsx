"use client"

// designlang effects: Zoom through.
// Written for the library; no third-party code.
// A pinned section holding a cluster of framed pictures. Scrolling pushes the
// camera in through the middle one: every frame grows at its own rate and
// leaves past the edges, the headline tracks out and fades, and the middle
// picture grows until it fills the view and carries the next section.
// Follows whatever scrolls it, a box or the window.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useReducedMotion } from "./lib/fx"

export type ZoomThroughProps = {
  /** How many pictures, the middle one included. From 3 to 9. */
  frames?: number
  /** How large the nearest frame grows; the others grow less, by depth. */
  maxScale?: number
  /** How long the push lasts, in heights of the scrolling area. */
  distance?: number
  /** Corner radius of the frames, in pixels. */
  radius?: number
  /** A short headline over the cluster. It tracks out and fades as the camera moves. */
  headline?: string
  /** Draws picture number `index` (0 is the middle one). Without it the pictures are drawn in theme colours. */
  renderFrame?: (index: number) => React.ReactNode
  className?: string
  /** The next section: it appears over the middle picture once that fills the view. */
  children?: React.ReactNode
}

// Where each outer frame sits: centre x and y in per cent of the view, width
// in per cent (and a floor in rem), shape, and depth (1 is nearest the camera).
const SLOTS = [
  { x: 15, y: 27, w: 19, min: 5.5, ratio: 3 / 4, depth: 0.85 },
  { x: 85, y: 72, w: 20, min: 5.5, ratio: 3 / 4, depth: 1 },
  { x: 83, y: 22, w: 22, min: 6, ratio: 4 / 3, depth: 0.3 },
  { x: 14, y: 77, w: 21, min: 6, ratio: 4 / 3, depth: 0.42 },
  { x: 38, y: 11, w: 11, min: 3.5, ratio: 1, depth: 0.15 },
  { x: 65, y: 90, w: 13, min: 4, ratio: 4 / 3, depth: 0.7 },
  { x: 62, y: 9, w: 9, min: 3, ratio: 1, depth: 0.6 },
  { x: 34, y: 91, w: 10, min: 3.25, ratio: 3 / 4, depth: 0.25 },
]
const MIDDLE = { w: 26, min: 8.5, ratio: 4 / 3 }

const mix = (a: string, share: number, b = "transparent") => `color-mix(in oklab, ${a} ${share}%, ${b})`
const A = "var(--primary)"
const S = "var(--ring)"
const C = "var(--card)"
const B = "var(--background)"

// The pictures, drawn with gradients so they stay sharp at any size.
function Scene({ index }: { index: number }) {
  const kind = index % 8
  const fill = "absolute inset-0 overflow-hidden"
  if (kind === 0)
    return (
      <div
        className={fill}
        style={{ background: `radial-gradient(circle at 66% 42%, ${mix(S, 92, C)} 0 8%, transparent 8.4%), radial-gradient(circle at 66% 42%, ${mix(S, 60)}, transparent 44%), linear-gradient(to bottom, ${mix(A, 30, B)}, ${mix(A, 78, C)} 60%, ${mix(S, 40, A)})` }}
      >
        <div className="absolute -bottom-[34%] -left-[18%] h-[66%] w-[86%] rounded-[50%]" style={{ background: `linear-gradient(to bottom, ${mix(A, 62, B)}, ${mix(A, 30, B)})` }} />
        <div className="absolute -right-[32%] -bottom-[44%] h-[70%] w-[112%] rounded-[50%]" style={{ background: `linear-gradient(to bottom, ${mix(A, 36, B)}, ${mix(A, 12, B)})` }} />
      </div>
    )
  if (kind === 1)
    return (
      <div className={fill} style={{ background: `radial-gradient(circle at 20% 10%, ${mix(S, 40)}, transparent 58%), linear-gradient(160deg, ${mix(A, 32, C)}, ${mix(A, 8, B)})` }}>
        <div className="absolute bottom-0 left-[14%] h-[70%] w-[46%] rounded-t-full" style={{ background: `linear-gradient(to bottom, ${A}, ${mix(A, 42, B)})` }} />
        <div className="absolute right-[10%] bottom-0 h-[44%] w-[32%] rounded-t-full" style={{ background: `linear-gradient(to bottom, ${S}, ${mix(S, 30, B)})` }} />
      </div>
    )
  if (kind === 2)
    return <div className={fill} style={{ background: `radial-gradient(circle at 80% 18%, ${mix(S, 75)}, transparent 40%), repeating-radial-gradient(circle at 24% 80%, ${mix(A, 72, C)} 0 7%, ${mix(A, 22, B)} 7% 14%)` }} />
  if (kind === 3)
    return (
      <div className={fill} style={{ background: `linear-gradient(to bottom, ${mix(A, 16, B)} 0 58%, ${mix(A, 46, B)} 58%)` }}>
        <div
          className="absolute top-[18%] left-[27%] aspect-square w-[46%] rounded-full"
          style={{ background: `radial-gradient(circle at 36% 30%, ${mix(S, 92, C)}, ${A} 52%, ${mix(A, 30, B)} 78%)`, boxShadow: `0 0 3em ${mix(A, 70)}` }}
        />
      </div>
    )
  if (kind === 4)
    return <div className={fill} style={{ background: `linear-gradient(to top, ${mix(B, 55)}, transparent 70%), repeating-linear-gradient(115deg, ${S} 0 9%, ${mix(S, 30, B)} 9% 18%)` }} />
  if (kind === 5)
    return (
      <div className={fill} style={{ background: `linear-gradient(to bottom, ${mix(S, 46, A)}, ${mix(A, 60, C)})` }}>
        <div className="absolute bottom-0 left-[12%] h-[78%] w-[30%]" style={{ background: `repeating-linear-gradient(to bottom, transparent 0 9%, ${mix(S, 70)} 9% 12%), ${mix(A, 26, B)}` }} />
        <div className="absolute right-[14%] bottom-0 h-[54%] w-[36%]" style={{ background: `repeating-linear-gradient(to right, transparent 0 16%, ${mix(B, 60)} 16% 22%), ${mix(A, 70, B)}` }} />
      </div>
    )
  if (kind === 6)
    return <div className={fill} style={{ background: `radial-gradient(circle at 50% 100%, ${A} 0 38%, transparent 38.6%), radial-gradient(circle at 50% 100%, ${mix(A, 60)} 0 56%, transparent 56.6%), linear-gradient(to bottom, ${mix(S, 80, C)}, ${mix(S, 30, C)})` }} />
  return <div className={fill} style={{ background: `conic-gradient(from 210deg at 40% 60%, ${A}, ${mix(A, 20, B)}, ${S}, ${mix(A, 60, C)}, ${A})` }} />
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

const smooth = (from: number, to: number, value: number) => {
  const k = clamp((value - from) / (to - from))
  return k * k * (3 - 2 * k)
}

export function ZoomThrough({
  frames = 7,
  maxScale = 8,
  distance = 1.6,
  radius = 14,
  headline = "Selected work",
  renderFrame,
  className,
  children,
}: ZoomThroughProps) {
  const root = React.useRef<HTMLElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const count = clamp(Math.round(frames), 3, 9)
  const outer = SLOTS.slice(0, count - 1)
  const picture = (index: number) => (renderFrame ? renderFrame(index) : <Scene index={index} />)
  const glow = `0 1.5em 4em -1.5em ${mix(A, 55)}, 0 0 0 1px ${mix("var(--foreground)", 14)}`

  React.useEffect(() => {
    const el = root.current
    const view = stage.current
    if (!el || !view || reduced) return
    const scroller = scrollParent(el)
    const layers = Array.from(view.querySelectorAll<HTMLElement>("[data-zoom-layer]"))
    const middle = view.querySelector<HTMLElement>("[data-zoom-middle]")
    const title = view.querySelector<HTMLElement>("[data-zoom-title]")
    const next = view.querySelector<HTMLElement>("[data-zoom-next]")
    let raf = 0
    let tall = 0
    const update = () => {
      raf = 0
      const height = scroller ? scroller.clientHeight : window.innerHeight
      if (height !== tall) el.style.setProperty("--fx-zoom-view", `${(tall = height)}px`)
      const top = scroller ? scroller.getBoundingClientRect().top : 0
      const box = el.getBoundingClientRect()
      const progress = clamp((top - box.top) / Math.max(box.height - height, 1))
      // The push is over a little before the pin lets go, so the next section rests a moment.
      const linear = clamp(progress / 0.84)
      const t = lerp(linear, smooth(0, 1, linear), 0.5)
      const width = view.clientWidth
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

      layers.forEach((layer) => {
        const depth = Number(layer.dataset.zoomLayer)
        layer.style.transform = `scale(${Math.max(maxScale, 1) ** (t * (0.35 + 0.65 * depth))})`
        layer.style.opacity = String(1 - smooth(0.62, 0.92, t))
      })
      if (middle) {
        // Width and height grow on their own curves and meet the view exactly at the end.
        const w0 = Math.max((width * MIDDLE.w) / 100, MIDDLE.min * rem)
        const h0 = w0 / MIDDLE.ratio
        const w = w0 * (width / w0) ** t
        const h = h0 * (height / h0) ** t
        middle.style.width = `${w}px`
        middle.style.height = `${h}px`
        middle.style.fontSize = `${(16 * w) / w0}px`
        middle.style.borderRadius = `${radius * (w / w0) * (1 - smooth(0.6, 1, t))}px`
      }
      if (title) {
        const out = smooth(0, 0.5, t)
        title.style.opacity = String(1 - smooth(0.05, 0.42, t))
        title.style.letterSpacing = `${lerp(-0.035, 0.55, out)}em`
        title.style.textIndent = `${lerp(0, 0.55, out)}em`
        title.style.transform = `scale(${1 + out * 0.35})`
      }
      if (next) {
        const shown = smooth(0.8, 1, t)
        next.style.opacity = String(shown)
        next.style.transform = `translateY(${(1 - shown) * 24}px)`
        next.style.pointerEvents = shown > 0.9 ? "auto" : "none"
      }
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const target: HTMLElement | Window = scroller || window
    target.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(queue)
    observer?.observe(el)
    if (scroller) observer?.observe(scroller)
    update()
    // Focus landing in the next section before it has arrived brings it into view.
    const reveal = () => {
      const edge = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight
      const gap = el.getBoundingClientRect().bottom - edge
      if (gap > 1) (scroller || window).scrollBy(0, gap)
    }
    next?.addEventListener("focusin", reveal)
    return () => {
      target.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
      next?.removeEventListener("focusin", reveal)
      observer?.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [reduced, count, maxScale, distance, radius, headline])

  // Reduced motion: the headline, the pictures as a plain grid, then the next section.
  if (reduced)
    return (
      <section ref={root} className={cn("relative", className)}>
        <div className="mx-auto max-w-5xl px-6 py-14">
          {headline ? <h2 className="text-center text-display font-pack-display tracking-display text-balance">{headline}</h2> : null}
          <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {Array.from({ length: count }, (_, i) => (
              <li key={i} aria-hidden="true" className="relative aspect-[4/3] overflow-hidden border border-border" style={{ borderRadius: radius }}>
                {picture(i)}
              </li>
            ))}
          </ul>
        </div>
        {children ? (
          <div className="relative grid min-h-[26rem] overflow-hidden">
            <div aria-hidden="true" className="absolute inset-0">
              {picture(0)}
            </div>
            <div className="relative grid" style={{ background: mix(B, 48) }}>
              {children}
            </div>
          </div>
        ) : null}
      </section>
    )

  return (
    <section ref={root} className={cn("relative", className)} style={{ height: `calc(var(--fx-zoom-view, 100vh) * ${1 + Math.max(distance, 0.2)})` }}>
      <div ref={stage} className="sticky top-0 overflow-hidden" style={{ height: "var(--fx-zoom-view, 100vh)", containerType: "inline-size" }}>
        {outer.map((slot, i) => (
          <div key={i} aria-hidden="true" data-zoom-layer={slot.depth} className="pointer-events-none absolute inset-0" style={{ zIndex: slot.depth > 0.5 ? 3 : 1 }}>
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden"
              style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `max(${slot.w}%, ${slot.min}rem)`, aspectRatio: slot.ratio, borderRadius: radius, boxShadow: glow }}
            >
              {picture(i + 1)}
            </div>
          </div>
        ))}
        <div
          aria-hidden="true"
          data-zoom-middle=""
          className="absolute top-1/2 left-1/2 z-[2] -translate-x-1/2 -translate-y-1/2 overflow-hidden"
          style={{ width: `max(${MIDDLE.w}%, ${MIDDLE.min}rem)`, aspectRatio: MIDDLE.ratio, borderRadius: radius, boxShadow: glow }}
        >
          {picture(0)}
        </div>
        {headline ? (
          <h2
            data-zoom-title=""
            className="pointer-events-none absolute inset-0 z-[4] grid place-items-center text-center font-pack-display text-[min(12cqw,5.5rem)] leading-none tracking-display whitespace-nowrap"
            style={{ textShadow: `0 0 0.5em ${B}, 0 0.04em 0.18em ${mix(B, 80)}` }}
          >
            {headline}
          </h2>
        ) : null}
        {children ? (
          <div data-zoom-next="" className="absolute inset-0 z-[5] grid opacity-0" style={{ background: mix(B, 48), pointerEvents: "none" }}>
            {children}
          </div>
        ) : null}
      </div>
    </section>
  )
}
