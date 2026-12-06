"use client"

// designlang motion: Expand in place.
// Written for the library; no third-party code.
// A list of cards where one opens to show its detail and the cards below
// make room. Nothing is animated in the layout: the page changes at once,
// each card is put back where it was with a transform, and a spring carries
// it to its new place (FLIP). The opened card stretches while its contents
// are scaled the other way, so the text keeps its shape. Open another card
// mid-flight and every card sets off again from where it is.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFlip } from "./lib/motion"

export type ExpandItem = {
  id: string
  title: string
  /** One line under the title. */
  line: string
  /** What the open card shows. */
  detail: React.ReactNode
  /** Something small before the title, such as initials. */
  lead?: React.ReactNode
}

export type ExpandInPlaceProps = {
  items: ExpandItem[]
  /** The open card's id, when you hold the state yourself. */
  value?: string | null
  onValueChange?: (id: string | null) => void
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it stops overshooting. */
  damping?: number
  /** Milliseconds the detail waits before it fades in. */
  contentDelay?: number
  className?: string
}

export function ExpandInPlace({ items, value, onValueChange, stiffness = 322, damping = 32, contentDelay = 100, className }: ExpandInPlaceProps) {
  const uid = React.useId()
  const root = React.useRef<HTMLUListElement>(null)
  const [own, setOwn] = React.useState<string | null>(null)
  const open = value === undefined ? own : value
  const flipper = useFlip(root, { spring: { stiffness, damping } })

  // Measure every card before the change, whoever asked for it.
  const seen = React.useRef(open)
  if (seen.current !== open) {
    seen.current = open
    if (value !== undefined) flipper.read()
  }
  const toggle = (id: string) => {
    const next = open === id ? null : id
    flipper.read()
    if (value === undefined) setOwn(next)
    onValueChange?.(next)
  }

  return (
    <ul ref={root} className={cn("grid gap-2", className)}>
      {items.map((item) => {
        const on = item.id === open
        return (
          <li
            key={item.id}
            data-flip={item.id}
            data-motion-track=""
            className="overflow-hidden rounded-card border border-border bg-card text-card-foreground"
          >
            <div data-flip-counter="">
              <button
                type="button"
                id={`${uid}-${item.id}-button`}
                aria-expanded={on}
                aria-controls={`${uid}-${item.id}-detail`}
                onClick={() => toggle(item.id)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-card p-3.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                {item.lead}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">{item.line}</span>
                </span>
                <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-[rotate] duration-200 ease-out motion-reduce:transition-none", on && "rotate-180")}>
                  <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {on ? (
                <div
                  id={`${uid}-${item.id}-detail`}
                  role="region"
                  aria-labelledby={`${uid}-${item.id}-button`}
                  style={{ "--wait": `${contentDelay}ms` } as React.CSSProperties}
                  className="px-3.5 pb-4 text-sm transition-opacity delay-(--wait) duration-200 ease-out starting:opacity-0 motion-reduce:transition-none"
                >
                  {item.detail}
                </div>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
