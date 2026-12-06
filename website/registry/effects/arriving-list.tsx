"use client"

// designlang effects: Arriving list.
// Adapted from Magic UI (animated-list.tsx), https://github.com/magicuidesign/magicui
//
// MIT License
// Copyright (c) Magic UI
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// Changes: rewritten on the Web Animations API (motion library dropped;
// loops without end, keeps a fixed number in view and lets the oldest leave,
// arrives from the top or the bottom, lights each newcomer, waits while
// pointed at, focused, off screen or hidden; a full, still list with reduced
// motion).
//
// A feed that keeps arriving. Every so often the next item drops in at one
// end with a small spring, the ones already there slide along to make room,
// and the oldest fades out at the other end.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useInView, useReducedMotion } from "./lib/fx"

export type ArrivingListProps = {
  /** Seconds between arrivals. */
  interval?: number
  /** How many items are in view at once. */
  visible?: number
  /** The end new items arrive at. */
  from?: "top" | "bottom"
  /** Seconds an arrival, and the slide that makes room for it, takes. */
  duration?: number
  /** Colour of the light that marks the newest item. Any CSS colour. */
  highlight?: string
  /** Hold new arrivals while the pointer is over the list. It always holds while something inside has focus. */
  pauseOnHover?: boolean
  /** A name for the list, read by screen readers. */
  label?: string
  className?: string
  /** The items, oldest first. Each child becomes one list item; they come round again when they run out. */
  children?: React.ReactNode
}

type Entry = { key: number; child: number }

const SPRING = "cubic-bezier(0.34, 1.4, 0.5, 1)"
const GLIDE = "cubic-bezier(0.22, 1, 0.36, 1)"

export function ArrivingList({
  interval = 1.6,
  visible = 4,
  from = "top",
  duration = 0.55,
  highlight = "var(--ring)",
  pauseOnHover = true,
  label,
  className,
  children,
}: ArrivingListProps) {
  const root = React.useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(root)
  const kids = React.Children.toArray(children)
  const count = kids.length
  const shown = clamp(Math.round(visible), 1, Math.max(1, count))

  // Newest first. One more than `shown` is kept: the last one is on its way out.
  const start = React.useCallback(
    (): Entry[] => Array.from({ length: shown }, (_, i) => ({ key: shown - 1 - i, child: (shown - 1 - i) % Math.max(count, 1) })),
    [shown, count]
  )
  const [entries, setEntries] = React.useState<Entry[]>(start)
  const next = React.useRef(shown)
  const held = React.useRef({ hover: false, focus: false })
  const nodes = React.useRef(new Map<number, HTMLLIElement>())
  const tops = React.useRef(new Map<number, number>())
  const fresh = React.useRef<number | null>(null)

  // A different number in view, or different items: start again, full.
  const first = React.useRef(true)
  React.useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    next.current = shown
    fresh.current = null
    tops.current.clear()
    setEntries(start())
  }, [start, shown])

  React.useEffect(() => {
    if (reduced || !inView || count < 2) return
    const timer = window.setInterval(() => {
      if (document.hidden || held.current.focus || (pauseOnHover && held.current.hover)) return
      const key = next.current++
      fresh.current = key
      setEntries((now) => [{ key, child: key % count }, ...now].slice(0, shown + 1))
    }, Math.max(interval, 0.3) * 1000)
    return () => window.clearInterval(timer)
  }, [reduced, inView, count, shown, interval, pauseOnHover])

  // After each arrival: slide what moved from where it was, spring the
  // newcomer in, and let the oldest fade out along the same path.
  React.useLayoutEffect(() => {
    const before = tops.current
    const after = new Map<number, number>()
    const staying = entries.slice(0, shown)
    for (const entry of staying) {
      const node = nodes.current.get(entry.key)
      if (node) after.set(entry.key, node.offsetTop)
    }
    const arrived = fresh.current
    fresh.current = null
    const ms = Math.max(duration, 0.05) * 1000
    if (arrived !== null && !reduced && typeof root.current?.animate === "function") {
      let shift = 0
      for (const entry of staying) {
        const node = nodes.current.get(entry.key)
        const was = before.get(entry.key)
        const now = after.get(entry.key)
        if (!node || now === undefined) continue
        if (entry.key === arrived) {
          node.animate(
            [
              { opacity: 0, transform: `translateY(${from === "top" ? -18 : 18}px) scale(0.72)` },
              { opacity: 1, transform: "none" },
            ],
            { duration: ms, easing: SPRING }
          )
          node.animate(
            [
              { boxShadow: `0 0 0 1.5px ${highlight}, 0 0 2.6rem -0.2rem color-mix(in oklab, ${highlight} 70%, transparent)` },
              { boxShadow: `0 0 0 1.5px color-mix(in oklab, ${highlight} 0%, transparent), 0 0 2.6rem -0.2rem color-mix(in oklab, ${highlight} 0%, transparent)` },
            ],
            { duration: Math.max(ms * 2.6, 900), easing: "ease-out" }
          )
        } else if (was !== undefined && was !== now) {
          shift = now - was
          node.animate([{ transform: `translateY(${was - now}px)` }, { transform: "none" }], { duration: ms, easing: GLIDE })
        }
      }
      const leaving = entries[shown]
      const gone = leaving ? nodes.current.get(leaving.key) : null
      const was = leaving ? before.get(leaving.key) : undefined
      if (gone && was !== undefined) {
        gone.style.top = `${was}px`
        gone.animate(
          [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: `translateY(${shift}px) scale(0.94)` },
          ],
          { duration: ms, easing: GLIDE }
        )
      }
    }
    tops.current = after
  }, [entries, shown, duration, from, highlight, reduced])

  const inFlow = entries.slice(0, shown)
  const ordered = from === "bottom" ? [...inFlow].reverse() : inFlow
  const leaving = reduced ? undefined : entries[shown]
  const keep = (key: number) => (node: HTMLLIElement | null) => {
    if (node) nodes.current.set(key, node)
    else nodes.current.delete(key)
  }

  return (
    <ul
      ref={root}
      aria-label={label}
      className={cn("relative m-0 flex w-full list-none flex-col gap-3 p-0", className)}
      onPointerEnter={() => (held.current.hover = true)}
      onPointerLeave={() => (held.current.hover = false)}
      onFocus={() => (held.current.focus = true)}
      onBlur={() => (held.current.focus = false)}
    >
      {ordered.map((entry) => (
        <li key={entry.key} ref={keep(entry.key)} className="w-full min-w-0 rounded-card will-change-transform" style={{ transformOrigin: from === "top" ? "50% 0%" : "50% 100%" }}>
          {kids[entry.child]}
        </li>
      ))}
      {leaving ? (
        <li
          key={leaving.key}
          ref={keep(leaving.key)}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 rounded-card opacity-0"
        >
          {kids[leaving.child]}
        </li>
      ) : null}
    </ul>
  )
}
