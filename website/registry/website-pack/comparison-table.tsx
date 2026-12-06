// designlang Website pack: comparison table.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

/** `true` and `false` draw a tick or a dash; a string is shown as written. */
export type ComparisonCell = boolean | string

export type ComparisonRow = { feature: string; cells: ComparisonCell[] }

export type ComparisonTableProps = {
  title?: string
  description?: string
  /** Column names. The first one is yours and is the one picked out. */
  columns?: string[]
  rows?: ComparisonRow[]
  className?: string
}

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
  columns = ["Harbor", "Phone and paper", "A general calendar app"],
  rows = defaultRows,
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
          className="relative mt-10 overflow-x-auto rounded-card border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="w-[34%] px-5 py-4 font-normal">
                  <span className="sr-only">Feature</span>
                </th>
                {columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      "px-5 py-4 text-base font-pack-heading tracking-tight",
                      index === 0 &&
                        "border-t-2 border-t-primary bg-card text-card-foreground"
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.feature} className="border-t border-border">
                  <th scope="row" className="px-5 py-4 font-medium">
                    {row.feature}
                  </th>
                  {row.cells.map((cell, index) => (
                    <td
                      key={index}
                      className={cn(
                        "px-5 py-4",
                        index === 0
                          ? "bg-card font-medium text-card-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      <Cell value={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function Cell({ value }: { value: ComparisonCell }) {
  if (typeof value === "string") return <>{value}</>
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {value ? <path d="M2.5 8.5 6 12l7.5-8" /> : <path d="M4 8h8" />}
      </svg>
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </>
  )
}
