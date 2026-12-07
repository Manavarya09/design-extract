// designlang UI: pagination.
// Written for the library; no third-party code.
// Page links with previous and next, gaps worked out from the page, the page
// count and how many neighbours to show. On a narrow screen it becomes
// "Page 3 of 12". Controlled: pass `page` and either `onPageChange` (buttons)
// or `hrefFor` (links). `PaginationSummary` adds the rows shown and an
// optional rows-per-page select.

import * as React from "react"

import { cn } from "@/lib/utils"

export type PageRangeItem = number | "gap-before" | "gap-after"

/**
 * The pages to show: always the first and last, the current page with
 * `siblings` pages either side, and a gap wherever pages are left out. The
 * list keeps the same length as the page moves, so the control does not jump.
 */
export function pageRange(page: number, pageCount: number, siblings = 1): PageRangeItem[] {
  const count = Math.max(1, Math.floor(pageCount))
  const current = Math.min(Math.max(1, Math.floor(page)), count)
  const around = Math.max(0, Math.floor(siblings))
  const span = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i)

  // first + gap + siblings + current + siblings + gap + last
  if (count <= around * 2 + 5) return span(1, count)

  const edge = around * 2 + 3
  const left = Math.max(current - around, 1)
  const right = Math.min(current + around, count)
  const gapBefore = left > 3
  const gapAfter = right < count - 2

  if (!gapBefore && gapAfter) return [...span(1, edge), "gap-after", count]
  if (gapBefore && !gapAfter) return [1, "gap-before", ...span(count - edge + 1, count)]
  return [1, "gap-before", ...span(left, right), "gap-after", count]
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const sizes = {
  sm: { cell: "h-7 min-w-7 px-1.5 text-xs", step: "h-7 gap-1 px-2 text-xs", icon: "size-3.5", text: "text-xs" },
  md: { cell: "h-9 min-w-9 px-2 text-sm", step: "h-9 gap-1.5 px-3 text-sm", icon: "size-4", text: "text-sm" },
}

export type PaginationProps = Omit<React.ComponentProps<"nav">, "children"> & {
  /** The current page, counted from 1. */
  page: number
  pageCount: number
  /** Renders buttons and calls this with the page asked for. */
  onPageChange?: (page: number) => void
  /** Renders links instead of buttons, for pages that live at their own address. */
  hrefFor?: (page: number) => string
  /** Pages shown either side of the current one. */
  siblings?: number
  size?: keyof typeof sizes
  /** "Page 3 of 12" in place of the page links. `auto` does so under 640px. */
  compact?: boolean | "auto"
  previousLabel?: string
  nextLabel?: string
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  hrefFor,
  siblings = 1,
  size = "md",
  compact = "auto",
  previousLabel = "Previous",
  nextLabel = "Next",
  className,
  "aria-label": label = "Pagination",
  ...props
}: PaginationProps) {
  const count = Math.max(1, Math.floor(pageCount))
  const current = Math.min(Math.max(1, Math.floor(page)), count)
  const s = sizes[size]

  // A link when there is an address, a button otherwise, and plain text when
  // there is nowhere to go (previous on page 1, next on the last page).
  const target = (
    to: number,
    className: string,
    children: React.ReactNode,
    extra?: { "aria-label"?: string; "aria-current"?: "page"; rel?: string }
  ) => {
    const off = to < 1 || to > count
    if (hrefFor && !off)
      return (
        <a href={hrefFor(to)} className={className} {...extra}>
          {children}
        </a>
      )
    return (
      <button
        type="button"
        disabled={off}
        onClick={off ? undefined : () => onPageChange?.(to)}
        className={className}
        {...extra}
        rel={undefined}
      >
        {children}
      </button>
    )
  }

  const step = cn(
    "inline-flex shrink-0 cursor-pointer items-center rounded-button border border-input bg-background font-medium text-foreground transition-colors hover:border-foreground disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
    s.step,
    focus
  )
  const cell = cn(
    "inline-flex cursor-pointer items-center justify-center rounded-button border border-transparent font-medium tabular-nums text-foreground transition-colors hover:border-input motion-reduce:transition-none",
    s.cell,
    focus
  )

  return (
    <nav
      data-slot="pagination"
      aria-label={label}
      className={cn("flex items-center gap-1.5", className)}
      {...props}
    >
      {target(
        current - 1,
        step,
        <>
          <Chevron className={cn(s.icon, "rotate-180")} />
          <span className={size === "sm" ? "sr-only" : "max-sm:sr-only"}>{previousLabel}</span>
        </>,
        { rel: "prev" }
      )}

      {compact === true ? null : (
        <ul
          data-slot="pagination-pages"
          className={cn("items-center gap-0.5", compact === "auto" ? "hidden sm:flex" : "flex")}
        >
          {pageRange(current, count, siblings).map((item) =>
            typeof item === "number" ? (
              <li key={item}>
                {target(
                  item,
                  cn(
                    cell,
                    item === current &&
                      "border-foreground bg-foreground text-background hover:border-foreground"
                  ),
                  item,
                  item === current
                    ? { "aria-label": `Page ${item}`, "aria-current": "page" }
                    : { "aria-label": `Page ${item}` }
                )}
              </li>
            ) : (
              <li
                key={item}
                aria-hidden="true"
                className={cn("inline-flex items-end justify-center pb-1.5 text-muted-foreground", s.cell)}
              >
                <svg viewBox="0 0 16 4" className="h-1 w-4" fill="currentColor">
                  <circle cx="3" cy="2" r="1.1" />
                  <circle cx="8" cy="2" r="1.1" />
                  <circle cx="13" cy="2" r="1.1" />
                </svg>
              </li>
            )
          )}
        </ul>
      )}

      {compact === false ? null : (
        <p
          data-slot="pagination-compact"
          className={cn(
            "px-2 whitespace-nowrap text-muted-foreground tabular-nums",
            s.text,
            compact === "auto" && "sm:hidden"
          )}
        >
          Page <span className="font-medium text-foreground">{current}</span> of{" "}
          <span className="font-medium text-foreground">{count}</span>
        </p>
      )}

      {target(
        current + 1,
        step,
        <>
          <span className={size === "sm" ? "sr-only" : "max-sm:sr-only"}>{nextLabel}</span>
          <Chevron className={s.icon} />
        </>,
        { rel: "next" }
      )}
    </nav>
  )
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={cn("shrink-0", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </svg>
  )
}

export type PaginationSummaryProps = Omit<React.ComponentProps<"div">, "children"> & {
  page: number
  pageSize: number
  /** How many rows there are in all. */
  total: number
  /** What a row is: "visits", "patients". */
  noun?: string
  /** With `onPageSizeChange`, adds a rows-per-page select. */
  pageSizeOptions?: number[]
  onPageSizeChange?: (pageSize: number) => void
  size?: keyof typeof sizes
}

export function PaginationSummary({
  page,
  pageSize,
  total,
  noun = "rows",
  pageSizeOptions,
  onPageSizeChange,
  size = "md",
  className,
  ...props
}: PaginationSummaryProps) {
  const id = React.useId()
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, total)
  const s = sizes[size]
  return (
    <div
      data-slot="pagination-summary"
      className={cn("flex flex-wrap items-center gap-x-5 gap-y-2 text-muted-foreground", s.text, className)}
      {...props}
    >
      <p className="tabular-nums" aria-live="polite">
        <span className="font-medium text-foreground">
          {first} to {last}
        </span>{" "}
        of {total} {noun}
      </p>
      {pageSizeOptions && onPageSizeChange ? (
        <div className="flex items-center gap-2">
          <label htmlFor={id}>Rows per page</label>
          <span className="relative inline-flex">
            <select
              id={id}
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className={cn(
                "cursor-pointer appearance-none rounded-button border border-input bg-background pr-7 pl-2.5 font-medium tabular-nums text-foreground",
                size === "sm" ? "h-7 text-xs" : "h-9 text-sm",
                focus
              )}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <Chevron className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 rotate-90 text-foreground" />
          </span>
        </div>
      ) : null}
    </div>
  )
}
