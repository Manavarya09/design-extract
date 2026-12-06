"use client"

// designlang effects: Radial menu.
// Written for the library; no third-party code.
// A round button that opens its actions on an arc around it. Each one flies
// out from the centre along a curling path on a spring, turning as it goes,
// one after another; closing sends them back in the reverse order. The arc
// can be a full circle, a half or a quarter, facing any way.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type RadialMenuItem = {
  /** The action's name: its accessible name, and the words on its label. */
  label: string
  /** The picture on the button, usually an SVG drawn in currentColor. */
  icon: React.ReactNode
  /** Called when this action is chosen. */
  onSelect?: () => void
}

export type RadialMenuProps = {
  /** The actions, in order round the arc. */
  items?: RadialMenuItem[]
  /** Distance from the centre to the actions, in pixels. It grows if they would touch and shrinks to stay inside the parent element. */
  radius?: number
  /** How much of a circle the actions cover, in degrees: 360, 180 or 90, or anything between. */
  arc?: number
  /** Which way the middle of the arc faces. */
  direction?: "up" | "up-right" | "right" | "down-right" | "down" | "down-left" | "left" | "up-left"
  /** Width of an action button, in pixels. */
  itemSize?: number
  /** Seconds between one action setting off and the next. */
  stagger?: number
  /** Roughly how long, in seconds, an action takes to arrive. */
  duration?: number
  /** How far the spring overshoots, from 0 (none) to 0.7. */
  bounce?: number
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  /** Open at the start, when you do not. */
  defaultOpen?: boolean
  /** Open by itself shortly after it appears, leaving focus where it was. */
  openOnMount?: boolean
  /** Open and close by itself until someone uses it. Never moves focus. */
  autoplay?: boolean
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** Called with the position of the chosen action. */
  onSelect?: (index: number) => void
  /** The name of the button and its menu for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const FACING = { right: 0, "down-right": 45, down: 90, "down-left": 135, left: 180, "up-left": 225, up: 270, "up-right": 315 }
const RAD = Math.PI / 180
// How far round an action curls on its way out, in degrees.
const CURL = 64

const Dot = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="4" />
  </svg>
)
const DEFAULT_ITEMS: RadialMenuItem[] = ["First action", "Second action", "Third action", "Fourth action"].map((label) => ({ label, icon: Dot }))

export function RadialMenu({
  items = DEFAULT_ITEMS,
  radius = 96,
  arc = 360,
  direction = "up",
  itemSize = 48,
  stagger = 0.045,
  duration = 0.5,
  bounce = 0.4,
  open: held,
  defaultOpen = false,
  openOnMount = false,
  autoplay = false,
  onOpenChange,
  onSelect,
  label = "Actions",
  className,
}: RadialMenuProps) {
  const uid = React.useId()
  const reduced = useReducedMotion()
  const count = items.length
  const [own, setOwn] = React.useState(defaultOpen)
  const open = held ?? own
  // Closed and at rest: the actions are taken out of sight and out of reach.
  const [gone, setGone] = React.useState(!open)
  const [moving, setMoving] = React.useState(false)
  const [active, setActive] = React.useState(-1)
  const [used, setUsed] = React.useState(false)
  // The radius in use, after fitting inside the parent.
  const [fit, setFit] = React.useState(radius)

  const root = React.useRef<HTMLDivElement>(null)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const menu = React.useRef<HTMLDivElement>(null)
  const orbit = React.useRef<SVGSVGElement>(null)
  const tip = React.useRef<HTMLSpanElement>(null)
  const itemEls = React.useRef<(HTMLButtonElement | null)[]>([])
  const focusFirst = React.useRef(false)

  // Each action's angle, in degrees, clockwise from pointing right.
  const angles = React.useMemo(() => {
    const span = clamp(arc, 10, 360)
    const mid = FACING[direction] ?? 270
    return Array.from({ length: count }, (_, i) =>
      span >= 360 ? mid + (360 / Math.max(count, 1)) * i : count < 2 ? mid : mid - span / 2 + (span * i) / (count - 1)
    )
  }, [arc, direction, count])

  // The spring: one position and one speed for each action. 0 is home, 1 is out.
  const spring = React.useRef({ x: [] as number[], v: [] as number[], start: -1, first: !open })
  const live = React.useRef({ open, angles, fit, stagger, duration, bounce, count })
  live.current = { open, angles, fit, stagger, duration, bounce, count }

  const paint = React.useCallback(() => {
    const s = spring.current
    const now = live.current
    let sum = 0
    for (let i = 0; i < now.count; i++) {
      const el = itemEls.current[i]
      const p = s.x[i] ?? 0
      sum += p
      if (!el) continue
      const a = (now.angles[i] - CURL * (1 - Math.min(p, 1))) * RAD
      const r = now.fit * p
      el.style.transform = `translate(${(Math.cos(a) * r).toFixed(2)}px, ${(Math.sin(a) * r).toFixed(2)}px) rotate(${(-110 * (1 - p)).toFixed(2)}deg) scale(${(0.35 + 0.65 * clamp(p, 0, 1.15)).toFixed(3)})`
      el.style.opacity = clamp(p * 3).toFixed(3)
    }
    const mean = now.count ? sum / now.count : 0
    if (orbit.current) {
      orbit.current.style.opacity = clamp(mean).toFixed(3)
      orbit.current.style.transform = `scale(${(0.55 + 0.45 * mean).toFixed(3)}) rotate(${(-40 * (1 - mean)).toFixed(2)}deg)`
    }
  }, [])

  // Opening and closing: set the springs off, or with reduced motion jump.
  const before = React.useRef<boolean | null>(null)
  useIsoEffect(() => {
    const s = spring.current
    const first = before.current === null
    const changed = before.current !== open
    before.current = open
    while (s.x.length < count) {
      s.x.push(open && first ? 1 : 0)
      s.v.push(0)
    }
    if (first) {
      paint()
      return
    }
    if (!changed) return
    if (open) setGone(false)
    if (reduced) {
      for (let i = 0; i < count; i++) {
        s.x[i] = open ? 1 : 0
        s.v[i] = 0
      }
      paint()
      setMoving(false)
      if (!open) setGone(true)
    } else {
      s.start = -1
      setMoving(true)
    }
    if (!open) setActive(-1)
  }, [open, reduced, count, paint])

  // A different radius, arc or direction: put everything where it now belongs.
  useIsoEffect(() => {
    paint()
  }, [angles, fit, paint])

  useFrame(
    root,
    (time, delta) => {
      const s = spring.current
      const now = live.current
      if (s.start < 0) s.start = time
      const goal = now.open ? 1 : 0
      // Closing is quicker and does not bounce.
      const damping = now.open ? clamp(1 - now.bounce, 0.3, 1) : 1
      const omega = (now.open ? 4.6 : 8.5) / (damping * Math.max(now.duration, 0.08))
      let settled = true
      for (let i = 0; i < now.count; i++) {
        const wait = (now.open ? i : now.count - 1 - i) * Math.max(now.stagger, 0)
        if (time - s.start < wait) {
          if (Math.abs((s.x[i] ?? 0) - goal) > 0.001) settled = false
          continue
        }
        let x = s.x[i] ?? 0
        let v = s.v[i] ?? 0
        const steps = Math.max(1, Math.ceil(delta / 0.004))
        const dt = delta / steps
        for (let k = 0; k < steps; k++) {
          v += (-omega * omega * (x - goal) - 2 * damping * omega * v) * dt
          x += v * dt
        }
        if (!now.open && x < 0) {
          x = 0
          v = 0
        }
        if (Math.abs(x - goal) < 0.004 && Math.abs(v) < 0.05) {
          x = goal
          v = 0
        } else settled = false
        s.x[i] = x
        s.v[i] = v
      }
      paint()
      if (settled) {
        setMoving(false)
        if (!now.open) setGone(true)
      }
    },
    moving && !reduced
  )

  // Keep the ring inside the parent element: the radius gives way first.
  useIsoEffect(() => {
    const el = root.current
    const box = el?.parentElement
    if (!el || !box) return
    const measure = () => {
      const outer = box.getBoundingClientRect()
      const inner = el.getBoundingClientRect()
      const cx = inner.left + inner.width / 2 - outer.left
      const cy = inner.top + inner.height / 2 - outer.top
      const edge = itemSize / 2 + 6
      // Wide enough that neighbours do not touch, then no wider than fits.
      const sweep = clamp(arc, 10, 360) * RAD
      const gaps = arc >= 360 ? angles.length : Math.max(angles.length - 1, 1)
      let most = Math.max(radius, ((itemSize + 8) * gaps) / sweep)
      for (const angle of angles) {
        const dx = Math.cos(angle * RAD)
        const dy = Math.sin(angle * RAD)
        if (dx > 0.01) most = Math.min(most, (outer.width - cx - edge) / dx)
        if (dx < -0.01) most = Math.min(most, (cx - edge) / -dx)
        if (dy > 0.01) most = Math.min(most, (outer.height - cy - edge) / dy)
        if (dy < -0.01) most = Math.min(most, (cy - edge) / -dy)
      }
      setFit(Math.max(Math.round(most), itemSize * 0.75))
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [radius, itemSize, angles, arc])

  // The actions cannot take focus while it is closed or closing. Opened by
  // hand, focus goes to the first one as soon as it can take it.
  useIsoEffect(() => {
    const el = menu.current as (HTMLDivElement & { inert?: boolean }) | null
    if (el) el.inert = !open
  }, [open])
  React.useEffect(() => {
    if (!open || gone || !focusFirst.current) return
    focusFirst.current = false
    itemEls.current[0]?.focus({ preventScroll: true })
  }, [open, gone])

  const set = React.useCallback(
    (next: boolean) => {
      if (held === undefined) setOwn(next)
      onOpenChange?.(next)
    },
    [held, onOpenChange]
  )
  const setRef = React.useRef(set)
  setRef.current = set

  // A press anywhere else closes it.
  React.useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setRef.current(false)
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [open])

  // Opening unaided, once or on a loop. Neither moves focus.
  React.useEffect(() => {
    if (used || (!openOnMount && !autoplay)) return
    let timer = 0
    let isOpen = live.current.open
    const turn = () => {
      isOpen = !isOpen
      setRef.current(isOpen)
      if (autoplay && !reduced) timer = window.setTimeout(turn, isOpen ? 2300 : 900)
    }
    if (!isOpen) timer = window.setTimeout(turn, 280)
    else if (autoplay && !reduced) timer = window.setTimeout(turn, 2300)
    return () => window.clearTimeout(timer)
  }, [used, openOnMount, autoplay, reduced])

  // The label goes on the outer side of its action where there is room: not
  // over another action, not over the button, not outside the parent. If no
  // side is clear it goes above or below and is pushed back inside.
  useIsoEffect(() => {
    const el = tip.current
    const me = root.current
    const box = me?.parentElement
    if (!el || !me || !box || active < 0 || active >= count) return
    const outer = box.getBoundingClientRect()
    const inner = me.getBoundingClientRect()
    const cx = inner.left + inner.width / 2
    const cy = inner.top + inner.height / 2
    const w = el.offsetWidth
    const h = el.offsetHeight
    const at = angles.map((angle) => [Math.cos(angle * RAD) * fit, Math.sin(angle * RAD) * fit])
    const [x, y] = at[active]
    const reach = itemSize / 2 + 8
    const meanY = at.reduce((sum, point) => sum + point[1], 0) / count
    const side = [x + Math.sign(x || 1) * (reach + w / 2), y]
    const above = [x, y - reach - h / 2]
    const below = [x, y + reach + h / 2]
    const upFirst = y < meanY - 0.5 || (Math.abs(y - meanY) <= 0.5 && y <= 0)
    const vertical = upFirst ? [above, below] : [below, above]
    const sideways = Math.abs(x) > fit * 0.55
    const tries = sideways ? [side, ...vertical] : [...vertical, side]
    const clear = ([px, py]: number[]) => {
      if (cx + px - w / 2 < outer.left + 6 || cx + px + w / 2 > outer.right - 6) return false
      if (cy + py - h / 2 < outer.top + 2 || cy + py + h / 2 > outer.bottom - 2) return false
      const hits = (ox: number, oy: number, half: number) => Math.abs(px - ox) < w / 2 + half && Math.abs(py - oy) < h / 2 + half
      if (hits(0, 0, itemSize / 2 + 6)) return false
      return at.every((point, i) => i === active || !hits(point[0], point[1], itemSize / 2))
    }
    let [px, py] = tries.find(clear) || vertical[0]
    px = Math.min(Math.max(px, outer.left + 6 + w / 2 - cx), Math.max(outer.right - 6 - w / 2 - cx, outer.left + 6 + w / 2 - cx))
    el.style.left = `calc(50% + ${(px - w / 2).toFixed(1)}px)`
    el.style.top = `calc(50% + ${(py - h / 2).toFixed(1)}px)`
  }, [active, angles, fit, itemSize, count])

  const toggle = (viaKeyboardOrClick: boolean) => {
    setUsed(true)
    focusFirst.current = viaKeyboardOrClick && !open
    set(!open)
  }

  const choose = (index: number) => {
    setUsed(true)
    items[index]?.onSelect?.()
    onSelect?.(index)
    set(false)
    trigger.current?.focus({ preventScroll: true })
  }

  const onMenuKeyDown = (event: React.KeyboardEvent) => {
    const at = itemEls.current.indexOf(document.activeElement as HTMLButtonElement)
    let next = -1
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (at + 1) % count
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (at - 1 + count) % count
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = count - 1
    else if (event.key === "Escape") {
      event.preventDefault()
      set(false)
      trigger.current?.focus({ preventScroll: true })
      return
    } else if (event.key === "Tab") {
      set(false)
      return
    }
    if (next < 0) return
    event.preventDefault()
    itemEls.current[next]?.focus({ preventScroll: true })
  }

  const span = clamp(arc, 10, 360)
  const mid = FACING[direction] ?? 270
  const point = (deg: number) => `${(0.5 + Math.cos(deg * RAD) * fit).toFixed(2)} ${(0.5 + Math.sin(deg * RAD) * fit).toFixed(2)}`
  const startOpen = spring.current.first ? 0 : 1
  const big = itemSize + 12

  return (
    <div
      ref={root}
      className={cn("relative isolate inline-grid place-items-center", className)}
      style={{ width: big, height: big }}
      onPointerDown={() => setUsed(true)}
      onKeyDown={(event) => {
        setUsed(true)
        if (event.key === "Escape" && open) {
          set(false)
          trigger.current?.focus({ preventScroll: true })
        }
      }}
    >
      <svg
        ref={orbit}
        aria-hidden="true"
        viewBox="0 0 1 1"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 -mt-px -ml-px size-px overflow-visible"
        style={{ opacity: startOpen }}
        fill="none"
      >
        {span >= 360 ? (
          <circle cx={0.5} cy={0.5} r={fit} stroke="var(--input)" strokeWidth="1" strokeDasharray="2 7" strokeLinecap="round" />
        ) : (
          <path
            d={`M ${point(mid - span / 2)} A ${fit} ${fit} 0 ${span > 180 ? 1 : 0} 1 ${point(mid + span / 2)}`}
            stroke="var(--input)"
            strokeWidth="1"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
        )}
      </svg>

      <div
        ref={menu}
        id={`${uid}-menu`}
        role="menu"
        aria-label={label}
        className={cn("absolute inset-0", gone && !open ? "invisible" : "visible")}
        onKeyDown={onMenuKeyDown}
      >
        {items.map((item, i) => (
          <button
            key={i}
            ref={(el) => {
              itemEls.current[i] = el
            }}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-label={item.label}
            onClick={() => choose(i)}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive((old) => (old === i ? -1 : old))}
            onFocus={() => setActive(i)}
            onBlur={() => setActive((old) => (old === i ? -1 : old))}
            className={cn(
              "absolute top-1/2 left-1/2 grid cursor-pointer place-items-center rounded-full border bg-card text-card-foreground [&>svg]:size-[44%]",
              "shadow-[0_6px_18px_-6px_color-mix(in_oklab,var(--primary)_70%,transparent)]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active === i ? "border-ring shadow-[0_0_0_1px_var(--ring),0_0_22px_-2px_color-mix(in_oklab,var(--ring)_65%,transparent)]" : "border-input"
            )}
            style={{ width: itemSize, height: itemSize, marginLeft: -itemSize / 2, marginTop: -itemSize / 2, opacity: startOpen }}
          >
            {item.icon}
          </button>
        ))}
      </div>

      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${uid}-menu`}
        onClick={() => toggle(true)}
        onKeyDown={(event) => {
          if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) {
            event.preventDefault()
            toggle(true)
          }
        }}
        className={cn(
          "relative grid size-full cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground",
          "shadow-[0_0_0_6px_color-mix(in_oklab,var(--primary)_22%,transparent),0_10px_34px_-4px_color-mix(in_oklab,var(--primary)_75%,transparent)]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          className={cn("size-[42%] transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none", open ? "rotate-[135deg]" : "rotate-0")}
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <span
        ref={tip}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute z-10 rounded-button bg-foreground px-2.5 py-1 text-xs font-medium whitespace-nowrap text-background shadow-sm",
          "transition-opacity duration-150 motion-reduce:transition-none",
          open && active >= 0 && active < count ? "opacity-100" : "opacity-0"
        )}
      >
        {active >= 0 && active < count ? items[active].label : ""}
      </span>
    </div>
  )
}
