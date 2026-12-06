"use client"

// designlang effects: Card deck.
// Written for the library; no third-party code.
// A pile of cards, fanned so the ones beneath peek out. Drag or flick the top
// card to either side and it flies off, tucks in at the back of the pile, and
// the rest move up. Buttons and the arrow keys do the same. The pile can also
// be fanned up and to the right, leaning back in depth, and a tap on any card
// that peeks out brings that one to the front.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

export type CardDeckProps = {
  /** The cards, top first. Children are used when this is not given. */
  cards?: React.ReactNode[]
  /** How many cards show beneath the top one. */
  visible?: number
  /** How far each card beneath is shifted, in pixels. */
  offset?: number
  /** How much the cards beneath are turned, in degrees. */
  fan?: number
  /** How far the top card must be dragged to be thrown, in pixels. */
  threshold?: number
  /** Thrown cards go to the back of the pile; when off, the deck ends at its last card. */
  loop?: boolean
  /** Which way the pile is stacked: the cards beneath show below, above, or up and to the right, leaning back in depth. */
  stack?: "down" | "up" | "corner"
  /** A tap on a card that peeks out brings it to the front. */
  tapToFront?: boolean
  /** The widest the cards get, in pixels. The space either side is where a thrown card flies. */
  maxWidth?: number
  /** Deal the next card by itself every couple of seconds, while nobody is using the deck. */
  autoplay?: boolean
  /** Show the Previous and Next buttons and the position. */
  controls?: boolean
  /** Accessible name of the deck. */
  label?: string
  className?: string
  children?: React.ReactNode
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const SETTLE = "transform 560ms cubic-bezier(0.3, 1.4, 0.45, 1), opacity 320ms ease"
const BUTTON =
  "inline-flex size-10 items-center justify-center rounded-button border border-input bg-background text-foreground hover:bg-card disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function CardDeck({
  cards,
  visible = 3,
  offset = 14,
  fan = 3,
  threshold = 110,
  loop = true,
  stack = "down",
  tapToFront = true,
  maxWidth = 448,
  autoplay = false,
  controls = true,
  label = "Cards",
  className,
  children,
}: CardDeckProps) {
  const list = React.useMemo(() => cards ?? React.Children.toArray(children), [cards, children])
  const count = list.length
  const reduced = useReducedMotion()
  const [top, setTop] = React.useState(0)
  const index = count ? Math.min(top, count - 1) : 0
  const els = React.useRef<(HTMLDivElement | null)[]>([])
  const flights = React.useRef(new Map<number, Animation>())
  const drag = React.useRef<{ id: number; x: number; y: number; dx: number; dy: number; held: boolean; trail: [number, number][] } | null>(null)
  const moved = React.useRef(false)

  // How deep a card sits: 0 is the top. Below zero it has left a deck that does not loop.
  const depthOf = React.useCallback(
    (i: number, at: number) => (loop ? (((i - at) % count) + count) % count : i - at),
    [loop, count]
  )
  // The look of a card at a depth. Depths between whole numbers are used while dragging.
  const pose = React.useCallback(
    (depth: number) => {
      const d = Math.max(depth, 0)
      const shown = Math.min(d, visible)
      const hidden = { opacity: depth < 0 ? 0 : clamp(visible + 1 - d), zIndex: depth < 0 ? 0 : count - Math.round(d) }
      // Up and to the right: each card a step further back, turned a little away.
      if (stack === "corner") {
        const step = (shown * offset).toFixed(2)
        return {
          transform: `perspective(900px) translate3d(${step}px, ${-step}px, 0) rotateY(${(-Math.min(shown * fan * 1.3, 22)).toFixed(2)}deg) rotateX(${Math.min(shown * fan, 16).toFixed(2)}deg) scale(${(1 - shown * 0.025).toFixed(4)})`,
          ...hidden,
        }
      }
      const way = stack === "up" ? -1 : 1
      // Alternate sides, a little more with each card down.
      const turn = (r: number) => (r ? (r % 2 ? -1 : 1) * (0.6 + 0.4 * Math.ceil(r / 2)) * fan : 0)
      const low = Math.floor(shown)
      const rotate = turn(low) + (turn(Math.min(low + 1, visible)) - turn(low)) * (shown - low)
      return {
        transform: `translate3d(0, ${(shown * offset * way).toFixed(2)}px, 0) scale(${(1 - shown * 0.045).toFixed(4)}) rotate(${rotate.toFixed(2)}deg)`,
        ...hidden,
      }
    },
    [visible, offset, fan, stack, count]
  )

  const settle = React.useCallback(
    (at: number, animate: boolean) => {
      els.current.forEach((el, i) => {
        if (!el || i >= count) return
        const p = pose(depthOf(i, at))
        el.style.transition = animate && !reduced ? SETTLE : "none"
        el.style.transform = p.transform
        el.style.opacity = String(p.opacity)
        el.style.zIndex = String(p.zIndex)
      })
    },
    [pose, depthOf, count, reduced]
  )

  // React writes the same styles; this puts them back after a drag wrote its own.
  useIsoEffect(() => {
    settle(index, true)
  }, [settle, index])

  React.useEffect(() => {
    const running = flights.current
    return () => {
      running.forEach((animation) => animation.cancel())
      running.clear()
    }
  }, [])

  const canNext = count > 1 && (loop || index < count - 1)
  const canPrevious = count > 1 && (loop || index > 0)

  // Sends the top card off to one side and round to the back.
  const advance = (side: -1 | 1, from?: { dx: number; dy: number }) => {
    if (!canNext) return false
    const leaving = index
    const next = (index + 1) % count
    const el = els.current[leaving]
    setTop(next)
    if (el && !reduced) {
      const width = el.offsetWidth
      const rest = pose(0).transform
      const start = from ? `translate3d(${from.dx}px, ${from.dy}px, 0) rotate(${(from.dx / 16).toFixed(2)}deg)` : rest
      const out = `translate3d(${side * (width * 0.82 + 60)}px, ${(from?.dy ?? 0) * 1.4 - 12}px, 0) rotate(${side * 16}deg)`
      const end = pose(depthOf(leaving, next))
      flights.current.get(leaving)?.cancel()
      const animation = el.animate(
        loop
          ? [
              { transform: start, opacity: 1, zIndex: count + 2, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
              { transform: out, opacity: 1, zIndex: count + 2, offset: 0.42 },
              { transform: out, opacity: 1, zIndex: 0, offset: 0.43, easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
              { transform: end.transform, opacity: end.opacity, zIndex: 0 },
            ]
          : [
              { transform: start, opacity: 1, zIndex: count + 2 },
              { transform: out, opacity: 0, zIndex: count + 2 },
            ],
        { duration: loop ? 720 : 340, easing: loop ? "linear" : "cubic-bezier(0.3, 0.6, 0.4, 1)" }
      )
      flights.current.set(leaving, animation)
      const done = () => {
        if (flights.current.get(leaving) === animation) flights.current.delete(leaving)
      }
      animation.onfinish = done
      animation.oncancel = done
    }
    return true
  }

  // Brings the card before this one back onto the top, the same path reversed.
  const retreat = () => {
    if (!canPrevious) return
    const coming = (index - 1 + count) % count
    const el = els.current[coming]
    setTop(coming)
    if (el && !reduced) {
      const width = el.offsetWidth
      const out = `translate3d(${-(width * 0.82 + 60)}px, -12px, 0) rotate(-16deg)`
      const was = pose(depthOf(coming, index))
      flights.current.get(coming)?.cancel()
      const animation = el.animate(
        loop
          ? [
              { transform: was.transform, opacity: was.opacity, zIndex: 0, easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
              { transform: out, opacity: 1, zIndex: 0, offset: 0.5 },
              { transform: out, opacity: 1, zIndex: count + 2, offset: 0.51, easing: "cubic-bezier(0.3, 1.3, 0.45, 1)" },
              { transform: pose(0).transform, opacity: 1, zIndex: count + 2 },
            ]
          : [
              { transform: out, opacity: 0, zIndex: count + 2 },
              { transform: pose(0).transform, opacity: 1, zIndex: count + 2 },
            ],
        { duration: loop ? 720 : 420, easing: loop ? "linear" : "cubic-bezier(0.3, 1.3, 0.45, 1)" }
      )
      flights.current.set(coming, animation)
      const done = () => {
        if (flights.current.get(coming) === animation) flights.current.delete(coming)
      }
      animation.onfinish = done
      animation.oncancel = done
    }
  }

  // A tap on a card that peeks out: it comes to the front, and in a deck that
  // loops the ones that were on top of it go round to the back.
  const bring = (i: number) => {
    if (drag.current?.held || i === index) return
    flights.current.forEach((animation) => animation.finish())
    setTop(i)
  }

  // Dealing by itself. It waits while the pointer or the focus is on the deck.
  const busy = React.useRef(false)
  const deal = React.useRef(() => {})
  const side = React.useRef<-1 | 1>(-1)
  deal.current = () => {
    if (busy.current || drag.current) return
    side.current = side.current === 1 ? -1 : 1
    if (!advance(side.current)) setTop(0)
  }
  React.useEffect(() => {
    if (!autoplay || reduced || count < 2) return
    const timer = setInterval(() => deal.current(), 2200)
    return () => clearInterval(timer)
  }, [autoplay, reduced, count])

  // Dragging the top card. The cards beneath move up as it goes.
  const follow = (dx: number, dy: number) => {
    const progress = canNext ? clamp(Math.abs(dx) / Math.max(threshold, 1)) : 0
    // A card that cannot be thrown resists.
    const pullX = canNext ? dx : dx * 0.25
    els.current.forEach((el, i) => {
      if (!el || i >= count) return
      const depth = depthOf(i, index)
      el.style.transition = "none"
      if (depth === 0) {
        el.style.transform = `translate3d(${pullX}px, ${dy * 0.35}px, 0) rotate(${(pullX / 16).toFixed(2)}deg)`
      } else if (depth > 0) {
        const p = pose(depth - progress * 0.85)
        el.style.transform = p.transform
        el.style.opacity = String(p.opacity)
      }
    })
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || count < 2) return
    moved.current = false
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, held: false, trail: [] }
  }
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    d.dx = event.clientX - d.x
    d.dy = event.clientY - d.y
    if (!d.held) {
      // Wait for a sideways move, so a vertical swipe still scrolls the page.
      if (Math.abs(d.dx) < 6 || Math.abs(d.dx) < Math.abs(d.dy)) return
      d.held = true
      moved.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      flights.current.forEach((animation) => animation.finish())
    }
    d.trail.push([event.timeStamp, d.dx])
    if (d.trail.length > 5) d.trail.shift()
    if (!reduced) follow(d.dx, d.dy)
  }
  const release = (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    if (!d.held) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    const first = d.trail[0]
    const last = d.trail[d.trail.length - 1]
    const speed = first && last && last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0
    const flicked = Math.abs(speed) > 0.55 && Math.abs(d.dx) > 24 && Math.sign(speed) === Math.sign(d.dx)
    const thrown = !cancelled && (Math.abs(d.dx) >= threshold || flicked)
    const from = reduced ? undefined : { dx: d.dx, dy: d.dy * 0.35 }
    if (thrown && advance(d.dx < 0 ? -1 : 1, from)) {
      // The other cards finish moving up from where the drag left them.
      els.current.forEach((el, i) => {
        if (el && i !== index && !reduced) el.style.transition = SETTLE
      })
      return
    }
    settle(index, true)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.target !== event.currentTarget) return
    if (event.key === "ArrowRight") {
      event.preventDefault()
      advance(-1)
    } else if (event.key === "ArrowLeft") {
      event.preventDefault()
      retreat()
    }
  }

  // A small lift when the pointer rests on the top card, to say it can be picked up.
  const lift = (on: boolean) => (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || drag.current?.held || event.pointerType !== "mouse" || count < 2) return
    const el = event.currentTarget
    el.style.transition = "transform 260ms cubic-bezier(0.3, 1.4, 0.45, 1)"
    el.style.transform = on ? "translate3d(0, -6px, 0) rotate(-1.2deg)" : pose(0).transform
  }

  const room = Math.min(visible, Math.max(count - 1, 0)) * offset + 6
  const space: React.CSSProperties =
    stack === "corner" ? { maxWidth, paddingTop: room, paddingRight: room } : stack === "up" ? { maxWidth, paddingTop: room } : { maxWidth, paddingBottom: room }

  return (
    <div
      className={cn("w-full overflow-x-clip", className)}
      onPointerEnter={() => (busy.current = true)}
      onPointerLeave={() => (busy.current = false)}
      onFocus={() => (busy.current = true)}
      onBlur={() => (busy.current = false)}
    >
      <div
        role="group"
        aria-roledescription="card deck"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="mx-auto grid w-full rounded-card focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring"
        style={space}
      >
        {list.map((card, i) => {
          const depth = depthOf(i, index)
          const p = pose(depth)
          const isTop = depth === 0
          const peeks = tapToFront && depth > 0 && depth <= visible
          return (
            <div
              key={i}
              ref={(el) => {
                els.current[i] = el
              }}
              className={cn(
                "col-start-1 row-start-1 min-w-0 touch-pan-y rounded-card relative border border-input bg-card text-foreground shadow-[0_26px_60px_-34px_color-mix(in_oklab,var(--primary)_75%,transparent),inset_0_1px_0_color-mix(in_oklab,var(--foreground)_12%,transparent)] select-none",
                isTop ? (count > 1 ? "cursor-grab active:cursor-grabbing" : "") : peeks ? "cursor-pointer" : "pointer-events-none"
              )}
              style={{ transform: p.transform, opacity: p.opacity, zIndex: p.zIndex, transformOrigin: stack === "corner" ? "0% 100%" : undefined }}
              onClick={peeks ? () => bring(i) : undefined}
              onPointerDown={isTop ? onPointerDown : undefined}
              onPointerMove={isTop ? onPointerMove : undefined}
              onPointerUp={isTop ? (event) => release(event, false) : undefined}
              onPointerCancel={isTop ? (event) => release(event, true) : undefined}
              onPointerEnter={isTop ? lift(true) : undefined}
              onPointerLeave={isTop ? lift(false) : undefined}
              onClickCapture={(event) => {
                // A drag is not a click on whatever is inside the card.
                if (moved.current) {
                  event.preventDefault()
                  event.stopPropagation()
                  moved.current = false
                }
              }}
              onDragStart={(event) => event.preventDefault()}
            >
              {/* A wash of the accent across one corner, kept off the text's own background. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-[linear-gradient(155deg,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_55%)]"
              />
              {/* Only the top card can be read or used; the ones beneath are a picture of a pile. */}
              <div aria-hidden={isTop ? undefined : true} inert={!isTop} className={isTop ? "contents" : "pointer-events-none contents"}>
                {card}
              </div>
            </div>
          )
        })}
      </div>
      {count > 1 && controls ? (
        <div className="mt-6 flex w-full items-center justify-center gap-4">
          <button type="button" className={BUTTON} onClick={retreat} disabled={!canPrevious} aria-label="Previous card">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <p aria-live="polite" aria-atomic="true" className="min-w-[5.5rem] text-center text-sm text-muted-foreground tabular-nums">
            <span className="sr-only">Card </span>
            {index + 1} of {count}
          </p>
          <button type="button" className={BUTTON} onClick={() => advance(-1)} disabled={!canNext} aria-label="Next card">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </div>
      ) : null}
    </div>
  )
}
