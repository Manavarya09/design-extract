"use client"

// designlang motion: Selection sweep.
// Written for the library; no third-party code.
// A list you tick rows in. A ticked row is tinted: the tint grows across it
// from the checkbox's side in a tenth of a second, quick enough to keep up
// with somebody ticking down a list. With the first tick a bar of actions
// for the selection rises into its place under the list, and leaves a
// little faster when the last tick goes. All of it is CSS transitions on
// transform and opacity, so ticking and unticking mid-flight turns each one
// round from where it is. The rows are labels around real checkboxes, with
// one above them that ticks or clears them all. The bar cannot be reached
// while it is hidden, and if it leaves while focus is inside it, focus goes
// to the first checkbox.
// With reduced motion the tint appears at once and the bar fades in place.

import * as React from "react"

import { cn } from "@/lib/utils"

export type SelectionItem = {
  id: string
  /** The row's name, for its checkbox. */
  label: string
  /** What the row shows beside its checkbox. */
  content: React.ReactNode
}

export type SelectionAction = {
  id: string
  label: string
  /** Called with the ids that are selected. */
  onAction: (ids: string[]) => void
}

export type SelectionSweepProps = {
  items: SelectionItem[]
  /** The ids of the selected rows, when you hold the state yourself. */
  selected?: string[]
  onSelectedChange?: (ids: string[]) => void
  /** What can be done with the selection. Clear is always there. */
  actions?: SelectionAction[]
  /** Milliseconds for the bar to rise. */
  duration?: number
  /** Milliseconds for the bar to leave. */
  exitDuration?: number
  /** The curve the bar rises on, as CSS. One that arrives gently. */
  easing?: string
  /** Milliseconds for the tint to cross a row. */
  tintDuration?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What the count says, here and in the announcement. */
  count?: (selected: number, total: number) => string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const BOX = "peer m-0 size-5 shrink-0 cursor-pointer appearance-none rounded-[min(var(--radius-button),0.375rem)] border border-input bg-background checked:bg-primary indeterminate:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/** A checkbox drawn from the theme: the box, and a tick or a dash over it. */
function Box({ dash, ...props }: React.ComponentProps<"input"> & { dash?: boolean }) {
  const ref = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(dash)
  }, [dash])
  return (
    <span className="relative inline-grid size-5 shrink-0">
      <input {...props} ref={ref} type="checkbox" className={BOX} />
      <svg viewBox="0 0 20 20" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-primary-foreground opacity-0 peer-checked:opacity-100 peer-indeterminate:opacity-100">
        <path d={dash ? "M6 10h8" : "M5.5 10.4l3 3.1 6-7"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

export function SelectionSweep({
  items,
  selected,
  onSelectedChange,
  actions = [],
  duration = 200,
  exitDuration = 150,
  easing = "cubic-bezier(0.05, 0.7, 0.1, 1)",
  tintDuration = 100,
  label,
  count = (n) => `${n} selected`,
  className,
}: SelectionSweepProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const bar = React.useRef<HTMLDivElement>(null)
  const [own, setOwn] = React.useState<string[]>([])
  const chosen = (selected === undefined ? own : selected).filter((id) => items.some((item) => item.id === id))
  const any = chosen.length > 0
  const set = (next: string[]) => {
    if (selected === undefined) setOwn(next)
    onSelectedChange?.(next)
  }
  // The count stays on the bar while it leaves, so it does not read "0 selected" on the way out.
  const shown = React.useRef(chosen.length)
  if (any) shown.current = chosen.length

  // The bar is about to go: if focus is inside it, it needs somewhere to be.
  const inside = React.useRef(false)
  if (!any && typeof document !== "undefined" && bar.current?.contains(document.activeElement)) inside.current = true
  useIsoEffect(() => {
    if (!inside.current) return
    inside.current = false
    root.current?.querySelector<HTMLElement>("input[type=checkbox]")?.focus({ preventScroll: true })
  })

  return (
    <div
      ref={root}
      style={{ "--rise": `${duration}ms`, "--leave": `${exitDuration}ms`, "--ease": easing, "--tint": `${tintDuration}ms` } as React.CSSProperties}
      className={className}
    >
      <label className="mb-2 flex h-9 w-fit cursor-pointer items-center gap-3 px-3.5 text-sm text-muted-foreground">
        <Box checked={any && chosen.length === items.length} dash={any && chosen.length < items.length} onChange={() => set(chosen.length === items.length ? [] : items.map((item) => item.id))} />
        Select all
      </label>
      <ul aria-label={label} className="grid gap-2">
        {items.map((item) => {
          const on = chosen.includes(item.id)
          return (
            <li key={item.id}>
              <label className="relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-card border border-border bg-card pl-3.5 text-card-foreground">
                {/* The tint: it grows from the checkbox's side. */}
                <span
                  aria-hidden="true"
                  data-on={on ? "" : undefined}
                  className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-primary/15 opacity-0 transition-[scale,opacity] duration-(--tint) ease-out data-on:scale-x-100 data-on:opacity-100 motion-reduce:transition-none"
                />
                <Box aria-label={item.label} checked={on} onChange={() => set(on ? chosen.filter((id) => id !== item.id) : [...chosen, item.id])} />
                <span className="relative min-w-0 flex-1">{item.content}</span>
              </label>
            </li>
          )
        })}
      </ul>
      <div className="sticky bottom-4 mt-3 h-12">
        <div
          ref={bar}
          role="toolbar"
          aria-label="Actions for the selection"
          data-motion-track=""
          data-state={any ? "open" : "closed"}
          inert={!any}
          className={cn(
            "flex h-12 items-center gap-1 rounded-card border border-border bg-popover pr-1.5 pl-4 text-sm text-popover-foreground shadow-lg",
            // In: up from 16px below, on a curve that arrives gently. Out: back down, faster, on one that leaves briskly.
            "transition-[translate,opacity] duration-(--rise) ease-(--ease)",
            "data-[state=closed]:translate-y-4 data-[state=closed]:opacity-0 data-[state=closed]:duration-(--leave) data-[state=closed]:ease-[cubic-bezier(0.3,0,0.8,0.15)]",
            "motion-reduce:translate-y-0! motion-reduce:transition-opacity motion-reduce:duration-[min(var(--rise),150ms)]"
          )}
        >
          <p className="mr-auto truncate font-medium tabular-nums">{count(shown.current, items.length)}</p>
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              onClick={() => action.onAction(chosen)}
              className="inline-flex h-9 cursor-pointer items-center rounded-button px-3 font-medium hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {action.label}
            </button>
          ))}
          <button
            type="button"
            aria-label="Clear the selection"
            onClick={() => set([])}
            className="grid size-9 cursor-pointer place-items-center rounded-button text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
      <p role="status" className="sr-only">
        {any ? count(chosen.length, items.length) : ""}
      </p>
    </div>
  )
}
