// designlang Website pack: hero with product shot.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HeroProductProps = {
  title?: string
  description?: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  note?: string
  /** Your own screenshot or image. The drawn schedule is a stand-in. */
  shot?: React.ReactNode
  className?: string
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function HeroProduct({
  title = "Bookings your front desk never has to chase",
  description = "Harbor lets patients pick a time, reminds them the day before, and fills cancelled slots from your waiting list.",
  primary = { label: "Start free", href: "#start" },
  secondary = { label: "See a clinic use it", href: "#story" },
  note = "Free for 14 days. No card needed.",
  shot,
  className,
}: HeroProductProps) {
  return (
    <section
      className={cn(
        "overflow-hidden bg-background text-foreground",
        className
      )}
    >
      <div className="mx-auto grid w-full max-w-6xl gap-x-10 gap-y-12 px-5 pt-14 sm:px-8 lg:grid-cols-12 lg:pt-20">
        <div className="pb-2 lg:col-span-5 lg:pb-24">
          <h1 className="text-display font-pack-display tracking-display text-balance">
            {title}
          </h1>
          <p className="mt-5 max-w-[38ch] text-body text-muted-foreground">
            {description}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={primary.href}
              className={cn(
                "inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 motion-reduce:transition-none",
                focus
              )}
            >
              {primary.label}
            </a>
            <a
              href={secondary.href}
              className={cn(
                "inline-flex h-11 items-center rounded-button border border-input px-5 text-sm font-medium transition-colors hover:bg-card motion-reduce:transition-none",
                focus
              )}
            >
              {secondary.label}
            </a>
          </div>
          {note ? (
            <p className="mt-4 text-sm text-muted-foreground">{note}</p>
          ) : null}
        </div>

        {/* The shot sits low and runs off the right edge on wide screens. */}
        <div className="lg:col-span-7 lg:-mr-24 lg:self-end">
          {shot ?? <ScheduleShot />}
        </div>
      </div>
    </section>
  )
}

const days = ["Mon 12", "Tue 13", "Wed 14", "Thu 15"]

// Each booking: day column, first row, rows tall, patient, visit, filled?
const bookings: [number, number, number, string, string, boolean][] = [
  [1, 1, 2, "A. Okafor", "Check-up", true],
  [1, 4, 1, "J. Lindqvist", "Follow-up", false],
  [2, 2, 2, "M. Castillo", "New patient", false],
  [2, 5, 1, "From waiting list", "Filled 08:12", true],
  [3, 1, 1, "R. Banerjee", "Follow-up", false],
  [3, 3, 2, "S. Whitlock", "Check-up", true],
  [4, 2, 1, "T. Nakamura", "Review", false],
  [4, 4, 2, "E. Fontaine", "New patient", false],
]

function ScheduleShot() {
  return (
    <div
      role="img"
      aria-label="A week of clinic bookings in Harbor, with one slot filled from the waiting list"
      className="rounded-t-card border border-b-0 border-border bg-card"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3 text-sm">
        <span className="font-pack-heading">Week of 12 May</span>
        <span className="text-muted-foreground">Room 2</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4">
        {days.map((day, column) => (
          <div
            key={day}
            className={cn(
              "border-border px-2.5 pb-3 pt-2.5",
              column > 0 && "border-l",
              column > 1 && "hidden sm:block"
            )}
          >
            <p className="mb-2 text-xs text-muted-foreground">{day}</p>
            <div className="grid grid-rows-[repeat(5,2.75rem)] gap-1.5">
              {bookings
                .filter((booking) => booking[0] === column + 1)
                .map(([, row, span, who, what, filled]) => (
                  <div
                    key={who}
                    style={{ gridRow: `${row} / span ${span}` }}
                    className={cn(
                      "overflow-hidden rounded-button px-2 py-1.5 text-xs leading-tight",
                      filled
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-background"
                    )}
                  >
                    <p className="truncate font-medium">{who}</p>
                    <p
                      className={cn(
                        "truncate",
                        !filled && "text-muted-foreground"
                      )}
                    >
                      {what}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
