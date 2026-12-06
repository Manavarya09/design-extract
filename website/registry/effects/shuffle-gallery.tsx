"use client"

// designlang effects: Shuffle gallery.
// Written for the library; no third-party code.
// A grid of tiles of different heights, packed into columns. When the filter
// changes, the order is shuffled or the container is resized, every tile
// glides from where it was to where it belongs; tiles that leave shrink and
// fade, and tiles that arrive grow in.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion } from "./lib/fx"

export type ShuffleGalleryItem = {
  id: string
  /** Height divided by width. 1 is a square, 1.4 is a tall tile. */
  ratio?: number
  /** The filter this tile belongs to. */
  category?: string
  content: React.ReactNode
}

export type ShuffleGalleryProps = {
  items?: ShuffleGalleryItem[]
  /** A fixed number of columns. 0 works it out from the width. */
  columns?: number
  /** The narrowest a column may be, in pixels, when the number is worked out. */
  minColumnWidth?: number
  /** Space between tiles, in pixels. */
  gap?: number
  /** Seconds a tile takes to reach its new place. */
  duration?: number
  /** Seconds between one tile setting off and the next. */
  stagger?: number
  /** How the tiles move. */
  easing?: "smooth" | "spring" | "snappy"
  /** Show the filter and Shuffle buttons. */
  controls?: boolean
  /** Shuffle by itself every couple of seconds, while nobody is using it. */
  autoplay?: boolean
  /** Label of the filter that shows everything. */
  allLabel?: string
  /** Accessible name of the group of filter buttons. */
  filterLabel?: string
  className?: string
}

const NO_ITEMS: ShuffleGalleryItem[] = []
const EASINGS = {
  smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
  spring: "cubic-bezier(0.34, 1.45, 0.64, 1)",
  snappy: "cubic-bezier(0.7, 0, 0.2, 1)",
}
const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const CHIP =
  "inline-flex h-9 items-center rounded-button border border-input bg-background px-3.5 text-sm font-medium text-foreground hover:bg-card aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

type Box = { x: number; y: number; w: number; h: number }

export function ShuffleGallery({
  items = NO_ITEMS,
  columns = 0,
  minColumnWidth = 140,
  gap = 12,
  duration = 0.6,
  stagger = 0.025,
  easing = "smooth",
  controls = true,
  autoplay = false,
  allLabel = "All",
  filterLabel = "Show",
  className,
}: ShuffleGalleryProps) {
  const reduced = useReducedMotion()
  const grid = React.useRef<HTMLDivElement>(null)
  const tiles = React.useRef(new Map<string, HTMLElement>())
  const motion = React.useRef(new Map<string, Animation>())
  const placed = React.useRef(new Map<string, string>())
  // Where the tiles were in the plain grid, before the first packed layout.
  const before = React.useRef<Map<string, DOMRect> | null>(null)
  const lastWidth = React.useRef(0)

  const [width, setWidth] = React.useState(0)
  const [order, setOrder] = React.useState<string[] | null>(null)
  const [filter, setFilter] = React.useState<string | null>(null)
  const [leaving, setLeaving] = React.useState<string[]>([])

  const byId = React.useMemo(() => new Map(items.map((item) => [item.id, item])), [items])
  const categories = React.useMemo(
    () => [...new Set(items.map((item) => item.category).filter((c): c is string => Boolean(c)))],
    [items]
  )
  // The order as shuffled, with anything new on the end and anything gone dropped.
  const ids = React.useMemo(() => {
    const known = (order || []).filter((id) => byId.has(id))
    return [...known, ...items.map((item) => item.id).filter((id) => !known.includes(id))]
  }, [order, items, byId])
  const active = filter && categories.includes(filter) ? filter : null
  const showing = React.useMemo(
    () => ids.filter((id) => !active || byId.get(id)?.category === active),
    [ids, active, byId]
  )

  React.useEffect(() => {
    const el = grid.current
    if (!el || typeof ResizeObserver === "undefined") return
    const measure = () => {
      const next = Math.round(el.clientWidth)
      if (!lastWidth.current && next) {
        const from = new Map<string, DOMRect>()
        tiles.current.forEach((tile, id) => from.set(id, tile.getBoundingClientRect()))
        before.current = from
      }
      setWidth(next)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return () => observer.disconnect()
  }, [])

  // Each tile goes at the foot of whichever column is shortest.
  const layout = React.useMemo(() => {
    const boxes = new Map<string, Box>()
    if (!width) return { boxes, height: 0 }
    const most = Math.max(1, Math.floor((width + gap) / (Math.max(minColumnWidth, 40) + gap)))
    const n = columns > 0 ? Math.round(columns) : most
    const w = Math.max((width - gap * (n - 1)) / n, 1)
    const feet = new Array<number>(n).fill(0)
    for (const id of showing) {
      const item = byId.get(id)
      if (!item) continue
      let column = 0
      for (let c = 1; c < n; c++) if (feet[c] < feet[column] - 0.5) column = c
      const h = Math.round(w * (item.ratio || 1))
      boxes.set(id, { x: Math.round(column * (w + gap)), y: feet[column], w: Math.round(w), h })
      feet[column] += h + gap
    }
    return { boxes, height: Math.max(0, Math.max(...feet) - gap) }
  }, [width, gap, minColumnWidth, columns, showing, byId])

  const stay = leaving.filter((id) => byId.has(id) && !showing.includes(id))
  const rendered = width ? ids.filter((id) => showing.includes(id) || stay.includes(id)) : showing

  // First, last, invert, play. React never writes a tile's position, so what
  // is on the element here is still the old place, and what is on screen
  // includes any move that was cut short.
  useIsoEffect(() => {
    const host = grid.current
    if (!host || !width) return
    const origin = host.getBoundingClientRect()
    const resized = lastWidth.current !== 0 && lastWidth.current !== width
    lastWidth.current = width
    const first = before.current
    before.current = null
    const ease = EASINGS[easing] || EASINGS.smooth
    const ms = Math.max(duration, 0) * 1000
    let turn = 0
    for (const id of rendered) {
      const el = tiles.current.get(id)
      if (!el) continue
      const box = layout.boxes.get(id)
      if (!box) {
        // On its way out: shrink and fade where it stands, then go.
        if (el.dataset.fxLeaving || reduced) continue
        el.dataset.fxLeaving = "1"
        const was = getComputedStyle(el).opacity
        motion.current.get(id)?.cancel()
        const w = el.offsetWidth
        const h = el.offsetHeight
        const out = el.animate(
          [
            { transform: "none", opacity: was },
            { transform: `translate(${w * 0.2}px, ${h * 0.2}px) scale(0.6)`, opacity: 0 },
          ],
          { duration: Math.min(ms * 0.6, 320), easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }
        )
        motion.current.set(id, out)
        out.onfinish = () => setLeaving((list) => list.filter((other) => other !== id))
        continue
      }
      const target = `${box.x},${box.y},${box.w},${box.h}`
      const known = placed.current.has(id)
      // Already there, or already on its way there: leave it be.
      if (!el.dataset.fxLeaving && !first && placed.current.get(id) === target) {
        turn++
        continue
      }
      delete el.dataset.fxLeaving
      const from = first?.get(id) || (known ? el.getBoundingClientRect() : null)
      const opacity = known ? getComputedStyle(el).opacity : "1"
      motion.current.get(id)?.cancel()
      motion.current.delete(id)
      el.style.left = `${box.x}px`
      el.style.top = `${box.y}px`
      el.style.width = `${box.w}px`
      el.style.height = `${box.h}px`
      placed.current.set(id, target)
      if (reduced || ms === 0) continue
      const delay = resized ? 0 : Math.min(turn++ * stagger * 1000, 600)
      let frames: Keyframe[]
      if (from && from.width > 0) {
        const dx = from.left - origin.left - box.x
        const dy = from.top - origin.top - box.y
        const sx = from.width / box.w
        const sy = from.height / box.h
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01 && opacity === "1") continue
        frames = [
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity },
          { transform: "none", opacity: 1 },
        ]
      } else {
        frames = [
          { transform: `translate(${box.w * 0.2}px, ${box.h * 0.2}px) scale(0.6)`, opacity: 0 },
          { transform: "none", opacity: 1 },
        ]
      }
      const move = el.animate(frames, { duration: resized ? Math.min(ms, 300) : ms, delay, easing: ease, fill: "backwards" })
      motion.current.set(id, move)
      move.onfinish = () => {
        if (motion.current.get(id) === move) motion.current.delete(id)
      }
    }
    placed.current.forEach((_, id) => {
      if (!rendered.includes(id)) placed.current.delete(id)
    })
  })

  React.useEffect(() => {
    const running = motion.current
    return () => {
      running.forEach((animation) => animation.cancel())
      running.clear()
    }
  }, [])

  const choose = (next: string | null) => {
    if (next === active) return
    const kept = ids.filter((id) => !next || byId.get(id)?.category === next)
    // The ones on show now that will not be: kept in the page while they fade.
    setLeaving(reduced ? [] : showing.filter((id) => !kept.includes(id)))
    setFilter(next)
  }
  const shuffle = () => {
    const next = [...ids]
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[next[i], next[j]] = [next[j], next[i]]
    }
    // A shuffle that changes nothing is no shuffle.
    if (next.length > 1 && next.every((id, i) => id === ids[i])) next.push(next.shift() as string)
    setOrder(next)
  }

  // Shuffling by itself. It waits while the pointer or the focus is inside.
  const busy = React.useRef(false)
  const play = React.useRef(() => {})
  play.current = () => {
    if (!busy.current) shuffle()
  }
  React.useEffect(() => {
    if (!autoplay || reduced) return
    const first = setTimeout(() => play.current(), 900)
    const timer = setInterval(() => play.current(), 2600)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [autoplay, reduced])

  const total = showing.length

  return (
    <div
      className={cn("w-full", className)}
      onPointerEnter={() => (busy.current = true)}
      onPointerLeave={() => (busy.current = false)}
      onFocus={() => (busy.current = true)}
      onBlur={() => (busy.current = false)}
    >
      {controls ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label={filterLabel} className="flex flex-wrap gap-2">
            {[null, ...categories].map((category) => (
              <button key={category ?? ""} type="button" aria-pressed={active === category} className={CHIP} onClick={() => choose(category)}>
                {category ?? allLabel}
              </button>
            ))}
          </div>
          <button type="button" className={CHIP} onClick={shuffle}>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="mr-2 size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1.5 4.5h2.3c3.4 0 4.6 7 8 7h2.7M1.5 11.5h2.3c1 0 1.8-.6 2.5-1.5M9.3 6c.7-.9 1.5-1.5 2.5-1.5h2.7M12.5 2.5l2 2-2 2M12.5 9.5l2 2-2 2" />
            </svg>
            Shuffle
          </button>
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Showing ${total} of ${items.length}${active ? `: ${active}` : ""}`}
      </p>
      <div
        ref={grid}
        role="list"
        className={
          width
            ? "relative transition-[height] ease-out motion-reduce:transition-none"
            : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        }
        style={width ? { height: layout.height, transitionDuration: `${Math.round(duration * 1000)}ms` } : undefined}
      >
        {rendered.map((id) => {
          const item = byId.get(id)
          if (!item) return null
          const gone = !showing.includes(id)
          return (
            <div
              key={id}
              ref={(el) => {
                if (el) tiles.current.set(id, el)
                else tiles.current.delete(id)
              }}
              role="listitem"
              aria-hidden={gone ? true : undefined}
              inert={gone}
              className={width ? "absolute origin-top-left will-change-transform" : undefined}
              style={width ? undefined : { aspectRatio: `1 / ${item.ratio || 1}` }}
            >
              {item.content}
            </div>
          )
        })}
      </div>
    </div>
  )
}
