"use client"

// designlang effects: Counter-scroll columns.
// Written for the library; no third-party code.
// A section that pins while you scroll through it. Its tall cards sit in two
// or three columns, and neighbouring columns travel in opposite directions
// in step with the scrolling: the first up, the next down. A card grows very
// slightly as it passes the middle, and a caption stays pinned over the
// middle or at the side. The cards are one list in reading order. With
// reduced motion, or when there is nothing to travel, it is a plain grid.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

export type CounterScrollColumnsProps = {
  /** Number of columns, 2 or 3. Three become two on a narrow screen. */
  columns?: 2 | 3
  /** How far you scroll while the section stays pinned, in pixels. Each column covers its whole length in that distance. */
  travel?: number
  /** Space between cards, in pixels. */
  gap?: number
  /** Width of a card divided by its height. 0.75 is three wide by four tall. */
  aspect?: number
  /** Size of a card as it passes the middle. 1 leaves every card the same size. */
  centreScale?: number
  /** Where the caption is pinned. */
  captionAt?: "centre" | "side"
  /** The caption: a heading, a line, a link. */
  caption?: React.ReactNode
  className?: string
  /** The cards. Each child is one card; they fill the rows from left to right. */
  children?: React.ReactNode
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

type Layout = { room: number; travel: number }

export function CounterScrollColumns({
  columns = 3,
  travel = 800,
  gap = 20,
  aspect = 0.75,
  centreScale = 1.05,
  captionAt = "centre",
  caption,
  className,
  children,
}: CounterScrollColumnsProps) {
  const root = React.useRef<HTMLElement>(null)
  const list = React.useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()
  const cards = React.Children.toArray(children)
  // Set once the browser has measured: the height to pin at and the distance travelled.
  const [layout, setLayout] = React.useState<Layout | null>(null)
  const pinned = !reduced && layout !== null && layout.travel > 0
  const frame = React.useRef<{ place: () => void; reach: (index: number) => void } | null>(null)

  React.useEffect(() => {
    const el = root.current
    const grid = list.current
    if (!el || !grid) return
    const items = Array.from(grid.children) as HTMLElement[]
    const clear = () => {
      for (const item of items) item.style.transform = ""
    }
    if (reduced) {
      clear()
      setLayout(null)
      return
    }
    const scroller = scrollParent(el)
    let raf = 0
    let room = 0
    let distance = 0
    let range = 0
    let cols = 1
    let tops: number[] = []
    let heights: number[] = []

    const measure = () => {
      room = scroller ? scroller.clientHeight : window.innerHeight
      cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").length)
      tops = items.map((item) => item.offsetTop - grid.offsetTop)
      heights = items.map((item) => item.offsetHeight)
      // What a column has to cover for its first and last cards both to be seen.
      range = Math.max(0, grid.offsetHeight - room)
      distance = range > 0 ? Math.max(Math.round(travel), 1) : 0
      setLayout((old) => (old && old.room === room && old.travel === distance ? old : { room, travel: distance }))
    }
    // The first column and every other one go up; the ones between go down.
    const shift = (col: number, progress: number) => (col % 2 === 0 ? -progress * range : (progress - 1) * range)
    const start = () => {
      const box = el.getBoundingClientRect().top
      return scroller ? scroller.scrollTop + box - scroller.getBoundingClientRect().top : window.scrollY + box
    }
    const place = () => {
      raf = 0
      if (distance <= 0) {
        clear()
        return
      }
      const at = scroller ? scroller.scrollTop : window.scrollY
      const progress = clamp((at - start()) / distance)
      items.forEach((item, i) => {
        const y = shift(i % cols, progress)
        const from = Math.abs(y + tops[i] + heights[i] / 2 - room / 2) / (room / 2)
        const near = 1 - clamp(from)
        const size = 1 + (centreScale - 1) * near * near * (3 - 2 * near)
        item.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${size.toFixed(4)})`
      })
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(place)
    }
    const refit = () => {
      measure()
      queue()
    }
    // Scrolls so that card `index` sits in the middle: used when one takes keyboard focus.
    const reach = (index: number) => {
      if (distance <= 0) return
      const col = index % cols
      const centre = clamp((tops[index] + heights[index] / 2 - room / 2) / range)
      const progress = col % 2 === 0 ? centre : 1 - centre
      const to = start() + progress * distance
      if (scroller) scroller.scrollTop = to
      else window.scrollTo(0, to)
    }
    frame.current = { place, reach }
    measure()
    place()
    const target: HTMLElement | Window = scroller || window
    target.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", refit)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refit)
    observer?.observe(grid)
    if (scroller) observer?.observe(scroller)
    return () => {
      target.removeEventListener("scroll", queue)
      window.removeEventListener("resize", refit)
      observer?.disconnect()
      if (raf) cancelAnimationFrame(raf)
      frame.current = null
      clear()
    }
  }, [reduced, travel, gap, aspect, centreScale, columns, captionAt, cards.length])

  // The pin changes the layout, so the cards are placed again straight after.
  React.useLayoutEffect(() => {
    frame.current?.place()
  }, [pinned, layout])

  const onFocus = (event: React.FocusEvent<HTMLUListElement>) => {
    const target = event.target as HTMLElement
    if (!pinned || !list.current || !target.matches(":focus-visible")) return
    const index = (Array.from(list.current.children) as HTMLElement[]).findIndex((item) => item.contains(target))
    if (index >= 0) frame.current?.reach(index)
  }

  const side = captionAt === "side"
  return (
    <section
      ref={root}
      className={cn("relative", className)}
      style={pinned && layout ? { height: layout.room + layout.travel } : undefined}
    >
      <div
        className={cn("relative", pinned && "sticky top-0 overflow-clip", side && "sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]", side && pinned && "sm:grid-rows-[minmax(0,1fr)]")}
        style={pinned && layout ? { height: layout.room, columnGap: gap } : { columnGap: gap }}
      >
        {caption ? (
          <div
            className={cn(
              "z-10",
              pinned
                ? side
                  ? "pointer-events-none absolute inset-x-0 bottom-0 grid place-items-center p-4 sm:static sm:h-full sm:place-items-center sm:p-0"
                  : "pointer-events-none absolute inset-0 grid place-items-center p-4"
                : side
                  ? "relative mb-6 sm:mb-0"
                  : "relative mb-6"
            )}
          >
            <div className="pointer-events-auto">{caption}</div>
          </div>
        ) : null}
        <ul
          ref={list}
          role="list"
          onFocus={onFocus}
          className={cn("m-0 grid list-none p-0", columns === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2")}
          style={{ gap }}
        >
          {cards.map((card, i) => (
            <li key={i} className="min-w-0 will-change-transform" style={{ aspectRatio: String(aspect) }}>
              {card}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
