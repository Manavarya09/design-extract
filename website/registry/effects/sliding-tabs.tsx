"use client"

// designlang effects: Sliding tabs.
// Written for the library; no third-party code.
// A tab list whose selection marker travels from the old tab to the new one:
// its front edge leaves first and its back edge catches up, so it stretches
// in the direction of travel and then settles. A lighter marker follows the
// pointer, and the panels cross-fade a few pixels in the same direction.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type SlidingTab = {
  /** The words on the tab. */
  label: string
  /** What the tab's panel shows. */
  content: React.ReactNode
}

export type SlidingTabsProps = {
  /** The tabs, in order. */
  tabs?: SlidingTab[]
  /** The selected tab's position, when you hold the state yourself. */
  value?: number
  /** The tab selected at the start, when you do not. */
  defaultValue?: number
  /** Called with the new position when the selection changes. */
  onValueChange?: (index: number) => void
  /** The marker: a filled chip, a bar beneath, or a raised thumb in a tray. */
  variant?: "pill" | "underline" | "segment"
  /** Seconds the marker takes to travel. */
  duration?: number
  /** How far the back edge lags behind the front, from 0 (none) to 1. */
  stretch?: number
  /** Show the lighter marker that follows the pointer. */
  hover?: boolean
  /** Cross-fade and slide the panels. */
  panelMotion?: boolean
  /** Step through the tabs unaided until someone uses them. Never moves focus. */
  autoplay?: boolean
  /** The name of the tab list for screen readers. */
  label?: string
  className?: string
}

const DEFAULT_TABS: SlidingTab[] = [
  { label: "Bookings", content: "Patients book online, any hour, into the gaps you choose to open." },
  { label: "Reminders", content: "A text goes out the day before. One tap confirms or frees the slot." },
  { label: "Waiting list", content: "When a slot opens, the next person on the list is offered it." },
]

type Span = { l: number; r: number }

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const RADIUS = "var(--button-radius, calc(var(--radius) - 2px))"

const LIST = {
  pill: "gap-1",
  underline: "gap-1 border-b border-border",
  segment: "gap-0.5 rounded-button border border-border bg-muted p-1",
}
const TAB = {
  pill: "h-9 px-3.5",
  underline: "h-10 px-3 pb-1.5",
  segment: "h-8 px-3.5",
}
const HOVER = {
  pill: "inset-y-0 rounded-button bg-foreground/8",
  underline: "top-0.5 bottom-2 rounded-button bg-foreground/8",
  segment: "inset-y-1 rounded-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)] bg-background/60",
}

export function SlidingTabs({
  tabs = DEFAULT_TABS,
  value,
  defaultValue = 0,
  onValueChange,
  variant = "pill",
  duration = 0.5,
  stretch = 0.5,
  hover = true,
  panelMotion = true,
  autoplay = false,
  label = "Sections",
  className,
}: SlidingTabsProps) {
  const uid = React.useId()
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(defaultValue)
  const count = tabs.length
  const selected = clamp(value ?? own, 0, Math.max(count - 1, 0))

  const scroller = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const marker = React.useRef<HTMLDivElement>(null)
  const glow = React.useRef<HTMLDivElement>(null)
  const tabEls = React.useRef<(HTMLButtonElement | null)[]>([])
  const panelEls = React.useRef<(HTMLDivElement | null)[]>([])

  const [measured, setMeasured] = React.useState(false)
  const [moving, setMoving] = React.useState(false)
  const [hovered, setHovered] = React.useState<{ l: number; w: number; fresh: boolean } | null>(null)

  // Where the marker is now, and the journey it is on.
  const now = React.useRef<Span>({ l: 0, r: 0 })
  const trip = React.useRef<{ from: Span; to: Span; start: number }>({ from: { l: 0, r: 0 }, to: { l: 0, r: 0 }, start: -1 })
  const live = React.useRef({ variant, selected, duration, stretch })
  live.current = { variant, selected, duration, stretch }

  const spanOf = React.useCallback((index: number): Span | null => {
    const el = tabEls.current[index]
    return el ? { l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth } : null
  }, [])

  const paint = React.useCallback(() => {
    const el = marker.current
    if (!el) return
    const { l, r } = now.current
    if (glow.current) {
      glow.current.style.transform = `translateX(${(l + 8).toFixed(2)}px)`
      glow.current.style.width = `${Math.max(r - l - 16, 0).toFixed(2)}px`
    }
    if (live.current.variant === "pill") {
      el.style.clipPath = `inset(0 calc(100% - ${r.toFixed(2)}px) 0 ${l.toFixed(2)}px round ${RADIUS})`
    } else {
      el.style.transform = `translateX(${l.toFixed(2)}px)`
      el.style.width = `${Math.max(r - l, 0).toFixed(2)}px`
    }
  }, [])

  // Measure the real tabs, and again whenever they or the list change size
  // (a font arriving, the container resizing, a different variant).
  useIsoEffect(() => {
    const settle = () => {
      const span = spanOf(live.current.selected)
      if (!span) return
      trip.current.to = span
      if (trip.current.start === -2) now.current = span
      paint()
    }
    // -2: at rest. -1: about to start. Otherwise the start time.
    trip.current.start = -2
    setMoving(false)
    settle()
    setMeasured(true)
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(settle)
    if (list.current) observer.observe(list.current)
    for (const el of tabEls.current.slice(0, count)) if (el) observer.observe(el)
    return () => observer.disconnect()
  }, [count, variant, spanOf, paint])

  // A new selection: travel there, keep it in view, and change the panel.
  const before = React.useRef(selected)
  const running = React.useRef<Animation[]>([])
  useIsoEffect(() => {
    const was = before.current
    before.current = selected
    if (was === selected) return
    const to = spanOf(selected)
    if (!to) return
    const still = reduced || live.current.duration <= 0
    if (still) {
      now.current = to
      trip.current = { from: to, to, start: -2 }
      paint()
      setMoving(false)
    } else {
      trip.current = { from: { ...now.current }, to, start: -1 }
      setMoving(true)
    }

    const box = scroller.current
    const tab = tabEls.current[selected]
    if (box && tab && box.scrollWidth > box.clientWidth) {
      const left = tab.offsetLeft - 28
      const right = tab.offsetLeft + tab.offsetWidth + 28
      const behavior = still ? "auto" : "smooth"
      if (left < box.scrollLeft) box.scrollTo({ left: Math.max(left, 0), behavior })
      else if (right > box.scrollLeft + box.clientWidth) box.scrollTo({ left: right - box.clientWidth, behavior })
    }

    for (const animation of running.current) animation.cancel()
    running.current = []
    const incoming = panelEls.current[selected]
    const outgoing = panelEls.current[was]
    if (!panelMotion || still || !incoming || typeof incoming.animate !== "function") return
    const way = selected > was ? 1 : -1
    const ms = Math.max(live.current.duration, 0.2) * 1000
    if (outgoing) {
      running.current.push(
        outgoing.animate(
          [
            { opacity: 1, visibility: "visible", transform: "translateX(0)" },
            { opacity: 0, visibility: "visible", transform: `translateX(${-way * 10}px)` },
          ],
          { duration: ms * 0.45, easing: "cubic-bezier(0.4, 0, 1, 1)" }
        )
      )
    }
    running.current.push(
      incoming.animate(
        [
          { opacity: 0, transform: `translateX(${way * 12}px)` },
          { opacity: 1, transform: "translateX(0)" },
        ],
        { duration: ms * 0.8, delay: ms * 0.15, fill: "backwards", easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" }
      )
    )
  }, [selected, reduced, panelMotion, spanOf, paint])

  React.useEffect(
    () => () => {
      for (const animation of running.current) animation.cancel()
    },
    []
  )

  useFrame(
    list,
    (time) => {
      const t = trip.current
      if (t.start === -2) return
      if (t.start === -1) t.start = time
      const total = Math.max(live.current.duration, 0.05)
      const p = clamp((time - t.start) / total)
      // The back edge sets off late; both arrive together.
      const lag = clamp(live.current.stretch) * 0.42
      const front = easeInOut(clamp(p / (1 - lag * 0.5)))
      const back = easeInOut(clamp((p - lag) / (1 - lag)))
      const right = t.to.l + t.to.r >= t.from.l + t.from.r
      now.current = {
        l: lerp(t.from.l, t.to.l, right ? back : front),
        r: lerp(t.from.r, t.to.r, right ? front : back),
      }
      if (p >= 1) {
        now.current = t.to
        t.start = -2
        setMoving(false)
      }
      paint()
    },
    moving && !reduced
  )

  const select = (index: number) => {
    if (index === selected) return
    if (value === undefined) setOwn(index)
    onValueChange?.(index)
  }

  // Stepping along unaided, until someone presses a key or the pointer.
  const [held, setHeld] = React.useState(false)
  const step = React.useRef(() => {})
  step.current = () => select((selected + 1) % Math.max(count, 1))
  React.useEffect(() => {
    if (!autoplay || reduced || held || count < 2) return
    const timer = window.setInterval(() => step.current(), Math.max(duration, 0.2) * 1000 + 1300)
    return () => window.clearInterval(timer)
  }, [autoplay, reduced, held, count, duration])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!count) return
    let next = -1
    if (event.key === "ArrowRight") next = (selected + 1) % count
    else if (event.key === "ArrowLeft") next = (selected - 1 + count) % count
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = count - 1
    if (next < 0) return
    event.preventDefault()
    tabEls.current[next]?.focus({ preventScroll: true })
    select(next)
  }

  const onPointerMove = (event: React.PointerEvent) => {
    if (!hover) return
    const tab = (event.target as Element).closest?.('[role="tab"]') as HTMLElement | null
    if (!tab) return
    setHovered((old) =>
      old && old.l === tab.offsetLeft && old.w === tab.offsetWidth
        ? old
        : { l: tab.offsetLeft, w: tab.offsetWidth, fresh: !old }
    )
  }

  const tabText = "inline-flex shrink-0 items-center whitespace-nowrap text-sm font-medium"

  return (
    <div
      className={cn("w-full min-w-0", className)}
      onPointerDown={() => setHeld(true)}
      onKeyDown={() => setHeld(true)}
    >
      <div ref={scroller} className="-mx-1 -my-4 overflow-x-auto px-1 py-4 [scrollbar-width:none]">
        <div
          ref={list}
          role="tablist"
          aria-label={label}
          aria-orientation="horizontal"
          className={cn("relative isolate flex w-max", LIST[variant])}
          onKeyDown={onKeyDown}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setHovered(null)}
        >
          {hover ? (
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute left-0 -z-10",
                HOVER[variant],
                hovered ? "opacity-100" : "opacity-0",
                hovered && !hovered.fresh
                  ? "transition-[transform,width,opacity] duration-200 ease-out motion-reduce:transition-none"
                  : "transition-opacity duration-200 ease-out motion-reduce:transition-none"
              )}
              style={hovered ? { transform: `translateX(${hovered.l}px)`, width: hovered.w } : undefined}
            />
          ) : null}

          {variant !== "segment" ? (
            <div
              key={`glow-${variant}`}
              ref={glow}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute left-0 -z-10 blur-md",
                variant === "pill" ? "inset-y-2 mt-2 bg-primary" : "-bottom-1 h-2 bg-ring",
                measured ? "opacity-55" : "opacity-0"
              )}
            />
          ) : null}

          {variant === "segment" ? (
            <div
              key="segment"
              ref={marker}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-1 left-0 -z-10 border border-input bg-background shadow-sm",
                "rounded-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)]",
                measured ? "opacity-100" : "opacity-0"
              )}
            />
          ) : null}

          {tabs.map((tab, i) => {
            const on = i === selected
            return (
              <button
                key={i}
                ref={(el) => {
                  tabEls.current[i] = el
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${i}`}
                aria-selected={on}
                aria-controls={`${uid}-panel-${i}`}
                tabIndex={on ? 0 : -1}
                onClick={() => select(i)}
                className={cn(
                  tabText,
                  TAB[variant],
                  "cursor-pointer rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  variant === "segment" || on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  // Until the tabs are measured the selected one carries the marker itself.
                  !measured && on && variant === "pill" && "bg-primary text-primary-foreground",
                  !measured && on && variant === "segment" && "bg-background"
                )}
              >
                {tab.label}
              </button>
            )
          })}

          {variant === "underline" ? (
            <div
              key="underline"
              ref={marker}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute -bottom-px left-0 h-0.5 rounded-full bg-linear-to-r from-primary to-ring",
                measured ? "opacity-100" : "opacity-0"
              )}
            />
          ) : null}

          {variant === "pill" ? (
            // The chip, with its own copy of the labels in the accent's ink,
            // cut to the marker's shape: a label changes colour exactly where
            // the chip's edge crosses it.
            <div
              key="pill"
              ref={marker}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex gap-1 bg-primary text-primary-foreground [clip-path:inset(0_100%_0_0)]"
            >
              {tabs.map((tab, i) => (
                <span key={i} className={cn(tabText, TAB.pill)}>
                  {tab.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid">
        {tabs.map((tab, i) => (
          <div
            key={i}
            ref={(el) => {
              panelEls.current[i] = el
            }}
            role="tabpanel"
            id={`${uid}-panel-${i}`}
            aria-labelledby={`${uid}-tab-${i}`}
            tabIndex={i === selected ? 0 : -1}
            className={cn(
              "min-w-0 rounded-card [grid-area:1/1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              i === selected ? "visible" : "invisible"
            )}
          >
            {tab.content}
          </div>
        ))}
      </div>
    </div>
  )
}
