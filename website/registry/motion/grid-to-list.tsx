"use client"

// designlang motion: Grid to list.
// Written for the library; no third-party code.
// A set of items that can be laid out as a grid of tiles or as a list of
// rows. When the view changes the page takes the new layout at once; each
// item is put back where it was with a transform and a spring carries it to
// its new place and size, one a few milliseconds after the other (FLIP). The
// contents of an item are scaled the other way so text never stretches, and
// anything inside marked data-flip-part travels to its own new spot within
// the item. Switch again mid-flight and every item turns round together from
// where it is, at the speed it has. With reduced motion the view changes at
// once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, clock, flip, prefersReducedMotion, type Box } from "./lib/motion"

export type GridToListProps = {
  /** The layout now. */
  view: "grid" | "list"
  /**
   * The items, each with a key. Lay each one out for the view yourself; mark
   * the pieces that change place inside it with data-flip-part="a name".
   */
  children: React.ReactNode
  /** Columns in the grid view. */
  columns?: number
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. */
  damping?: number
  /** Milliseconds between one item setting off and the next. */
  stagger?: number
  /** Each item's surface: border, background, corners. */
  itemClassName?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect()
  return { left: r.left, top: r.top, width: r.width, height: r.height }
}
const partsOf = (item: HTMLElement) => [...item.querySelectorAll<HTMLElement>("[data-flip-part]")]
const countersOf = (item: HTMLElement) => [...item.querySelectorAll<HTMLElement>("[data-flip-counter]")]
function release(item: HTMLElement) {
  for (const el of [item, ...countersOf(item), ...partsOf(item)]) {
    el.style.transform = ""
    el.style.transformOrigin = ""
  }
  item.style.borderRadius = ""
}

export function GridToList({ view, children, columns = 2, stiffness = 322, damping = 32, stagger = 18, itemClassName, className }: GridToListProps) {
  const root = React.useRef<HTMLUListElement>(null)
  const waits = React.useRef(new Set<() => void>())
  const feel = React.useRef({ stiffness, damping, stagger })
  feel.current = { stiffness, damping, stagger }

  // Measured while React is working out the change, when the page still shows
  // the old layout: where every item and every marked piece is, as drawn.
  const before = React.useRef<{ boxes: Map<HTMLElement, Box>; busy: boolean } | null>(null)
  if (root.current) {
    const boxes = new Map<HTMLElement, Box>()
    let busy = waits.current.size > 0
    for (const item of root.current.children) {
      if (!(item instanceof HTMLElement)) continue
      if (item.style.transform) busy = true
      boxes.set(item, boxOf(item))
      for (const part of partsOf(item)) boxes.set(part, boxOf(part))
    }
    before.current = { boxes, busy }
  }

  useIsoEffect(() => {
    const was = before.current
    before.current = null
    if (!was || !root.current) return
    const items = [...root.current.children].filter((el): el is HTMLElement => el instanceof HTMLElement && was.boxes.has(el))
    // Every transform comes off, so the new layout can be measured. Nothing is
    // painted in between, and the kit remembers the speed of what it was moving.
    for (const item of items) release(item)
    const now = new Map<HTMLElement, Box>()
    for (const item of items) {
      now.set(item, boxOf(item))
      for (const part of partsOf(item)) now.set(part, boxOf(part))
    }
    const differs = (a: Box, b: Box) => Math.abs(a.left - b.left) > 0.5 || Math.abs(a.top - b.top) > 0.5 || Math.abs(a.width - b.width) > 0.5 || Math.abs(a.height - b.height) > 0.5
    const moved = items.filter((item) => differs(was.boxes.get(item) as Box, now.get(item) as Box))
    if (!moved.length && !was.busy) return
    for (const cancel of waits.current) cancel()
    waits.current.clear()

    const timing = { spring: { stiffness: feel.current.stiffness, damping: feel.current.damping } }
    // A piece travels the difference between its old and its new spot inside the item.
    const inside = (item: HTMLElement, part: HTMLElement) => {
      const from = was.boxes.get(part) as Box
      const first = was.boxes.get(item) as Box
      const last = now.get(item) as Box
      return { left: from.left - (first.left - last.left), top: from.top - (first.top - last.top), width: from.width, height: from.height }
    }
    const start = (item: HTMLElement) => {
      // Pieces first, while the item is still where the layout puts it.
      for (const part of partsOf(item)) if (was.boxes.has(part)) flip(part, inside(item, part), timing, { size: false, name: "piece" })
      flip(item, was.boxes.get(item) as Box, timing, { name: "move" })
    }
    // Stagger only from rest. Mid-flight, every item turns round together.
    if (was.busy || prefersReducedMotion() || clock.flat === 0) {
      for (const item of items) start(item)
      return
    }
    moved.forEach((item, n) => {
      const wait = Math.min(n * feel.current.stagger, 240)
      if (wait <= 0) return start(item)
      // Until its turn, the item is held where it was.
      const first = was.boxes.get(item) as Box
      const last = now.get(item) as Box
      const sx = first.width / last.width
      const sy = first.height / last.height
      const radius = parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0
      item.style.transformOrigin = "0 0"
      item.style.transform = `translate(${(first.left - last.left).toFixed(2)}px, ${(first.top - last.top).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
      if (radius) item.style.borderRadius = `${(radius / sx).toFixed(2)}px / ${(radius / sy).toFixed(2)}px`
      for (const c of countersOf(item)) {
        c.style.transformOrigin = "0 0"
        c.style.transform = `scale(${(1 / sx).toFixed(4)}, ${(1 / sy).toFixed(4)})`
      }
      for (const part of partsOf(item)) {
        if (!was.boxes.has(part)) continue
        const from = inside(item, part)
        const to = now.get(part) as Box
        part.style.transform = `translate(${(from.left - to.left).toFixed(2)}px, ${(from.top - to.top).toFixed(2)}px)`
      }
      const cancel = after(wait, () => {
        waits.current.delete(cancel)
        release(item)
        start(item)
      })
      waits.current.add(cancel)
    })
  })
  React.useEffect(() => {
    const pending = waits.current
    return () => {
      for (const cancel of pending) cancel()
    }
  }, [])

  return (
    <ul ref={root} className={cn("grid gap-2", className)} style={{ gridTemplateColumns: `repeat(${view === "grid" ? columns : 1}, minmax(0, 1fr))` }}>
      {React.Children.map(children, (child) =>
        React.isValidElement(child) ? (
          <li key={child.key} className={cn("overflow-hidden rounded-card border border-border bg-card text-card-foreground", itemClassName)}>
            <div data-flip-counter="">{child}</div>
          </li>
        ) : null
      )}
    </ul>
  )
}
