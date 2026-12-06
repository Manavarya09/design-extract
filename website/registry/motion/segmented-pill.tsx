"use client"

// designlang motion: Segmented pill.
// Written for the library; no third-party code.
// A segmented control whose thumb slides to the chosen segment on a spring.
// The spring is a real one, not a baked curve: choose another segment while
// the thumb is still travelling and it turns toward the new one from where it
// is, at the speed it has, with no restart. The thumb is one layer cut to
// shape with clip-path, so nothing but clip-path and colour is animated.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useReducedMotion, useSpring } from "./lib/motion"

export type SegmentedPillProps = {
  /** The segments, in order. */
  options?: string[]
  /** The chosen segment's position, when you hold the state yourself. */
  value?: number
  /** The segment chosen at the start, when you do not. */
  defaultValue?: number
  onValueChange?: (index: number) => void
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The name of the control for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const RADIUS = "calc(var(--button-radius, calc(var(--radius) - 2px)) - 2px)"

export function SegmentedPill({
  options = ["Day", "Week", "Month"],
  value,
  defaultValue = 0,
  onValueChange,
  stiffness = 439,
  damping = 36,
  label = "View",
  className,
}: SegmentedPillProps) {
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(defaultValue)
  const selected = Math.min(Math.max(value ?? own, 0), options.length - 1)
  const list = React.useRef<HTMLDivElement>(null)
  const thumb = React.useRef<HTMLDivElement>(null)
  const items = React.useRef<(HTMLButtonElement | null)[]>([])
  const [measured, setMeasured] = React.useState(false)

  // The thumb's left and right edges, in pixels from the left of the tray.
  const paint = React.useCallback(([l, r]: number[]) => {
    if (thumb.current) thumb.current.style.clipPath = `inset(4px calc(100% - ${r.toFixed(2)}px) 4px ${l.toFixed(2)}px round ${RADIUS})`
  }, [])
  const spring = useSpring([0, 0], { stiffness, damping }, paint, { name: "move" })

  const edges = React.useCallback((index: number) => {
    const el = items.current[index]
    return el ? [el.offsetLeft, el.offsetLeft + el.offsetWidth] : null
  }, [])

  // Measure the real segments, and again when they change size.
  const latest = React.useRef(selected)
  latest.current = selected
  useIsoEffect(() => {
    const settle = () => {
      const at = edges(latest.current)
      if (at && !spring.moving()) spring.jump(at)
    }
    settle()
    setMeasured(true)
    if (typeof ResizeObserver === "undefined" || !list.current) return
    const observer = new ResizeObserver(settle)
    observer.observe(list.current)
    return () => observer.disconnect()
  }, [options.length, edges, spring])

  // A new choice: head there from wherever the thumb is.
  const before = React.useRef(selected)
  useIsoEffect(() => {
    if (before.current === selected) return
    before.current = selected
    const at = edges(selected)
    if (at) spring.to(at)
  }, [selected, edges, spring])

  const select = (index: number) => {
    if (index === selected) return
    if (value === undefined) setOwn(index)
    onValueChange?.(index)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const count = options.length
    let next = -1
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (selected + 1) % count
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (selected - 1 + count) % count
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = count - 1
    if (next < 0) return
    event.preventDefault()
    items.current[next]?.focus({ preventScroll: true })
    select(next)
  }

  return (
    <div
      ref={list}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("relative isolate inline-flex rounded-button border border-border bg-muted p-1", className)}
    >
      <div
        ref={thumb}
        aria-hidden="true"
        data-motion-track=""
        className={cn("pointer-events-none absolute inset-0 -z-10 rounded-button bg-background [clip-path:inset(4px_100%_4px_0)]", measured ? "opacity-100" : "opacity-0")}
      />
      {options.map((option, i) => {
        const on = i === selected
        return (
          <button
            key={option}
            ref={(el) => {
              items.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => select(i)}
            className={cn(
              "h-8 cursor-pointer rounded-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)] px-4 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              reduced ? "" : "transition-[color] duration-150 ease-out",
              on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              // Until the segments are measured the chosen one carries the thumb itself.
              !measured && on && "bg-background"
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}
