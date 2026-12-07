// designlang UI: skeleton.
// Written for the library; no third-party code. Placeholder blocks (a text
// line, a circle, a rectangle) with a gentle pulse that stops under reduced
// motion, a region that tells screen readers it is loading, and three
// ready-made layouts: a card, table rows and a list.

import * as React from "react"

import { cn } from "@/lib/utils"

const shapes = {
  line: "h-3 w-full rounded-full",
  circle: "size-9 rounded-full",
  rect: "h-24 w-full rounded-[min(var(--radius-card),0.75rem)]",
}

export type SkeletonProps = React.ComponentProps<"span"> & {
  shape?: keyof typeof shapes
}

/** One placeholder block. Set its size with `className` (`w-2/3`, `size-12`, `h-40`). */
export function Skeleton({ shape = "line", className, ...props }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="skeleton"
      className={cn(
        "block shrink-0 bg-foreground/10 motion-safe:animate-pulse",
        shapes[shape],
        className
      )}
      {...props}
    />
  )
}

export type SkeletonRegionProps = React.ComponentProps<"div"> & {
  /** What a screen reader hears in place of the blocks. */
  label?: string
  /** Set to false once the content has arrived to drop the busy state. */
  loading?: boolean
}

/**
 * Wraps a loading part of the page: marks it busy and says "Loading" once,
 * instead of reading out a pile of empty blocks.
 */
export function SkeletonRegion({
  label = "Loading",
  loading = true,
  className,
  children,
  ...props
}: SkeletonRegionProps) {
  return (
    <div
      data-slot="skeleton-region"
      aria-busy={loading}
      className={className}
      {...props}
    >
      {loading ? (
        <span role="status" className="sr-only">
          {label}
        </span>
      ) : null}
      {children}
    </div>
  )
}

// Fixed widths, so the blocks look like ragged text without anything random
// that would differ between the server and the browser.
const ragged = ["w-11/12", "w-4/5", "w-full", "w-3/4", "w-5/6", "w-2/3"]
const short = ["w-24", "w-32", "w-20", "w-28", "w-36", "w-24"]
const mid = ["w-40", "w-32", "w-44", "w-36", "w-28", "w-40"]

export type SkeletonTextProps = React.ComponentProps<"div"> & { lines?: number }

/** A paragraph: several lines, the last one short. */
export function SkeletonText({ lines = 3, className, ...props }: SkeletonTextProps) {
  return (
    <div data-slot="skeleton-text" aria-hidden="true" className={cn("grid gap-2.5", className)} {...props}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={i === lines - 1 && lines > 1 ? "w-1/2" : ragged[i % ragged.length]} />
      ))}
    </div>
  )
}

export type SkeletonListProps = React.ComponentProps<"div"> & {
  items?: number
  /** A circle before each row, for lists of people. */
  avatar?: boolean
  /** A short block at the end of each row, where a time or a badge will be. */
  trailing?: boolean
}

/** Rows of a list: an optional circle, two lines, and a short block at the end. */
export function SkeletonList({
  items = 4,
  avatar = true,
  trailing = true,
  className,
  ...props
}: SkeletonListProps) {
  return (
    <div data-slot="skeleton-list" aria-hidden="true" className={cn("divide-y divide-border", className)} {...props}>
      {Array.from({ length: items }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          {avatar ? <Skeleton shape="circle" /> : null}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className={cn("max-w-full", mid[i % mid.length])} />
            <Skeleton className={cn("h-2.5 max-w-full", short[(i + 2) % short.length])} />
          </div>
          {trailing ? <Skeleton className="h-6 w-16" /> : null}
        </div>
      ))}
    </div>
  )
}

export type SkeletonTableProps = React.ComponentProps<"div"> & {
  rows?: number
  columns?: number
}

/** A header row and body rows, set out on the same grid a table would use. */
export function SkeletonTable({ rows = 5, columns = 4, className, style, ...props }: SkeletonTableProps) {
  const grid = {
    gridTemplateColumns: `minmax(0,1.6fr) repeat(${Math.max(columns - 1, 1)}, minmax(0,1fr))`,
  }
  return (
    <div data-slot="skeleton-table" aria-hidden="true" className={cn("text-sm", className)} style={style} {...props}>
      <div className="grid items-center gap-4 border-b border-border px-5 py-3" style={grid}>
        {Array.from({ length: columns }, (_, c) => (
          <Skeleton key={c} className={cn("h-2.5", c === 0 ? "w-16" : "w-12")} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          className="grid items-center gap-4 border-b border-border px-5 py-3.5 last:border-b-0"
          style={grid}
        >
          {Array.from({ length: columns }, (_, c) =>
            c === 0 ? (
              <div key={c} className="flex min-w-0 flex-col gap-2.5">
                <Skeleton className={cn("h-3.5 max-w-full", mid[(r + 1) % mid.length])} />
                <Skeleton className={cn("max-w-full", short[r % short.length])} />
              </div>
            ) : c === columns - 1 ? (
              <Skeleton key={c} className="h-6 w-20 max-w-full" />
            ) : (
              <Skeleton key={c} className={cn("max-w-full", short[(r + c) % short.length])} />
            )
          )}
        </div>
      ))}
    </div>
  )
}

export type SkeletonCardProps = React.ComponentProps<"div"> & {
  /** Rows in the body of the card. */
  rows?: number
  /** Two button-sized blocks under the rows. */
  footer?: boolean
}

/** A panel with a heading, a list of rows and, if wanted, a row of buttons. */
export function SkeletonCard({ rows = 4, footer = true, className, ...props }: SkeletonCardProps) {
  return (
    <div
      data-slot="skeleton-card"
      aria-hidden="true"
      className={cn("rounded-card border border-border bg-card", className)}
      {...props}
    >
      <div className="flex items-center justify-between gap-4 px-5 pb-1 pt-5">
        <div className="grid gap-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="w-24" />
        </div>
        <Skeleton className="h-8 w-20 rounded-button" />
      </div>
      <SkeletonList items={rows} className="px-5" />
      {footer ? (
        <div className="flex gap-2 border-t border-border px-5 py-4">
          <Skeleton className="h-9 w-28 rounded-button" />
          <Skeleton className="h-9 w-20 rounded-button" />
        </div>
      ) : null}
    </div>
  )
}
