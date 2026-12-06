"use client"

// designlang motion: Sort change.
// Written for the library; no third-party code.
// A list whose rows glide to their new places when its order changes. Give
// `items` in a new order and the page reorders at once; each row is put back
// where it was with a transform and travels to where it now belongs (FLIP,
// through the kit). Every row sets off together and arrives together: a sort
// is one change, so there is no stagger. Sort again mid-flight and each row
// sets off from where it is. Nothing in the layout is animated, and focus
// stays on whatever had it, which is usually the sort control.
// With reduced motion the rows are in their new order at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFlip } from "./lib/motion"

export type SortItem = {
  id: string
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type SortChangeProps = {
  /** The rows, in the order they should be shown. */
  items: SortItem[]
  /** Milliseconds for the rows to reach their new places. */
  duration?: number
  /** The curve, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}

export function SortChange({ items, duration = 300, easing = "cubic-bezier(0.2, 0, 0, 1)", label, className }: SortChangeProps) {
  const root = React.useRef<HTMLOListElement>(null)
  const flipper = useFlip(root, { duration, easing }, { size: false, name: "sort" })

  // The order changed: measure every row before the page does.
  const key = items.map((item) => item.id).join("\n")
  const seen = React.useRef(key)
  if (seen.current !== key) {
    seen.current = key
    flipper.read()
  }

  return (
    // An ordered list: the order is the point, and a screen reader says each row's place in it.
    <ol ref={root} aria-label={label} className={cn("grid gap-2", className)}>
      {items.map((item) => (
        <li key={item.id} data-flip={item.id}>
          {item.content}
        </li>
      ))}
    </ol>
  )
}
