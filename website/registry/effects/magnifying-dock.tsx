"use client"

// designlang effects: Magnifying dock.
// Written for the library; no third-party code.
// A tray of icon buttons. The icons nearest the pointer grow from the
// baseline, the tray widens with them, and everything springs back when the
// pointer leaves. Arrow keys move between the icons, and the focused one
// grows as if it were pointed at.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type MagnifyingDockItem = {
  /** The accessible name, also shown above the icon. */
  label: string
  /** The picture: any node, usually an SVG that fills its box. */
  icon: React.ReactNode
  /** With an address the item is a link; without one it is a button. */
  href?: string
  /** Called when the item is chosen. */
  onSelect?: () => void
  /** Marks the item as open, with a dot under it. */
  active?: boolean
}

export type MagnifyingDockProps = {
  /** The items, left to right. */
  items?: MagnifyingDockItem[]
  /** Icon size at rest, in pixels. Made smaller when the container is too narrow. */
  size?: number
  /** Icon size under the pointer, in pixels. */
  maxSize?: number
  /** How far the pointer's pull reaches along the tray, in pixels. */
  reach?: number
  /** Space between icons, in pixels. */
  gap?: number
  /** Spring stiffness: higher follows the pointer more tightly. */
  stiffness?: number
  /** Show each item's label above it when pointed at or focused. */
  labels?: boolean
  /** Sweep the pull back and forth by itself while nobody is pointing at it. */
  autoplay?: boolean
  /** Accessible name of the toolbar. */
  label?: string
  className?: string
}

const NO_ITEMS: MagnifyingDockItem[] = []
const PAD = 8

export function MagnifyingDock({
  items = NO_ITEMS,
  size = 48,
  maxSize = 84,
  reach = 150,
  gap = 8,
  stiffness = 260,
  labels = true,
  autoplay = false,
  label = "Shortcuts",
  className,
}: MagnifyingDockProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const tray = React.useRef<HTMLDivElement>(null)
  const slots = React.useRef<(HTMLDivElement | null)[]>([])
  const reduced = useReducedMotion()
  const count = items.length

  // The width there is to work with. Zero until measured, which means "use
  // the size as given": the server and the first render agree on that.
  const [room, setRoom] = React.useState(0)
  React.useEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => setRoom(Math.round(el.clientWidth)))
    observer.observe(el)
    setRoom(Math.round(el.clientWidth))
    return () => observer.disconnect()
  }, [])

  // The resting size, made to fit the container.
  const fitted = room && count ? Math.floor((room - PAD * 2 - gap * (count - 1)) / count) : size
  const base = Math.max(20, Math.min(size, fitted))
  const peak = Math.max(base, maxSize)
  const restWidth = PAD * 2 + base * count + gap * Math.max(count - 1, 0)

  // Where the pull is, in the tray's resting coordinates. Null means nowhere.
  const pull = React.useRef<number | null>(null)
  const hovering = React.useRef(false)
  const focused = React.useRef(-1)
  const sweep = React.useRef(0)
  const springs = React.useRef<{ value: number; speed: number }[]>([])
  const [awake, setAwake] = React.useState(false)
  const [tabStop, setTabStop] = React.useState(0)

  const centreOf = (i: number) => PAD + i * (base + gap) + base / 2

  // Everything at rest whenever the numbers change.
  React.useEffect(() => {
    springs.current = Array.from({ length: count }, (_, i) => springs.current[i] || { value: base, speed: 0 })
    if (!reduced) setAwake(true)
  }, [count, base, peak, reach, gap, reduced])

  const playing = autoplay && !reduced
  React.useEffect(() => {
    if (playing) setAwake(true)
    else if (!hovering.current && focused.current < 0) pull.current = null
  }, [playing])

  useFrame(
    root,
    (_, delta) => {
      const list = springs.current
      if (list.length !== count) return
      // Back and forth along the tray by itself, until a person takes over.
      if (playing && !hovering.current && focused.current < 0) {
        sweep.current += delta
        const swing = 0.5 - 0.5 * Math.cos((sweep.current / 4.4) * Math.PI * 2)
        pull.current = PAD + base / 2 + (restWidth - PAD * 2 - base) * swing
      }
      const at = pull.current
      // Where each icon wants to be.
      const targets = new Array<number>(count)
      let extra = 0
      for (let i = 0; i < count; i++) {
        let grow = 0
        if (at !== null) {
          const near = clamp(1 - Math.abs(at - centreOf(i)) / Math.max(reach, 1))
          grow = (0.5 - 0.5 * Math.cos(Math.PI * near)) * (peak - base)
        }
        targets[i] = grow
        extra += grow
      }
      // Never wider than the container.
      const spare = room ? Math.max(room - restWidth, 0) : extra
      const scale = extra > spare && extra > 0 ? spare / extra : 1
      const damping = 2 * Math.sqrt(stiffness) * 0.78
      let moving = false
      const steps = Math.max(1, Math.ceil(delta / 0.008))
      const dt = delta / steps
      for (let i = 0; i < count; i++) {
        const spring = list[i]
        const target = base + targets[i] * scale
        for (let s = 0; s < steps; s++) {
          spring.speed += (stiffness * (target - spring.value) - damping * spring.speed) * dt
          spring.value += spring.speed * dt
        }
        if (Math.abs(target - spring.value) < 0.05 && Math.abs(spring.speed) < 0.5) {
          spring.value = target
          spring.speed = 0
        } else moving = true
        const el = slots.current[i]
        if (el) {
          const px = `${Math.max(spring.value, 8).toFixed(2)}px`
          el.style.width = px
          el.style.height = px
          el.style.setProperty("--fx-dock-grow", clamp((spring.value - base) / Math.max(peak - base, 1)).toFixed(3))
        }
      }
      if (!moving && !playing) setAwake(false)
    },
    awake && !reduced
  )

  // With reduced motion nothing is driven: put the sizes back.
  React.useEffect(() => {
    if (!reduced) return
    pull.current = null
    for (const el of slots.current) {
      if (!el) continue
      el.style.width = `${base}px`
      el.style.height = `${base}px`
      el.style.setProperty("--fx-dock-grow", "0")
    }
  }, [reduced, base])

  const onPointerMove = (event: React.PointerEvent) => {
    // A finger has no hover: a tap only activates.
    if (reduced || event.pointerType === "touch" || !tray.current) return
    const box = tray.current.getBoundingClientRect()
    hovering.current = true
    pull.current = ((event.clientX - box.left) / Math.max(box.width, 1)) * restWidth
    setAwake(true)
  }
  const onPointerLeave = () => {
    hovering.current = false
    pull.current = focused.current >= 0 ? centreOf(focused.current) : null
    sweep.current = 0
    if (!reduced) setAwake(true)
  }
  const onFocus = (i: number, event: React.FocusEvent<HTMLElement>) => {
    setTabStop(i)
    if (reduced || !event.currentTarget.matches(":focus-visible")) return
    focused.current = i
    if (!hovering.current) pull.current = centreOf(i)
    setAwake(true)
  }
  const onBlur = () => {
    focused.current = -1
    if (!hovering.current) pull.current = null
    if (!reduced) setAwake(true)
  }
  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: tabStop + 1, ArrowLeft: tabStop - 1, Home: 0, End: count - 1 }
    if (!(event.key in keys) || !count) return
    event.preventDefault()
    const next = (keys[event.key] + count) % count
    slots.current[next]?.querySelector<HTMLElement>("[data-fx-dock-item]")?.focus()
  }

  const stop = Math.min(tabStop, Math.max(count - 1, 0))

  return (
    <div ref={root} className={cn("flex w-full justify-center [contain:inline-size]", className)}>
      <div
        ref={tray}
        role="toolbar"
        aria-label={label}
        aria-orientation="horizontal"
        className="flex items-end rounded-card border border-border bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--card)_70%,var(--background)),var(--card))] shadow-[0_24px_70px_-24px_color-mix(in_oklab,var(--primary)_65%,transparent),inset_0_1px_0_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
        style={{ gap, padding: PAD, height: base + PAD * 2 }}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onKeyDown={onKeyDown}
      >
        {items.map((item, i) => {
          const shared = {
            "data-fx-dock-item": "",
            tabIndex: i === stop ? 0 : -1,
            onFocus: (event: React.FocusEvent<HTMLElement>) => onFocus(i, event),
            onBlur,
            onClick: item.onSelect,
            // The glow and the lit edge follow how far the icon has grown.
            style: {
              borderColor: "color-mix(in oklab, var(--ring) calc(var(--fx-dock-grow, 0) * 85%), var(--input))",
              boxShadow:
                "0 calc(var(--fx-dock-grow, 0) * 16px) calc(var(--fx-dock-grow, 0) * 44px) calc(var(--fx-dock-grow, 0) * -4px) color-mix(in oklab, var(--primary) 75%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 12%, transparent)",
            },
            className:
              "peer grid size-full place-items-center rounded-[26%] border bg-[linear-gradient(160deg,color-mix(in_oklab,var(--primary)_38%,var(--background)),var(--background)_75%)] text-foreground hover:bg-[linear-gradient(160deg,color-mix(in_oklab,var(--primary)_52%,var(--background)),var(--background)_85%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          }
          const inside = (
            <>
              <span aria-hidden="true" className="grid size-[58%] place-items-center [&>svg]:size-full">
                {item.icon}
              </span>
              <span className="sr-only">
                {item.label}
                {item.active ? ", open" : ""}
              </span>
            </>
          )
          return (
            <div
              key={i}
              ref={(el) => {
                slots.current[i] = el
              }}
              className="relative shrink-0"
              style={{ width: base, height: base }}
            >
              {item.href ? (
                <a href={item.href} {...shared}>
                  {inside}
                </a>
              ) : (
                <button type="button" {...shared}>
                  {inside}
                </button>
              )}
              {labels ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 rounded-button bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background opacity-0 transition-[opacity,translate] duration-150 motion-reduce:transition-none peer-hover:translate-y-0 peer-hover:opacity-100 peer-focus-visible:translate-y-0 peer-focus-visible:opacity-100"
                >
                  {item.label}
                </span>
              ) : null}
              {item.active ? (
                <span aria-hidden="true" className="absolute -bottom-[6px] left-1/2 size-1 -translate-x-1/2 rounded-full bg-foreground shadow-[0_0_8px_1px_var(--ring)]" />
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
