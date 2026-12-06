"use client"

// designlang motion: Nav active marker.
// Written for the library; no third-party code.
// A sidebar whose marker, a tinted row with a bar at its edge, travels up or
// down to the current page instead of vanishing from one row and appearing on
// another. It rides a spring with no overshoot: go to another page while it
// is still travelling and it turns toward the new row from where it is, at
// the speed it has. Only the marker's translate is animated; the links are
// ordinary links. With reduced motion the marker is on the current row at
// once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion, useSpring } from "./lib/motion"

export type NavMarkerItem = {
  id: string
  label: string
  /** Where the link goes. */
  href?: string
  /** Something small at the end of the row, such as a count. */
  note?: React.ReactNode
}

export type NavMarkerProps = {
  items: NavMarkerItem[]
  /** The current page's id, when you hold the state yourself. */
  value?: string
  /** The current page at the start, when you do not. */
  defaultValue?: string
  /** Called when a link is followed. Prevent the event's default to stay on the page. */
  onValueChange?: (id: string, event: React.MouseEvent<HTMLAnchorElement>) => void
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** Extra attributes for one link. */
  itemProps?: (item: NavMarkerItem) => React.ComponentProps<"a"> | undefined
  /** The name of the navigation for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
// The marker's look. Until the rows are measured the current row wears it itself.
const TINT = "bg-foreground/10"
const BAR = "absolute inset-y-2 left-0 w-[3px] rounded-full bg-primary"

export function NavMarker({ items, value, defaultValue, onValueChange, stiffness = 439, damping = 41.9, itemProps, label = "Main", className }: NavMarkerProps) {
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(defaultValue ?? items[0]?.id)
  const current = value ?? own
  const index = Math.max(0, items.findIndex((item) => item.id === current))
  const list = React.useRef<HTMLUListElement>(null)
  const marker = React.useRef<HTMLLIElement>(null)
  const rows = React.useRef<(HTMLAnchorElement | null)[]>([])
  const [measured, setMeasured] = React.useState(false)

  const paint = React.useCallback(([y]: number[]) => {
    if (marker.current) marker.current.style.translate = `0 ${y.toFixed(2)}px`
  }, [])
  const spring = useSpring([0], { stiffness, damping }, paint, { name: "move" })
  const top = React.useCallback((i: number) => {
    const el = rows.current[i]?.parentElement
    return el ? [el.offsetTop] : null
  }, [])

  // Measure the real rows, and again when they change size.
  const latest = React.useRef(index)
  latest.current = index
  useIsoEffect(() => {
    const settle = () => {
      const at = top(latest.current)
      if (at && !spring.moving()) spring.jump(at)
    }
    settle()
    setMeasured(true)
    if (typeof ResizeObserver === "undefined" || !list.current) return
    const observer = new ResizeObserver(settle)
    observer.observe(list.current)
    return () => observer.disconnect()
  }, [items.length, top, spring])

  // A new page: head for its row from wherever the marker is.
  const before = React.useRef(index)
  useIsoEffect(() => {
    if (before.current === index) return
    before.current = index
    const at = top(index)
    if (at) spring.to(at)
  }, [index, top, spring])

  return (
    <nav aria-label={label} className={className}>
      <ul ref={list} className="relative isolate grid gap-0.5">
        <li ref={marker} aria-hidden="true" data-motion-track="" className={cn("pointer-events-none absolute inset-x-0 top-0 -z-10 h-9 rounded-button", TINT, measured ? "opacity-100" : "opacity-0")}>
          <span className={BAR} />
        </li>
        {items.map((item, i) => {
          const on = i === index
          const extra = itemProps?.(item)
          return (
            <li key={item.id}>
              <a
                href={item.href ?? `#${item.id}`}
                {...extra}
                ref={(el) => {
                  rows.current[i] = el
                }}
                aria-current={on ? "page" : undefined}
                onClick={(event) => {
                  extra?.onClick?.(event)
                  if (value === undefined) setOwn(item.id)
                  onValueChange?.(item.id, event)
                }}
                className={cn(
                  "relative flex h-9 items-center justify-between gap-3 rounded-button pr-3 pl-4 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  reduced ? "" : "transition-[color] duration-150 ease-out",
                  on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  !measured && on && TINT,
                  extra?.className
                )}
              >
                {!measured && on ? <span aria-hidden="true" className={BAR} /> : null}
                <span className="min-w-0 truncate">{item.label}</span>
                {item.note != null ? <span className={cn("text-xs font-normal tabular-nums", on ? "text-foreground" : "text-muted-foreground")}>{item.note}</span> : null}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
