"use client"

// designlang motion: Stagger.
// Written for the library; no third-party code.
// A list whose rows arrive one after another. Each child becomes a list item
// that fades in and rises a few pixels, starting `stagger` milliseconds
// after the one before; the step shrinks for a long list so the last row
// never waits longer than `cap`. It is CSS only: the wait is a transition
// delay, the entrance comes from @starting-style, and "allow-discrete" on
// display keeps the rows in the page until they have left. Leaving is not
// staggered: every row goes at once, in three quarters of the time. Turning
// `show` off mid-arrival turns each row round from where it is. With reduced
// motion the rows fade in together, in place, in 150ms or less.

import * as React from "react"

import { cn } from "@/lib/utils"

export type StaggerProps = {
  /** True: the rows are in. False: they are out of the page. */
  show: boolean
  /** Milliseconds between one row starting and the next. 30 to 50 reads as one gesture. */
  stagger?: number
  /** The longest the last row may wait, in milliseconds. */
  cap?: number
  /** Milliseconds each row takes to arrive. */
  duration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Pixels each row rises as it arrives. */
  distance?: number
  /** Classes for every row. */
  itemClassName?: string
  children?: React.ReactNode
  className?: string
}

export function Stagger({
  show,
  stagger = 40,
  cap = 300,
  duration = 200,
  easing = "cubic-bezier(0, 0, 0, 1)",
  distance = 8,
  itemClassName,
  children,
  className,
}: StaggerProps) {
  const rows = React.Children.toArray(children)
  const step = rows.length > 1 ? Math.min(stagger, cap / (rows.length - 1)) : 0
  return (
    <ul
      className={className}
      style={
        {
          "--mo-duration": `${duration}ms`,
          "--mo-exit": `${Math.round(duration * 0.75)}ms`,
          "--mo-easing": easing,
          "--mo-distance": `${distance}px`,
        } as React.CSSProperties
      }
    >
      {rows.map((row, i) => (
        <li
          key={React.isValidElement(row) && row.key != null ? row.key : i}
          data-state={show ? "shown" : "away"}
          {...(i === 0 ? { "data-motion-track": "" } : null)}
          style={{ "--mo-delay": `${Math.round(i * step)}ms` } as React.CSSProperties}
          className={cn(
            "ease-(--mo-easing)",
            // In: each row waits its turn, then arrives.
            "data-[state=shown]:transition-[translate,opacity] data-[state=shown]:delay-(--mo-delay) data-[state=shown]:duration-(--mo-duration)",
            // Where it arrives from.
            "starting:data-[state=shown]:[translate:0_var(--mo-distance)] starting:data-[state=shown]:opacity-0",
            // Out: all together, and out of the page once gone.
            "data-[state=away]:hidden data-[state=away]:[translate:0_var(--mo-distance)] data-[state=away]:opacity-0 data-[state=away]:transition-[translate,opacity,display] data-[state=away]:transition-discrete data-[state=away]:duration-(--mo-exit)",
            // With reduced motion the rows fade together and do not rise.
            "motion-reduce:[translate:none]! motion-reduce:[transition-delay:0ms]! motion-reduce:[transition-duration:min(var(--mo-exit),150ms)]! motion-reduce:ease-linear",
            itemClassName
          )}
        >
          {row}
        </li>
      ))}
    </ul>
  )
}
