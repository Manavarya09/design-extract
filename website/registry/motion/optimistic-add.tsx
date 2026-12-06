"use client"

// designlang motion: Optimistic add.
// Written for the library; no third-party code.
// A list that shows a new item before the server has answered. The row is
// there at once, dimmed, and the rows below make room for it (FLIP, through
// the kit); nobody waits to see what they just did. Set its status to
// "confirmed" and it firms up to full strength. Set it to "failed" and it
// shakes its head, a short decaying wave played through the kit, and then
// onFailed is called so you can take it out; it fades and the gap closes.
// No height is animated. Each step is said politely through a status line.
// The shake only says "no": say what went wrong in words as well.
// With reduced motion the row appears and firms up with a short fade, the
// rows take their places at once, and a failure does not shake.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, animate, prefersReducedMotion, useFlip, usePresence } from "./lib/motion"

export type OptimisticStatus = "pending" | "confirmed" | "failed"

export type OptimisticItem = {
  id: string
  /** The row's name, for the announcements. */
  label: string
  /** Leave out for a row that was always there. */
  status?: OptimisticStatus
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type OptimisticAddProps = {
  items: OptimisticItem[]
  /** Called when a failed row has finished shaking: take it out of `items`. */
  onFailed?: (id: string) => void
  /** Something under the list, such as a count. It travels with the rows. */
  footer?: React.ReactNode
  /** Milliseconds for a row to firm up when it is confirmed. */
  duration?: number
  /** How strong a row is while it waits, from 0 to 1. */
  dim?: number
  /** Pixels the first swing of a failed row's shake travels. */
  distance?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What is said when a row arrives, and when it fails. */
  announce?: (label: string, status: OptimisticStatus) => string
  className?: string
}

/** The shake as keyframes: four swings of a sine wave that dies away, left first. */
function wave(distance: number): Keyframe[] {
  const swings = 4
  const steps = swings * 8
  const frames: Keyframe[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = i === steps ? 0 : -distance * Math.exp(-2.6 * (t - 1 / (2 * swings))) * Math.sin(Math.PI * swings * t)
    frames.push({ translate: `${x.toFixed(2)}px 0`, offset: t })
  }
  return frames
}

const SHAKE = 360

function Row({ item, open, arrives, distance, onGone, onFailed }: { item: OptimisticItem; open: boolean; arrives: boolean; distance: number; onGone: (id: string) => void; onFailed: (id: string) => void }) {
  const ref = React.useRef<HTMLLIElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, ref)
  // Decided once: a row the page opened with never plays an entrance.
  const [fresh] = React.useState(arrives)
  React.useEffect(() => {
    if (!mounted) onGone(item.id)
  }, [mounted, item.id, onGone])

  // Failed: shake, then say so. With reduced motion, wait as long without moving.
  const failed = item.status === "failed" && open
  const amount = React.useRef(distance)
  amount.current = distance
  React.useEffect(() => {
    if (!failed) return
    let live = true
    const done = () => {
      if (live) onFailed(item.id)
    }
    if (prefersReducedMotion()) {
      const stop = after(SHAKE, done)
      return () => {
        live = false
        stop()
      }
    }
    const shake = animate(inner.current, wave(amount.current), { duration: SHAKE, easing: "linear" })
    if (shake) shake.finished.then(done, () => {})
    else done()
    return () => {
      live = false
      shake?.cancel()
    }
  }, [failed, item.id, onFailed])

  if (!mounted) return null
  const waiting = item.status === "pending" || item.status === "failed"
  return (
    <li
      ref={ref}
      data-flip={item.id}
      data-state={state}
      inert={!open}
      aria-busy={item.status === "pending" || undefined}
      // Leaving: no height and no gap at once, so the rows below can come up.
      className="group/row pb-2 data-[state=closed]:h-0 data-[state=closed]:pb-0"
    >
      <div
        ref={inner}
        {...(item.status ? { "data-motion-track": "" } : null)}
        data-status={item.status}
        className={cn(
          "transition-opacity duration-(--firm) ease-out",
          waiting && "opacity-(--dim)",
          // Out: a short straight fade.
          "group-data-[state=closed]/row:opacity-0 group-data-[state=closed]/row:duration-120 group-data-[state=closed]/row:ease-linear",
          fresh && "starting:opacity-0",
          "motion-reduce:duration-[min(var(--firm),150ms)]"
        )}
      >
        {item.content}
      </div>
    </li>
  )
}

export function OptimisticAdd({
  items,
  onFailed,
  footer,
  duration = 150,
  dim = 0.6,
  distance = 6,
  label,
  announce = (name, status) => (status === "failed" ? `${name} could not be added` : `${name} added`),
  className,
}: OptimisticAddProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const flipper = useFlip(root, { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" }, { size: false, name: "open" })
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)

  // Rows that have been taken out stay in the page, in their old place, until they have left.
  const cache = React.useRef(new Map<string, OptimisticItem>())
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

  // Say what arrived and what failed. The status line is always in the page.
  const [said, setSaid] = React.useState("")
  const known = React.useRef<Map<string, OptimisticStatus | undefined> | null>(null)
  const say = React.useRef(announce)
  say.current = announce
  const states = items.map((item) => `${item.id}:${item.status || ""}`).join("\n")
  React.useEffect(() => {
    const before = known.current
    known.current = new Map(items.map((item) => [item.id, item.status]))
    started.current = true
    if (!before) return
    const news = items.filter((item) => (!before.has(item.id) && item.status !== "failed") || (item.status === "failed" && before.get(item.id) !== "failed"))
    if (news.length) setSaid(news.map((item) => say.current(item.label, item.status || "confirmed")).join(". "))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [states])

  const onGone = React.useCallback((id: string) => {
    cache.current.delete(id)
    redraw()
  }, [])
  const fail = React.useRef(onFailed)
  fail.current = onFailed
  const failedRow = React.useCallback((id: string) => fail.current?.(id), [])

  return (
    <div ref={root} style={{ "--firm": `${duration}ms`, "--dim": dim } as React.CSSProperties} className={className}>
      <ul aria-label={label}>
        {next.map((id) => {
          const item = cache.current.get(id)
          return item ? <Row key={id} item={item} open={live.has(id)} arrives={started.current} distance={distance} onGone={onGone} onFailed={failedRow} /> : null
        })}
      </ul>
      {footer ? <div data-flip="optimistic-add-footer">{footer}</div> : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  )
}
