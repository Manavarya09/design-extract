"use client"

// designlang motion: List insert.
// Written for the library; no third-party code.
// A list where a new row opens its own space and then fades in. Add an item
// to `items` and the row takes its place in the layout at once; the rows
// below are put back where they were with a transform and travel down to
// make room (FLIP, through the kit), and the new row fades in once most of
// the space is there. No height is animated. Take the item out again and the
// row fades quickly while the gap closes; put it back mid-flight and
// everything turns round from where it is. The rows the page opens with are
// simply there. Each new row is announced politely through a status line.
// With reduced motion the space opens at once and the row fades in, in 150ms
// or less.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFlip, usePresence } from "./lib/motion"

export type ListInsertItem = {
  id: string
  /** The row's name, for the announcement. */
  label: string
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type ListInsertProps = {
  /** The rows that are there. Add one and it opens its space and fades in. */
  items: ListInsertItem[]
  /** Something under the list, such as a count. It travels with the rows. */
  footer?: React.ReactNode
  /** Milliseconds for the rows below to make room. */
  duration?: number
  /** Milliseconds for the new row to fade in. */
  fadeDuration?: number
  /** Milliseconds the new row waits before it fades in, while the space opens. */
  delay?: number
  /** The curve the rows travel on, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  /** What is said when a row arrives. */
  announce?: (label: string) => string
  className?: string
}

function Row({ item, open, arrives, onGone }: { item: ListInsertItem; open: boolean; arrives: boolean; onGone: (id: string) => void }) {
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
        className={cn(
          // In: wait for the space, then fade. Out: fade at once, and faster.
          "transition-opacity delay-(--wait) duration-(--fade) ease-out",
          "group-data-[state=closed]/row:opacity-0 group-data-[state=closed]/row:delay-0 group-data-[state=closed]/row:duration-(--out)",
          fresh && "starting:opacity-0",
          "motion-reduce:delay-0 motion-reduce:duration-[min(var(--fade),150ms)]"
        )}
      >
        {item.content}
      </div>
    </li>
  )
}

export function ListInsert({
  items,
  footer,
  duration = 200,
  fadeDuration = 150,
  delay = 100,
  easing = "cubic-bezier(0.2, 0, 0, 1)",
  label,
  announce = (name) => `${name} added`,
  className,
}: ListInsertProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const flipper = useFlip(root, { duration, easing }, { size: false, name: "open" })
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)

  // Rows that have been taken out stay in the page, in their old place, until they have left.
  const cache = React.useRef(new Map<string, ListInsertItem>())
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

  // The list changed: measure every row before the page does.
  const key = items.map((item) => item.id).join("\n")
  const seen = React.useRef(key)
  if (seen.current !== key) {
    seen.current = key
    flipper.read()
  }

  // Say what arrived. The status line is always in the page, so a change in it is announced.
  const [said, setSaid] = React.useState("")
  const known = React.useRef<Set<string> | null>(null)
  const say = React.useRef(announce)
  say.current = announce
  React.useEffect(() => {
    const before = known.current
    known.current = new Set(items.map((item) => item.id))
    started.current = true
    if (!before) return
    const added = items.filter((item) => !before.has(item.id))
    setSaid(added.map((item) => say.current(item.label)).join(". "))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const onGone = React.useCallback((id: string) => {
    cache.current.delete(id)
    redraw()
  }, [])

  return (
    <div
      ref={root}
      style={{ "--fade": `${fadeDuration}ms`, "--out": `${Math.round(fadeDuration * 0.8)}ms`, "--wait": `${delay}ms` } as React.CSSProperties}
      className={className}
    >
      <ul aria-label={label}>
        {next.map((id) => {
          const item = cache.current.get(id)
          return item ? <Row key={id} item={item} open={live.has(id)} arrives={started.current} onGone={onGone} /> : null
        })}
      </ul>
      {footer ? <div data-flip="list-insert-footer">{footer}</div> : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  )
}
