"use client"

// designlang motion: Moving hover highlight.
// Written for the library; no third-party code.
// A navigation list with one highlight that slides to whichever row the
// pointer is over, on a spring: cross three rows quickly and it follows
// without stopping at each. On the first row it does not fly in from
// somewhere else; it is placed there and fades in. It fades out when the
// pointer leaves and follows keyboard focus the same way. The highlight is one
// layer cut to the row with clip-path, so only clip-path and opacity change.
// With reduced motion it is on the row at once and keeps its short fade.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type HighlightItem = {
  id: string
  label: string
  /** Something short at the end of the row, such as a count. */
  detail?: string
}

export type MovingHighlightProps = {
  items: HighlightItem[]
  /** The id of the page you are on. */
  value?: string
  onValueChange?: (id: string) => void
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** Milliseconds the highlight takes to fade in and out. */
  duration?: number
  /** Show the highlight on this row (or null for none), whatever the pointer is doing. */
  highlighted?: number | null
  /** The name of the navigation for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const RADIUS = "calc(var(--button-radius, calc(var(--radius) - 2px)) - 2px)"

export function MovingHighlight({ items, value, onValueChange, stiffness = 439, damping = 35.6, duration = 120, highlighted, label = "Sections", className }: MovingHighlightProps) {
  const list = React.useRef<HTMLUListElement>(null)
  const layer = React.useRef<HTMLDivElement>(null)
  const rows = React.useRef<(HTMLButtonElement | null)[]>([])
  const [own, setOwn] = React.useState<number | null>(null)
  const lit = highlighted !== undefined && highlighted !== null ? highlighted : own

  // The highlight's top and bottom edges, in pixels from the top of the list.
  const paint = React.useCallback(([top, bottom]: number[]) => {
    if (layer.current) layer.current.style.clipPath = `inset(${top.toFixed(2)}px 0 calc(100% - ${bottom.toFixed(2)}px) 0 round ${RADIUS})`
  }, [])
  const spring = useSpring([0, 0], { stiffness, damping }, paint, { name: "move" })

  const edges = React.useCallback((index: number) => {
    const el = rows.current[index]
    return el ? [el.offsetTop, el.offsetTop + el.offsetHeight] : null
  }, [])

  useIsoEffect(() => {
    if (lit === null) return
    const at = edges(lit)
    if (!at || !layer.current) return
    // Still showing (or still fading out): travel. Gone: be there, then fade in.
    if (Number(getComputedStyle(layer.current).opacity) > 0.05) spring.to(at)
    else spring.jump(at)
  }, [lit, edges, spring])

  // Rows that change size take the highlight with them.
  const latest = React.useRef(lit)
  latest.current = lit
  React.useEffect(() => {
    if (typeof ResizeObserver === "undefined" || !list.current) return
    const observer = new ResizeObserver(() => {
      const at = latest.current === null ? null : edges(latest.current)
      if (at && !spring.moving()) spring.jump(at)
    })
    observer.observe(list.current)
    return () => observer.disconnect()
  }, [edges, spring])

  // Where keyboard focus is, if it is on a row and came from the keyboard.
  const focused = () => {
    const index = rows.current.findIndex((el) => el !== null && el === document.activeElement)
    return index >= 0 && rows.current[index]?.matches(":focus-visible") ? index : null
  }

  return (
    <nav aria-label={label} className={className}>
      <ul
        ref={list}
        onPointerLeave={() => setOwn(focused())}
        style={{ "--fade": `${duration}ms` } as React.CSSProperties}
        className="relative isolate grid"
      >
        <li aria-hidden="true" role="presentation" className="contents">
          <div
            ref={layer}
            data-motion-track=""
            data-on={lit === null ? undefined : ""}
            className="pointer-events-none absolute inset-0 -z-10 bg-foreground/10 opacity-0 transition-opacity duration-(--fade) ease-out [clip-path:inset(0_0_100%_0)] data-on:opacity-100 motion-reduce:transition-none"
          />
        </li>
        {items.map((item, i) => {
          const current = item.id === value
          return (
            <li key={item.id}>
              <button
                ref={(el) => {
                  rows.current[i] = el
                }}
                type="button"
                aria-current={current ? "page" : undefined}
                onClick={() => onValueChange?.(item.id)}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") setOwn(i)
                }}
                onFocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible")) setOwn(i)
                }}
                onBlur={(event) => {
                  if (!list.current?.contains(event.relatedTarget as Node | null)) setOwn(null)
                }}
                className={cn(
                  "flex h-10 w-full cursor-pointer items-center justify-between gap-4 rounded-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)] px-3 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  "transition-[color] duration-(--fade) ease-out motion-reduce:transition-none",
                  current ? "font-medium text-foreground" : lit === i ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", current ? "bg-primary" : "bg-transparent")} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.detail ? <span className="shrink-0 tabular-nums">{item.detail}</span> : null}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
