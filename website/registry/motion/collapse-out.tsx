"use client"

// designlang motion: Collapse out.
// Written for the library; no third-party code.
// A list where a removed row shrinks away and the rows below close the gap.
// Take an item out of `items` and its row stays just long enough to leave.
// No height is animated. The row gives up its place in the layout at once;
// what is left of it is cut away from the bottom with clip-path while it
// fades, and the rows below are put back where they were with a transform
// and travel up on the same clock (FLIP, through the kit). Put the item back
// mid-flight and everything turns round from where it is. A new item opens
// the same way in reverse; the rows the page opens with are simply there.
// If focus was inside the row that left, it goes to the next row, so the
// keyboard is never left on nothing. With reduced motion the row goes and
// the others take its place at once.
// The rows are clipped 4px outside their own box: keep focus rings inside.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFlip, usePresence } from "./lib/motion"

export type CollapseItem = {
  id: string
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type CollapseOutProps = {
  /** The rows that are there. Leave one out and it collapses away. */
  items: CollapseItem[]
  /** Something under the list, such as a count. It travels with the rows. */
  footer?: React.ReactNode
  /** Milliseconds for the gap to close. */
  duration?: number
  /** The curve, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])"
const SHUT = "inset(-4px -4px 100% -4px)"

function Row({ item, open, arrives, onGone }: { item: CollapseItem; open: boolean; arrives: boolean; onGone: (id: string) => void }) {
  const ref = React.useRef<HTMLLIElement>(null)
  const { mounted, state } = usePresence(open, ref)
  // Decided once: a row the page opened with never plays an entrance.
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
        style={{ "--shut": SHUT } as React.CSSProperties}
        className={cn(
          // The cut and the fade. The fade is shorter: it leads on the way out and trails on the way in.
          "[clip-path:inset(-4px_-4px_0%_-4px)] transition-[clip-path,opacity] [transition-delay:0ms,var(--lead)] [transition-duration:var(--d),var(--fade)] ease-(--ease)",
          "group-data-[state=closed]/row:[clip-path:var(--shut)] group-data-[state=closed]/row:opacity-0 group-data-[state=closed]/row:[transition-delay:0ms]",
          fresh && "starting:[clip-path:var(--shut)] starting:opacity-0",
          "motion-reduce:transition-none"
        )}
      >
        {item.content}
      </div>
    </li>
  )
}

export function CollapseOut({ items, footer, duration = 200, easing = "cubic-bezier(0.2, 0, 0, 1)", label, className }: CollapseOutProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const flipper = useFlip(root, { duration, easing }, { size: false, name: "close" })
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)

  // Rows that have been taken out stay in the page, in their old place, until they have left.
  const cache = React.useRef(new Map<string, CollapseItem>())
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
    const rows = [...root.current.querySelectorAll<HTMLElement>("[data-flip]")]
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

  const fade = Math.round(duration * 0.75)
  return (
    <div
      ref={root}
      tabIndex={-1}
      style={{ "--d": `${duration}ms`, "--fade": `${fade}ms`, "--lead": `${duration - fade}ms`, "--ease": easing } as React.CSSProperties}
      className={cn("outline-none", className)}
    >
      <ul aria-label={label}>
        {next.map((id) => {
          const item = cache.current.get(id)
          return item ? <Row key={id} item={item} open={live.has(id)} arrives={started.current} onGone={onGone} /> : null
        })}
      </ul>
      {footer ? <div data-flip="collapse-out-footer">{footer}</div> : null}
    </div>
  )
}
