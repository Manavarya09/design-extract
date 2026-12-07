"use client"

// designlang motion: List remove.
// Written for the library; no third-party code.
// A list where a removed row fades away and the rows below close the gap.
// Take an item out of `items` and its row stays just long enough to leave:
// it gives up its place in the layout at once and fades where it was, a
// touch smaller, while the rows below are put back where they were with a
// transform and travel up over it (FLIP, through the kit). No height is
// animated. Put the item back mid-flight and everything turns round from
// where it is. If focus was inside the row that left, it goes to the row
// that took its place, or the one above when it was the last, or the list
// itself when it was the only one: the keyboard is never left on nothing.
// With reduced motion the row goes and the others take its place at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFlip, usePresence } from "./lib/motion"

export type ListRemoveItem = {
  id: string
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type ListRemoveProps = {
  /** The rows that are there. Leave one out and it fades while the gap closes. */
  items: ListRemoveItem[]
  /** Something under the list, such as a count. It travels with the rows. */
  footer?: React.ReactNode
  /** Milliseconds for the gap to close. */
  duration?: number
  /** Milliseconds for the row to fade. */
  fadeDuration?: number
  /** The curve the rows travel on, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])"

function Row({ item, open, arrives, onGone }: { item: ListRemoveItem; open: boolean; arrives: boolean; onGone: (id: string) => void }) {
  const ref = React.useRef<HTMLLIElement>(null)
  const { mounted, state } = usePresence(open, ref)
  // Decided once: a row the page opened with is simply there; one put back later fades in.
  const [fresh] = React.useState(arrives)
  React.useEffect(() => {
    if (!mounted) onGone(item.id)
  }, [mounted, item.id, onGone])
  if (!mounted) return null
  return (
    <li
      ref={ref}
      data-flip={item.id}
      data-state={state}
      inert={!open}
      // Leaving: no height and no gap at once, so the rows below can come up.
      className="group/row pb-2 data-[state=closed]:h-0 data-[state=closed]:pb-0"
    >
      <div
        data-motion-track=""
        className={cn(
          // A fade this short is linear: there is no time for a curve to be seen.
          "transition-[opacity,scale] duration-(--fade) ease-linear",
          "group-data-[state=closed]/row:scale-[0.98] group-data-[state=closed]/row:opacity-0",
          fresh && "starting:opacity-0",
          "motion-reduce:transition-none"
        )}
      >
        {item.content}
      </div>
    </li>
  )
}

export function ListRemove({ items, footer, duration = 200, fadeDuration = 120, easing = "cubic-bezier(0.2, 0, 0, 1)", label, className }: ListRemoveProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const flipper = useFlip(root, { duration, easing }, { size: false, name: "close" })
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)

  // Rows that have been taken out stay in the page, in their old place, until they have left.
  const cache = React.useRef(new Map<string, ListRemoveItem>())
  const order = React.useRef<string[]>([])
  const started = React.useRef(false)
  const live = new Set(items.map((item) => item.id))
  for (const item of items) cache.current.set(item.id, item)
  const next = items.map((item) => item.id)
  order.current.forEach((id, i) => {
    if (live.has(id) || !cache.current.has(id)) return
    let at = 0
    for (let j = i - 1; j >= 0; j--) {
      const k = next.indexOf(order.current[j])
      if (k >= 0) {
        at = k + 1
        break
      }
    }
    next.splice(at, 0, id)
  })
  order.current = next

  // The list changed: measure every row before the page does, and note a row that takes focus with it.
  const key = items.map((item) => item.id).join("\n")
  const seen = React.useRef(key)
  const lost = React.useRef<string | null>(null)
  if (seen.current !== key) {
    seen.current = key
    flipper.read()
    const active = typeof document === "undefined" ? null : document.activeElement
    const row = active && root.current?.contains(active) ? active.closest<HTMLElement>("[data-flip]") : null
    const id = row?.dataset.flip
    lost.current = id && !live.has(id) ? id : null
  }
  useIsoEffect(() => {
    started.current = true
    const id = lost.current
    lost.current = null
    if (!id || !root.current) return
    // The next row that is staying, else the one before, else the list itself.
    const rows = [...root.current.querySelectorAll<HTMLElement>("li[data-flip]")]
    const from = rows.findIndex((row) => row.dataset.flip === id)
    const target = [...rows.slice(from + 1), ...rows.slice(0, Math.max(from, 0)).reverse()]
      .filter((row) => !row.inert)
      .map((row) => (row.matches(FOCUSABLE) ? row : row.querySelector<HTMLElement>(FOCUSABLE)))
      .find(Boolean)
    ;(target || root.current).focus({ preventScroll: true })
  })

  const onGone = React.useCallback((id: string) => {
    cache.current.delete(id)
    redraw()
  }, [])

  return (
    <div ref={root} tabIndex={-1} style={{ "--fade": `${fadeDuration}ms` } as React.CSSProperties} className={cn("outline-none", className)}>
      <ul aria-label={label}>
        {next.map((id) => {
          const item = cache.current.get(id)
          return item ? <Row key={id} item={item} open={live.has(id)} arrives={started.current} onGone={onGone} /> : null
        })}
      </ul>
      {footer ? <div data-flip="list-remove-footer">{footer}</div> : null}
    </div>
  )
}
