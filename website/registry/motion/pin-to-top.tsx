"use client"

// designlang motion: Pin to top.
// Written for the library; no third-party code.
// A list where a pinned row travels to the top. Pin a row and the page
// reorders at once: every row is put back where it was with a transform and
// travels to its new place (FLIP, through the kit), the pinned one passing
// over the others. It carries a tint with it that fades once it has
// arrived, so the eye can find it again after the journey. Unpin it and it
// goes back to where it belongs, quietly. Change your mind mid-flight and
// each row sets off from where it is. Nothing in the layout is animated.
// The pin is a toggle button; focus stays on it as its row moves, and the
// change is said politely.
// With reduced motion the rows are in their new order at once. The tint
// still fades on the pinned row: it is not movement, and it is the only
// thing left that shows where the row went.

import * as React from "react"

import { cn } from "@/lib/utils"

import { after, animate, useFlip } from "./lib/motion"

export type PinItem = {
  id: string
  /** The row's name, for the pin button and the announcement. */
  label: string
  /** What the row shows beside its pin. */
  content: React.ReactNode
}

export type PinToTopProps = {
  /** The rows, in their own order. Pinned ones are shown first. */
  items: PinItem[]
  /** The ids of the pinned rows, when you hold the state yourself. */
  pinned?: string[]
  onPinnedChange?: (ids: string[]) => void
  /** Milliseconds for the rows to reach their new places. */
  duration?: number
  /** The curve, as CSS. One for things that move and stay. */
  easing?: string
  /** Milliseconds for the tint to fade once the row has arrived. */
  fadeDuration?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What is said when a row is pinned or unpinned. */
  announce?: (label: string, pinned: boolean) => string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function PinToTop({
  items,
  pinned,
  onPinnedChange,
  duration = 350,
  easing = "cubic-bezier(0.2, 0, 0, 1)",
  fadeDuration = 1000,
  label,
  announce = (name, on) => (on ? `${name} pinned to the top` : `${name} unpinned`),
  className,
}: PinToTopProps) {
  const root = React.useRef<HTMLOListElement>(null)
  const [own, setOwn] = React.useState<string[]>([])
  const pins = pinned === undefined ? own : pinned
  const flipper = useFlip(root, { duration, easing }, { size: false, name: "travel" })
  const feel = React.useRef({ duration, fadeDuration, announce, items })
  feel.current = { duration, fadeDuration, announce, items }

  // Pinned rows first, in the order they were pinned (the newest on top); the rest as they were.
  const order = [...[...pins].reverse().map((id) => items.find((item) => item.id === id)).filter((item): item is PinItem => Boolean(item)), ...items.filter((item) => !pins.includes(item.id))]

  // The row on the move rides above the others; the tint is on the one that was pinned.
  const [mover, setMover] = React.useState<string | null>(null)
  const [said, setSaid] = React.useState("")
  const tint = React.useRef<Animation | null>(null)
  const land = React.useRef<(() => void) | null>(null)
  const keep = React.useRef<HTMLElement | null>(null)

  // The pins changed: measure every row before the page does, and remember what has focus.
  const key = pins.join("\n")
  const seen = React.useRef(key)
  const change = React.useRef<{ id: string; on: boolean } | null>(null)
  if (seen.current !== key) {
    const before = seen.current ? seen.current.split("\n") : []
    seen.current = key
    flipper.read()
    const added = pins.find((id) => !before.includes(id))
    const removed = before.find((id) => !pins.includes(id))
    change.current = added ? { id: added, on: true } : removed ? { id: removed, on: false } : null
    const active = typeof document === "undefined" ? null : document.activeElement
    keep.current = active instanceof HTMLElement && root.current?.contains(active) ? active : null
  }
  useIsoEffect(() => {
    // Moving a row in the page can drop focus from its button: put it back.
    const had = keep.current
    keep.current = null
    if (had && had.isConnected && document.activeElement !== had) had.focus({ preventScroll: true })
    const now = change.current
    change.current = null
    if (!now) return
    const name = feel.current.items.find((item) => item.id === now.id)?.label || ""
    setSaid(feel.current.announce(name, now.on))
    setMover(now.id)
    land.current?.()
    land.current = after(feel.current.duration, () => setMover(null))
    tint.current?.cancel()
    tint.current = null
    if (!now.on) return
    const layer = root.current?.querySelector(`[data-pin-tint="${CSS.escape(now.id)}"]`) || null
    // Tinted for the journey, then fading once it has arrived.
    tint.current = animate(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: feel.current.fadeDuration, delay: feel.current.duration, easing: "ease-out", fill: "backwards" })
  })
  React.useEffect(
    () => () => {
      land.current?.()
      tint.current?.cancel()
    },
    []
  )

  const toggle = (id: string) => {
    const next = pins.includes(id) ? pins.filter((other) => other !== id) : [...pins, id]
    if (pinned === undefined) setOwn(next)
    onPinnedChange?.(next)
  }

  return (
    <>
      <ol ref={root} aria-label={label} className={cn("grid gap-2", className)}>
        {order.map((item) => {
          const on = pins.includes(item.id)
          return (
            <li key={item.id} data-flip={item.id} className={cn("relative", mover === item.id && "z-10")}>
              <div className="relative flex items-center rounded-card border border-border bg-card text-card-foreground">
                <span aria-hidden="true" data-pin-tint={item.id} className="pointer-events-none absolute -inset-px rounded-card border border-primary/60 bg-primary/15 opacity-0" />
                <div className="relative min-w-0 flex-1">{item.content}</div>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`Pin ${item.label} to the top`}
                  onClick={() => toggle(item.id)}
                  className={cn(
                    "relative mr-2 grid size-9 shrink-0 cursor-pointer place-items-center rounded-button hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    on ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                    <path d="M5.5 2h5l-.75 4.25L12 8.5v1.25H4V8.5l2.25-2.25L5.5 2z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
                    <path d="M8 9.75V14" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </li>
          )
        })}
      </ol>
      <p role="status" className="sr-only">
        {said}
      </p>
    </>
  )
}
