"use client"

// designlang motion: Drag reorder.
// Written for the library; no third-party code.
// A list you put in order by hand. Press a row and it lifts: it grows a
// little and a shadow layer fades in over it (the shadow itself is never
// animated). It follows the pointer; when it has covered half of a
// neighbour the two change places in the page at once, and the neighbour is
// carried to its new slot on a spring (FLIP, through the kit) while the
// picked row stays under the pointer. Let go and it settles into its slot
// on the same spring, at the speed it was moving. No drag library.
// From the keyboard: Tab to a row's handle, Space picks it up, the arrow
// keys move it, Space drops it, Escape puts it back, and each step is said
// aloud. On a touch screen only the handle drags, so the list still scrolls.
// A change of order from outside is shown the same way: the row that moved
// furthest is lifted, carried and set down.
// With reduced motion the row still follows the pointer, since that is the
// person's own movement; nothing lifts, and rows change places at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, clock, prefersReducedMotion, rubber, useDrag, useFlip, useSpring, type Spring } from "./lib/motion"

export type ReorderItem = {
  id: string
  /** The row's name, for the handle and the announcements. */
  label: string
  /** What the row shows beside its handle. */
  content: React.ReactNode
}

export type ReorderEvent = "picked" | "moved" | "dropped" | "cancelled"

export type DragReorderProps = {
  /** The rows, in order. */
  items: ReorderItem[]
  /** Called with the ids in their new order each time two rows change places. */
  onReorder: (ids: string[]) => void
  /** The spring's stiffness, for the rows that make way and for the drop. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** How large the picked row grows. 1 is no growth. */
  scale?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What is said aloud at each step of a keyboard move. */
  describe?: (event: ReorderEvent, label: string, position: number, count: number) => string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const say = (event: ReorderEvent, label: string, position: number, count: number) =>
  event === "picked"
    ? `${label} picked up, position ${position} of ${count}. Arrow keys move it, Space drops it, Escape puts it back.`
    : event === "moved"
      ? `${label}, position ${position} of ${count}.`
      : event === "dropped"
        ? `${label} dropped at position ${position} of ${count}.`
        : `Move cancelled. ${label} is back at position ${position} of ${count}.`

type RowApi = {
  li: HTMLLIElement | null
  handle: HTMLButtonElement | null
  /** How far the row is from its slot now, in pixels. */
  offset(): number
  /** Be this far from the slot, now. */
  place(y: number): void
  /** Travel back to the slot, starting at this speed. */
  settle(velocity: number): void
  lift(on: boolean): void
  /** Take the pointer again: a row that is moved in the page loses its hold on it. */
  capture(pointer: number): void
}

type Control = {
  register(id: string, api: RowApi | null): void
  grab(id: string, event: PointerEvent): boolean
  dragTo(id: string, dy: number): void
  release(id: string, velocity: number): void
  key(id: string, event: React.KeyboardEvent): void
  click(id: string, event: React.MouseEvent): void
  blur(id: string): void
}

function Row({ item, mode, spring, scale, hint, control }: { item: ReorderItem; mode: "pointer" | "keys" | null; spring: Spring; scale: number; hint: string; control: Control }) {
  const li = React.useRef<HTMLLIElement>(null)
  const card = React.useRef<HTMLDivElement>(null)
  const glow = React.useRef<HTMLSpanElement>(null)
  const handle = React.useRef<HTMLButtonElement>(null)
  // Above its neighbours from the moment it is picked until it has settled.
  const [raised, setRaised] = React.useState(false)
  const now = React.useRef({ y: 0, lift: 0, scale })
  now.current.scale = scale

  const paint = React.useCallback(() => {
    const el = card.current
    if (!el) return
    const { y, lift } = now.current
    el.style.translate = Math.abs(y) > 0.01 ? `0 ${y.toFixed(2)}px` : ""
    el.style.scale = lift > 0.001 ? (1 + lift * (now.current.scale - 1)).toFixed(4) : ""
    if (glow.current) glow.current.style.opacity = Math.min(Math.max(lift, 0), 1).toFixed(3)
  }, [])
  const y = useSpring([0], spring, ([v]) => { now.current.y = v; paint() }, { name: "settle" })
  const lift = useSpring([0], spring, ([v]) => { now.current.lift = v; paint() }, {
    name: "lift",
    onRest: () => {
      if (now.current.lift < 0.01) setRaised(false)
    },
  })

  React.useEffect(() => {
    control.register(item.id, {
      get li() { return li.current },
      get handle() { return handle.current },
      offset: () => now.current.y,
      place: (v) => y.jump([v]),
      settle: (velocity) => y.to([0], [velocity]),
      lift: (on) => {
        if (on) setRaised(true)
        lift.to([on ? 1 : 0])
      },
      capture: (pointer) => {
        try { card.current?.setPointerCapture(pointer) } catch { /* the pointer has gone */ }
      },
    })
    return () => control.register(item.id, null)
  }, [control, item.id, y, lift])

  useDrag(card, {
    onStart: (event) => control.grab(item.id, event),
    onMove: (_dx, dy) => control.dragTo(item.id, dy),
    onEnd: (_vx, vy) => control.release(item.id, vy),
  })

  return (
    // While the pointer holds it the row is left out of the FLIP: it is where the pointer is.
    <li ref={li} {...(mode === "pointer" ? null : { "data-flip": item.id })} className={cn("relative", raised && "z-10")}>
      <div
        ref={card}
        data-held={mode ? "" : undefined}
        className="relative flex cursor-grab items-center rounded-card border border-border bg-card text-card-foreground select-none data-held:cursor-grabbing"
      >
        <span ref={glow} aria-hidden="true" className="pointer-events-none absolute -inset-px rounded-card border border-foreground/40 opacity-0 shadow-xl" />
        <button
          ref={handle}
          type="button"
          data-reorder-handle=""
          aria-label={`Reorder ${item.label}`}
          aria-describedby={hint}
          aria-pressed={mode === "keys"}
          onKeyDown={(event) => control.key(item.id, event)}
          onKeyUp={(event) => {
            // The keydown has done the work; a button's own click on Space would do it twice.
            if (event.key === " ") event.preventDefault()
          }}
          onClick={(event) => control.click(item.id, event)}
          onBlur={() => control.blur(item.id)}
          className="grid h-11 w-10 shrink-0 cursor-grab touch-none place-items-center rounded-card text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="currentColor">
            <circle cx="5.5" cy="3.5" r="1.25" />
            <circle cx="10.5" cy="3.5" r="1.25" />
            <circle cx="5.5" cy="8" r="1.25" />
            <circle cx="10.5" cy="8" r="1.25" />
            <circle cx="5.5" cy="12.5" r="1.25" />
            <circle cx="10.5" cy="12.5" r="1.25" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">{item.content}</div>
      </div>
    </li>
  )
}

export function DragReorder({ items, onReorder, stiffness = 439, damping = 35.6, scale = 1.03, label, describe = say, className }: DragReorderProps) {
  const uid = React.useId()
  const root = React.useRef<HTMLOListElement>(null)
  const spring = React.useMemo(() => ({ stiffness, damping }), [stiffness, damping])
  const flipper = useFlip(root, { spring }, { size: false, name: "make way" })
  const rows = React.useRef(new Map<string, RowApi>())
  const [picked, setPicked] = React.useState<{ id: string; mode: "pointer" | "keys"; origin: string[] } | null>(null)
  const [said, setSaid] = React.useState("")

  const ids = items.map((item) => item.id)
  const live = React.useRef({ ids, items, picked, onReorder, describe })
  live.current = { ids, items, picked, onReorder, describe }
  // The row under the pointer: where its slot was when it was picked, and where its top edge is now.
  const held = React.useRef<{ id: string; pointer: number; start: number; top: number } | null>(null)
  const own = React.useRef(false)
  const busy = React.useRef(false)
  const carried = React.useRef<string | null>(null)
  const setDown = React.useRef<(() => void) | null>(null)

  // The order changed: measure every row before the page does. If the change
  // came from outside, the row that moved furthest is the one to carry.
  const key = ids.join("\n")
  const seen = React.useRef(key)
  if (seen.current !== key) {
    const before = seen.current.split("\n")
    seen.current = key
    flipper.read()
    if (!own.current && !picked) {
      const moves = ids.map((id, i) => ({ id, by: before.includes(id) ? Math.abs(before.indexOf(id) - i) : 0 })).sort((a, b) => b.by - a.by)
      carried.current = moves.length > 1 && moves[0].by >= 2 && moves[0].by > moves[1].by ? moves[0].id : null
    }
    own.current = false
  }

  const control = React.useMemo<Control>(() => {
    const labelOf = (id: string) => live.current.items.find((item) => item.id === id)?.label || ""
    const announce = (event: ReorderEvent, id: string, list = live.current.ids) => setSaid(live.current.describe(event, labelOf(id), list.indexOf(id) + 1, list.length))
    const reorder = (next: string[]) => {
      own.current = true
      busy.current = true
      live.current.onReorder(next)
    }
    const drop = (event: ReorderEvent | null) => {
      const now = live.current.picked
      if (!now) return
      rows.current.get(now.id)?.lift(false)
      let list = live.current.ids
      if (event === "cancelled" && now.origin.join("\n") !== list.join("\n")) {
        list = now.origin
        reorder(list)
      }
      if (event) announce(event, now.id, list)
      setPicked(null)
    }
    return {
      register(id, api) {
        if (api) rows.current.set(id, api)
        else rows.current.delete(id)
      },
      grab(id, event) {
        const target = event.target as Element
        const onHandle = Boolean(target.closest("[data-reorder-handle]"))
        // A finger drags by the handle only, so the list can still be scrolled.
        if (!onHandle && (event.pointerType === "touch" || target.closest("a, button, input, select, textarea"))) return false
        const row = rows.current.get(id)
        if (!row?.li) return false
        drop(null)
        // Picked up again while settling: start from where it is.
        const top = row.li.offsetTop + row.offset()
        held.current = { id, pointer: event.pointerId, start: top, top }
        row.place(row.offset())
        row.lift(true)
        setPicked({ id, mode: "pointer", origin: live.current.ids })
        return true
      },
      dragTo(id, dy) {
        const grip = held.current
        const row = rows.current.get(id)
        const list = root.current
        if (!grip || grip.id !== id || !row?.li || !list) return
        const height = row.li.offsetHeight
        // The row cannot leave the list; past either end it resists.
        const last = list.clientHeight - height
        let top = grip.start + dy
        if (top < 0) top = rubber(top, 80)
        else if (top > last) top = last + rubber(top - last, 80)
        grip.top = top
        // Where every slot is now, then where they would be after each exchange.
        const order = [...live.current.ids]
        const slots = new Map(order.map((other) => [other, { top: rows.current.get(other)?.li?.offsetTop ?? 0, height: rows.current.get(other)?.li?.offsetHeight ?? 0 }]))
        const mine = slots.get(id)!
        let at = order.indexOf(id)
        let changed = false
        for (;;) {
          const below = at < order.length - 1 ? slots.get(order[at + 1])! : null
          const above = at > 0 ? slots.get(order[at - 1])! : null
          if (below && top + height > below.top + below.height / 2) {
            const gap = below.top - (mine.top + mine.height)
            below.top = mine.top
            mine.top = below.top + below.height + gap
            order.splice(at, 2, order[at + 1], id)
            at += 1
          } else if (above && top < above.top + above.height / 2) {
            const gap = mine.top - (above.top + above.height)
            mine.top = above.top
            above.top = mine.top + mine.height + gap
            order.splice(at - 1, 2, id, order[at - 1])
            at -= 1
          } else break
          changed = true
        }
        row.place(top - row.li.offsetTop)
        if (changed) reorder(order)
      },
      release(id, velocity) {
        const grip = held.current
        if (!grip || grip.id !== id) return
        held.current = null
        const row = rows.current.get(id)
        row?.settle(velocity)
        row?.lift(false)
        setPicked(null)
      },
      key(id, event) {
        const now = live.current.picked
        if (!now || now.mode !== "keys" || now.id !== id) {
          if (event.key !== " " && event.key !== "Enter") return
          event.preventDefault()
          drop(null)
          rows.current.get(id)?.lift(true)
          setPicked({ id, mode: "keys", origin: live.current.ids })
          announce("picked", id)
          return
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault()
          const list = [...live.current.ids]
          const from = list.indexOf(id)
          const to = from + (event.key === "ArrowDown" ? 1 : -1)
          if (to < 0 || to >= list.length) return
          list.splice(from, 1)
          list.splice(to, 0, id)
          reorder(list)
          announce("moved", id, list)
        } else if (event.key === " " || event.key === "Enter") {
          event.preventDefault()
          drop("dropped")
        } else if (event.key === "Escape") {
          event.preventDefault()
          event.stopPropagation()
          drop("cancelled")
        } else if (event.key === "Tab") drop("dropped")
      },
      click(id, event) {
        // A click that no pointer made comes from a screen reader: it picks up, or drops.
        if (event.detail !== 0) return
        const now = live.current.picked
        if (now?.mode === "keys" && now.id === id) return drop("dropped")
        drop(null)
        rows.current.get(id)?.lift(true)
        setPicked({ id, mode: "keys", origin: live.current.ids })
        announce("picked", id)
      },
      blur(id) {
        // Moving a row in the page can blur its handle for a moment; that is not the person leaving.
        const now = live.current.picked
        if (busy.current || !now || now.mode !== "keys" || now.id !== id) return
        drop("dropped")
      },
    }
  }, [])

  useIsoEffect(() => {
    // The page has the new order: keep the held row under the pointer, and the picked handle focused.
    const grip = held.current
    const row = grip ? rows.current.get(grip.id) : null
    if (grip && row?.li) {
      row.place(grip.top - row.li.offsetTop)
      row.capture(grip.pointer)
    }
    const now = live.current.picked
    const handle = now?.mode === "keys" ? rows.current.get(now.id)?.handle : null
    if (handle && busy.current && document.activeElement !== handle) handle.focus({ preventScroll: true })
    busy.current = false
    // A row moved from outside is lifted for the journey and set down at the end.
    const id = carried.current
    carried.current = null
    const mover = id ? rows.current.get(id) : null
    if (!mover || prefersReducedMotion() || clock.flat === 0) return
    setDown.current?.()
    mover.lift(true)
    setDown.current = after(200, () => mover.lift(false))
  })
  React.useEffect(() => () => setDown.current?.(), [])

  return (
    <>
      <ol ref={root} aria-label={label} className={cn("relative grid gap-2", className)}>
        {items.map((item) => (
          <Row key={item.id} item={item} mode={picked?.id === item.id ? picked.mode : null} spring={spring} scale={scale} hint={`${uid}-hint`} control={control} />
        ))}
      </ol>
      <p id={`${uid}-hint`} hidden>
        Press Space to pick up, the arrow keys to move, Space to drop, Escape to cancel.
      </p>
      <p aria-live="assertive" className="sr-only">
        {said}
      </p>
    </>
  )
}
