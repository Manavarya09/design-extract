"use client"

// designlang motion: Snap to target.
// Written for the library; no third-party code.
// A card that lives in one of a few slots and can be thrown at another. It
// follows the pointer; on release the kit's project() says where a throw at
// that speed would end, the slot nearest that point is chosen, and a spring
// carries the card there starting from the speed of the release. So a short
// flick reaches the next slot and a slow drag has to be carried over. The
// slots are a radio group: the arrow keys, or a click on a slot, send the
// card on the same spring. The card rests inside its slot's grid cell and
// only translate moves it, so nothing is measured while it is still. With
// reduced motion it follows the pointer and is in the chosen slot at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { project, rubber, useDrag, useSpring } from "./lib/motion"

export type SnapToTargetProps = {
  /** The slots' names, in reading order. */
  slots: string[]
  /** How many slots sit side by side. */
  columns?: number
  /** The slot the card is in, when you hold the state yourself. */
  value?: number
  /** The slot it starts in, when you do not. */
  defaultValue?: number
  onValueChange?: (index: number) => void
  /** The spring's stiffness. Higher lands sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots the slot more. */
  damping?: number
  /** The share of its speed a throw keeps each millisecond, which decides how far a flick reaches. */
  deceleration?: number
  /** What is being placed, for screen readers: the group is named with it. */
  label: string
  /** The card. */
  children: React.ReactNode
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function SnapToTarget({ slots, columns = 2, value, defaultValue = 0, onValueChange, stiffness = 439, damping = 36, deceleration = 0.998, label, children, className }: SnapToTargetProps) {
  const [own, setOwn] = React.useState(defaultValue)
  const selected = Math.min(Math.max(value ?? own, 0), slots.length - 1)
  // The slot whose grid cell the card is drawn in. It moves with translate
  // from there, and is handed to the new cell once it has landed.
  const [home, setHome] = React.useState(selected)
  const grid = React.useRef<HTMLDivElement>(null)
  const card = React.useRef<HTMLDivElement>(null)
  const boxes = React.useRef<(HTMLElement | null)[]>([])
  const radios = React.useRef<(HTMLButtonElement | null)[]>([])
  const live = React.useRef({ selected, home, deceleration })
  live.current = { selected, home, deceleration }

  const paint = React.useCallback(([x, y]: number[]) => {
    if (card.current) card.current.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`
  }, [])
  const spring = useSpring([0, 0], { stiffness, damping }, paint, {
    name: "snap",
    onRest: () => {
      if (!card.current?.hasAttribute("data-dragging")) setHome(live.current.selected)
    },
  })

  // How far slot `index` is from the card's own cell.
  const offset = (index: number) => {
    const to = boxes.current[index]?.getBoundingClientRect()
    const from = boxes.current[live.current.home]?.getBoundingClientRect()
    return to && from ? [to.left - from.left, to.top - from.top] : [0, 0]
  }

  // The card has a new cell: it is already there, so it needs no translate.
  const cell = React.useRef(home)
  useIsoEffect(() => {
    if (cell.current === home) return
    const was = boxes.current[cell.current]?.getBoundingClientRect()
    const now = boxes.current[home]?.getBoundingClientRect()
    cell.current = home
    if (!spring.moving() || !was || !now) return spring.jump(offset(live.current.selected))
    // Sent off again in the moment it landed: the same flight, counted from the new cell.
    const speed = [...spring.velocity()]
    const [x, y] = spring.get()
    spring.jump([x - (now.left - was.left), y - (now.top - was.top)])
    spring.to(offset(live.current.selected), speed)
  }, [home, spring])

  // A new slot: head there from wherever the card is, at the speed a throw gave it.
  const thrown = React.useRef<number[] | null>(null)
  const before = React.useRef(selected)
  const go = () => {
    spring.to(offset(live.current.selected), thrown.current ?? undefined)
    thrown.current = null
  }
  useIsoEffect(() => {
    if (before.current === selected) return
    before.current = selected
    go()
  }, [selected])

  const select = (index: number) => {
    if (index === selected) return go()
    if (value === undefined) setOwn(index)
    onValueChange?.(index)
  }

  const origin = React.useRef([0, 0])
  useDrag(card, {
    onStart: () => {
      origin.current = [...spring.get()]
      spring.stop()
      card.current?.setAttribute("data-dragging", "")
    },
    onMove: (dx, dy) => {
      // Inside the group it follows the pointer; past its edges it resists.
      const area = grid.current?.getBoundingClientRect()
      const from = boxes.current[live.current.home]?.getBoundingClientRect()
      const raw = [origin.current[0] + dx, origin.current[1] + dy]
      if (!area || !from) return spring.jump(raw)
      const lo = [area.left - from.left, area.top - from.top]
      const hi = [area.right - from.right, area.bottom - from.bottom]
      spring.jump(raw.map((v, i) => {
        const edge = Math.min(Math.max(v, lo[i]), hi[i])
        return edge + rubber(v - edge, i ? area.height : area.width)
      }))
    },
    onEnd: (vx, vy) => {
      card.current?.removeAttribute("data-dragging")
      const [x, y] = spring.get()
      const end = [x + project(vx, live.current.deceleration), y + project(vy, live.current.deceleration)]
      let nearest = live.current.selected
      let least = Infinity
      slots.forEach((_, i) => {
        const at = offset(i)
        const far = Math.hypot(at[0] - end[0], at[1] - end[1])
        if (far < least) {
          least = far
          nearest = i
        }
      })
      thrown.current = [vx, vy]
      select(nearest)
    },
  })

  const onKeyDown = (event: React.KeyboardEvent) => {
    const count = slots.length
    let next = -1
    if (event.key === "ArrowRight") next = Math.min(selected + 1, count - 1)
    else if (event.key === "ArrowLeft") next = Math.max(selected - 1, 0)
    else if (event.key === "ArrowDown") next = selected + columns < count ? selected + columns : selected
    else if (event.key === "ArrowUp") next = selected - columns >= 0 ? selected - columns : selected
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = count - 1
    if (next < 0) return
    event.preventDefault()
    radios.current[next]?.focus({ preventScroll: true })
    select(next)
  }

  const place = (index: number): React.CSSProperties => ({ gridColumnStart: (index % columns) + 1, gridRowStart: Math.floor(index / columns) + 1 })

  return (
    <div ref={grid} role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cn("grid gap-3", className)} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {slots.map((slot, i) => (
        <button
          key={slot}
          ref={(el) => {
            radios.current[i] = el
          }}
          type="button"
          role="radio"
          aria-checked={i === selected}
          tabIndex={i === selected ? 0 : -1}
          onClick={() => select(i)}
          style={place(i)}
          className="group grid cursor-pointer gap-1.5 rounded-button text-left text-sm outline-none"
        >
          <span className={cn("px-0.5", i === selected ? "font-medium text-foreground" : "text-muted-foreground")}>{slot}</span>
          <span
            ref={(el) => {
              boxes.current[i] = el
            }}
            className="block h-14 rounded-button border border-dashed border-border bg-background group-hover:border-input group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring"
          />
        </button>
      ))}
      <div
        ref={card}
        aria-hidden="true"
        data-motion-track=""
        style={place(home)}
        className="z-10 h-14 cursor-grab touch-none self-end select-none will-change-transform data-dragging:cursor-grabbing"
      >
        {children}
      </div>
    </div>
  )
}
