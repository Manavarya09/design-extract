"use client"

// designlang motion: Tab content swap.
// Written for the library; no third-party code.
// Tabs whose panel changes with a short slide and fade that follows the
// direction of travel: choose a tab to the right and the new content comes in
// from the right while the old leaves to the left, faster. The two panels
// share one grid cell, so nothing below them moves. The motion is CSS only:
// @starting-style gives the entrance and "allow-discrete" on display keeps
// the old panel in the page until it has left; choose again mid-swap and both
// turn round from where they are. With reduced motion the panel changes at
// once.

import * as React from "react"

import { cn } from "@/lib/utils"

export type TabSwapItem = { id: string; label: string; content: React.ReactNode }

export type TabSwapProps = {
  tabs: TabSwapItem[]
  /** The chosen tab's id, when you hold the state yourself. */
  value?: string
  /** The tab chosen at the start, when you do not. */
  defaultValue?: string
  onValueChange?: (id: string) => void
  /** Milliseconds the new panel takes to arrive. */
  duration?: number
  /** Milliseconds the old panel takes to leave. Keep it under the arrival. */
  exitDuration?: number
  /** Pixels the panels travel. 8 to 16 reads as a nudge, not a carousel. */
  distance?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The name of the tab list for screen readers. */
  label?: string
  className?: string
}

export function TabSwap({ tabs, value, defaultValue, onValueChange, duration = 180, exitDuration = 100, distance = 12, easing = "cubic-bezier(0, 0, 0, 1)", label = "Sections", className }: TabSwapProps) {
  const uid = React.useId()
  const [own, setOwn] = React.useState(defaultValue ?? tabs[0]?.id)
  const chosen = value ?? own
  const index = Math.max(0, tabs.findIndex((t) => t.id === chosen))
  const items = React.useRef<(HTMLButtonElement | null)[]>([])

  // Which way the last change went: 1 toward the end of the list, -1 toward the start.
  const [travel, setTravel] = React.useState({ index, direction: 1 })
  if (travel.index !== index) setTravel({ index, direction: index > travel.index ? 1 : -1 })
  const direction = travel.index !== index ? (index > travel.index ? 1 : -1) : travel.direction

  // The entrance style is added after the first paint, so the page does not open with a slide.
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => setReady(true), [])

  const select = (next: number) => {
    const tab = tabs[next]
    if (!tab || next === index) return
    if (value === undefined) setOwn(tab.id)
    onValueChange?.(tab.id)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const count = tabs.length
    let next = -1
    if (event.key === "ArrowRight") next = (index + 1) % count
    else if (event.key === "ArrowLeft") next = (index - 1 + count) % count
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = count - 1
    if (next < 0) return
    event.preventDefault()
    items.current[next]?.focus({ preventScroll: true })
    select(next)
  }

  return (
    <div
      className={className}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--from": `${direction * distance}px`, "--to": `${-direction * distance}px` } as React.CSSProperties}
    >
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex gap-1 border-b border-border">
        {tabs.map((tab, i) => {
          const on = i === index
          return (
            <button
              key={tab.id}
              ref={(el) => {
                items.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${uid}-${tab.id}-tab`}
              aria-selected={on}
              aria-controls={`${uid}-${tab.id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(i)}
              className={cn(
                "relative -mb-px h-10 cursor-pointer border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-[color,border-color] duration-150 ease-out motion-reduce:transition-none",
                "rounded-t-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                on ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      <div className="grid">
        {tabs.map((tab, i) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${uid}-${tab.id}-panel`}
            aria-labelledby={`${uid}-${tab.id}-tab`}
            tabIndex={0}
            data-state={i === index ? "active" : "inactive"}
            data-motion-track=""
            className={cn(
              "min-w-0 [grid-area:1/1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              // Not chosen: out of the page, and where it leaves to on the way.
              "hidden translate-x-(--to) opacity-0 transition-[opacity,translate,display] transition-discrete duration-(--out) ease-(--ease)",
              // Chosen: where it rests, and how long arriving takes.
              "data-[state=active]:block data-[state=active]:translate-x-0 data-[state=active]:opacity-100 data-[state=active]:duration-(--in)",
              // Where it arrives from.
              ready && "starting:data-[state=active]:translate-x-(--from) starting:data-[state=active]:opacity-0",
              "motion-reduce:transition-none"
            )}
          >
            {tab.content}
          </div>
        ))}
      </div>
    </div>
  )
}
