// designlang Website pack: comparison table.
// Written for the pack; no third-party code. A real table: your column is
// raised and filled, the others are plain. On a narrow screen the table
// scrolls sideways and the feature names stay in view.

import * as React from "react"

import { cn } from "@/lib/utils"

/** `true` and `false` draw a tick or a dash; a string is shown as written. */
export type ComparisonCell = boolean | string

export type ComparisonRow = { feature: string; cells: ComparisonCell[] }

export type ComparisonColumn = { name: string; note?: string }

export type ComparisonTableProps = {
  title?: string
  description?: string
  /** The first column is yours and is the one picked out. */
  columns?: ComparisonColumn[]
  rows?: ComparisonRow[]
  /** A button at the foot of your column. */
  cta?: { label: string; href: string }
  className?: string
}

const defaultColumns: ComparisonColumn[] = [
  { name: "Harbor", note: "From $19 a month" },
  { name: "Phone and paper", note: "A receptionist's morning" },
  { name: "A general calendar app", note: "Free to $12 a seat" },
]

const defaultRows: ComparisonRow[] = [
  { feature: "Patients book online, any hour", cells: [true, false, true] },
  { feature: "Reminder texts with one-tap confirm", cells: [true, false, "Email only"] },
  { feature: "Waiting list fills cancelled slots", cells: [true, false, false] },
  { feature: "One calendar for every room", cells: [true, "On the wall", "One per person"] },
  { feature: "Intake form attached to the booking", cells: [true, "Clipboard", false] },
  { feature: "Time to set up", cells: ["An afternoon", "None", "A day or two"] },
]

export function ComparisonTable({
  title = "Harbor beside what clinics use now",
  description = "The same six jobs, done three ways.",
  columns = defaultColumns,
  rows = defaultRows,
  cta = { label: "Start free", href: "#start" },
  className,
}: ComparisonTableProps) {
  const captionId = React.useId()

  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h2
          id={captionId}
          className="text-title font-pack-display tracking-display text-balance"
        >
          {title}
        </h2>
        <p className="mt-3 text-body text-muted-foreground">{description}</p>

        {/* Focusable so a keyboard can scroll it sideways on a narrow screen. */}
        <div
          role="region"
          aria-labelledby={captionId}
          tabIndex={0}
          className="relative mt-10 overflow-x-auto rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <table className="w-full min-w-[44rem] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-10 w-[32%] bg-background px-5 py-5 align-bottom font-normal"
                >
                  <span className="sr-only">Feature</span>
                </th>
                {columns.map((column, index) => (
                  <th
                    key={column.name}
                    scope="col"
                    className={cn(
                      "px-5 py-5 align-bottom font-normal",
                      index === 0 &&
                        "rounded-t-card bg-primary text-primary-foreground"
                    )}
                  >
                    <span className="block text-lg font-pack-heading tracking-tight">
                      {column.name}
                    </span>
                    {column.note ? (
                      <span
                        className={cn(
                          "mt-0.5 block text-xs",
                          index > 0 && "text-muted-foreground"
                        )}
                      >
                        {column.note}
                      </span>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.feature} className="group">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 border-t border-border bg-background px-5 py-4 font-medium"
                  >
                    {row.feature}
                  </th>
                  {row.cells.map((cell, index) => (
                    <td
                      key={index}
                      className={cn(
                        "border-t border-border px-5 py-4 transition-colors motion-reduce:transition-none",
                        index === 0
                          ? "border-x bg-card font-medium text-card-foreground"
                          : "text-muted-foreground group-hover:text-foreground"
                      )}
                    >
                      <Cell value={cell} own={index === 0} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="sticky left-0 z-10 border-t border-border bg-background" />
                {columns.map((column, index) => (
                  <td
                    key={column.name}
                    className={cn(
                      "border-t border-border px-5 py-5",
                      index === 0 && "rounded-b-card border-x border-b bg-card"
                    )}
                  >
                    {index === 0 && cta ? (
                      <a
                        href={cta.href}
                        className="inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                      >
                        {cta.label}
                      </a>
                    ) : null}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  )
}

function Cell({ value, own }: { value: ComparisonCell; own: boolean }) {
  if (typeof value === "string") return <>{value}</>
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "grid size-6 place-items-center rounded-full",
          value && own && "bg-primary text-primary-foreground",
          value && !own && "border border-input text-foreground"
        )}
      >
        <svg
          viewBox="0 0 16 16"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {value ? <path d="M3.5 8.5 6.5 11.5l6-7" /> : <path d="M4.5 8h7" />}
        </svg>
      </span>
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </>
  )
}
