"use client"

// designlang effects: Ticker.
// Written for the library; no third-party code.
// A band of items that moves sideways without end. It measures its items and
// repeats them until the width is full, eases to a stop under the pointer or
// when something inside has focus, and can be dragged and flicked. With two
// rows the items are shared between them and the rows move opposite ways.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type TickerProps = {
  /** Speed, in pixels a second. */
  speed?: number
  /** Which way the first row moves. */
  direction?: "left" | "right"
  /** Space between items, in pixels. */
  gap?: number
  /** Ease to a stop while the pointer is over it. It always stops while something inside has focus. */
  pauseOnHover?: boolean
  /** Let the band be dragged and flicked with the pointer. */
  draggable?: boolean
  /** Fade the band out at both edges. */
  fade?: boolean
  /** One row, or two that share the items and move opposite ways. */
  rows?: number
  /** Drawn after every item, for example a small mark. Hidden from screen readers. */
  separator?: React.ReactNode
  /** A name for the list, read by screen readers. */
  label?: string
  className?: string
  /** The items. Each child becomes one list item. */
  children?: React.ReactNode
}

type Row = { track: HTMLDivElement | null; first: HTMLUListElement | null; width: number }

export function Ticker({
  speed = 50,
  direction = "left",
  gap = 28,
  pauseOnHover = true,
  draggable = true,
  fade = true,
  rows = 2,
  separator = null,
  label,
  className,
  children,
}: TickerProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const items = React.Children.toArray(children)
  const rowCount = clamp(Math.round(rows), 1, Math.max(1, Math.min(2, items.length)))
  const rowRefs = React.useRef<Row[]>([])
  // How many times each row's items are drawn. One on the server; the real
  // number is measured before the first paint.
  const [copies, setCopies] = React.useState<number[]>([1, 1])

  // Everything the frame loop reads, kept out of React state.
  const live = React.useRef({
    at: 0, // how far the band has travelled, in pixels
    velocity: 0, // pixels a second, signed
    hover: false,
    focus: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastT: 0,
    flick: 0,
    moved: false,
    row: 0,
  })

  const groups = React.useMemo(() => {
    const out: React.ReactNode[][] = Array.from({ length: rowCount }, () => [])
    items.forEach((item, i) => out[i % rowCount].push(item))
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children, rowCount])

  const place = React.useCallback(() => {
    rowRefs.current.forEach((row, r) => {
      if (!row || !row.track || !row.width) return
      // Row two runs the other way, and starts half an item-set along.
      const sign = r % 2 ? -1 : 1
      const travelled = sign * live.current.at + (r % 2 ? row.width / 2 : 0)
      const x = ((travelled % row.width) + row.width) % row.width
      row.track.style.transform = `translate3d(${-x}px,0,0)`
    })
  }, [])

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || reduced) return
    const measure = () => {
      const next = [1, 1]
      rowRefs.current.forEach((row, r) => {
        if (!row || !row.first) return
        row.width = row.first.getBoundingClientRect().width + gap
        next[r] = row.width > gap ? Math.min(Math.ceil(el.clientWidth / row.width) + 1, 40) : 1
      })
      setCopies((old) => (old[0] === next[0] && old[1] === next[1] ? old : next))
      place()
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    for (const row of rowRefs.current) if (row && row.first) observer.observe(row.first)
    return () => observer.disconnect()
  }, [reduced, gap, rowCount, children, separator, place])

  useFrame(
    root,
    (_time, delta) => {
      const s = live.current
      if (s.dragging) return
      const base = (direction === "right" ? -1 : 1) * speed
      const target = (pauseOnHover && s.hover) || s.focus ? 0 : base
      // A flick is far from the target, so it takes longer to settle than a pause does.
      const rate = Math.abs(s.velocity) > Math.abs(base) * 1.5 + 40 ? 2.2 : 4.5
      s.velocity += (target - s.velocity) * (1 - Math.exp(-delta * rate))
      if (Math.abs(s.velocity) < 0.05 && target === 0) return
      s.at += s.velocity * delta
      place()
    },
    !reduced
  )

  // Dragging. The band follows the pointer; letting go hands over its speed.
  React.useEffect(() => {
    const el = root.current
    if (!el || reduced || !draggable) return
    const s = live.current
    const rowSign = () => (s.row % 2 ? -1 : 1)
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || s.pointerId !== -1) return
      s.pointerId = event.pointerId
      s.startX = s.lastX = event.clientX
      s.lastT = performance.now()
      s.flick = 0
      s.moved = false
      const rowEl = (event.target as Element).closest("[data-ticker-row]")
      s.row = rowEl ? Number(rowEl.getAttribute("data-ticker-row")) : 0
    }
    const move = (event: PointerEvent) => {
      if (event.pointerId !== s.pointerId) return
      if (!s.dragging) {
        if (Math.abs(event.clientX - s.startX) < 6) return
        s.dragging = true
        s.moved = true
        s.lastX = event.clientX
        el.setPointerCapture?.(event.pointerId)
        el.style.cursor = "grabbing"
      }
      const now = performance.now()
      const dx = event.clientX - s.lastX
      const dt = Math.max(now - s.lastT, 1) / 1000
      s.at -= dx * rowSign()
      s.flick = s.flick * 0.6 + (-dx / dt) * rowSign() * 0.4
      s.lastX = event.clientX
      s.lastT = now
      place()
    }
    const up = (event: PointerEvent) => {
      if (event.pointerId !== s.pointerId) return
      s.pointerId = -1
      if (!s.dragging) return
      s.dragging = false
      el.style.cursor = ""
      // A pointer that rested before letting go leaves no flick behind.
      s.velocity = performance.now() - s.lastT > 90 ? 0 : clamp(s.flick, -3000, 3000)
    }
    // A drag must not also follow the link it started on.
    const click = (event: MouseEvent) => {
      if (!s.moved) return
      s.moved = false
      event.preventDefault()
      event.stopPropagation()
    }
    const dragstart = (event: Event) => event.preventDefault()
    el.addEventListener("pointerdown", down)
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    el.addEventListener("click", click, true)
    el.addEventListener("dragstart", dragstart)
    return () => {
      el.removeEventListener("pointerdown", down)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      el.removeEventListener("click", click, true)
      el.removeEventListener("dragstart", dragstart)
      el.style.cursor = ""
      s.dragging = false
      s.pointerId = -1
    }
  }, [reduced, draggable, place])

  // Keyboard focus on an item that has travelled out of sight: bring the band
  // round so the item is in view, and undo any scrolling the browser did.
  const onFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    const s = live.current
    s.focus = true
    const el = root.current
    if (!el || reduced) return
    const target = event.target as HTMLElement
    const rowEl = target.closest("[data-ticker-row]") as HTMLElement | null
    if (!rowEl) return
    rowEl.scrollLeft = 0
    const box = el.getBoundingClientRect()
    const item = target.getBoundingClientRect()
    if (item.left >= box.left + 8 && item.right <= box.right - 8) return
    const sign = Number(rowEl.getAttribute("data-ticker-row")) % 2 ? -1 : 1
    s.at += sign * (item.left - box.left - Math.min(48, box.width / 6))
    s.velocity = 0
    place()
  }

  const itemClass = "flex shrink-0 items-center"
  const mask = fade
    ? "linear-gradient(to right, transparent, black 9%, black 91%, transparent)"
    : undefined

  // With reduced motion: every item once, wrapped and centred, nothing moving.
  if (reduced) {
    return (
      <div ref={root} className={cn("w-full px-6", className)}>
        <ul aria-label={label} className="flex flex-wrap items-center justify-center" style={{ columnGap: gap, rowGap: Math.min(gap, 16) }}>
          {items.map((item, i) => (
            <li key={i} className={itemClass} style={{ gap }}>
              {item}
              {separator && i < items.length - 1 ? <span aria-hidden="true" className="max-sm:hidden">{separator}</span> : null}
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div
      ref={root}
      className={cn(
        "grid w-full min-w-0 gap-3 overflow-hidden",
        draggable && "cursor-grab touch-pan-y select-none",
        className
      )}
      onPointerEnter={() => (live.current.hover = true)}
      onPointerLeave={() => (live.current.hover = false)}
      onFocus={onFocus}
      onBlur={() => (live.current.focus = false)}
    >
      {groups.map((group, r) => (
        <div
          key={r}
          data-ticker-row={r}
          className="min-w-0 overflow-hidden py-1"
          style={{ maskImage: mask, WebkitMaskImage: mask }}
        >
          <div
            ref={(node) => {
              rowRefs.current[r] = { ...(rowRefs.current[r] || { first: null, width: 0 }), track: node }
            }}
            className="flex w-max will-change-transform"
            style={{ gap }}
          >
            <ul
              ref={(node) => {
                rowRefs.current[r] = { ...(rowRefs.current[r] || { track: null, width: 0 }), first: node }
              }}
              aria-label={label ? (rowCount > 1 ? `${label}, row ${r + 1}` : label) : undefined}
              className="flex shrink-0 items-center"
              style={{ gap }}
            >
              {group.map((item, i) => (
                <li key={i} className={itemClass} style={{ gap }}>
                  {item}
                  {separator ? <span aria-hidden="true">{separator}</span> : null}
                </li>
              ))}
            </ul>
            {Array.from({ length: Math.max((copies[r] || 1) - 1, 0) }, (_, c) => (
              <div key={c} aria-hidden="true" inert className="flex shrink-0 items-center" style={{ gap }}>
                {group.map((item, i) => (
                  <div key={i} className={itemClass} style={{ gap }}>
                    {item}
                    {separator ? <span>{separator}</span> : null}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
