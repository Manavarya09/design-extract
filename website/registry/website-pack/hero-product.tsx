// designlang Website pack: hero with product shot.
// Written for the pack; no third-party code. The product shot is drawn in
// markup so it takes the theme; pass your own through `shot`.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HeroProductProps = {
  title?: string
  description?: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  /** Short reassurances under the buttons. */
  notes?: string[]
  /** A line of proof with initials standing in for faces. */
  proof?: { people: string[]; text: string }
  /** split: text left, product right and running off the edge. centred: text above, product below. */
  layout?: "split" | "centred"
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
  notes = ["Free for 14 days", "No card needed"],
  proof = {
    people: ["PR", "MK", "IB", "AT"],
    text: "Front desks at 310 clinics book with Harbor",
  },
  layout = "split",
  shot,
  className,
}: HeroProductProps) {
  const centred = layout === "centred"
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden bg-background text-foreground",
        className
      )}
    >
      {/* Ruled paper behind the product, fading out towards the text. */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem]",
          centred
            ? "[mask-image:linear-gradient(to_bottom,transparent_35%,black)]"
            : "[mask-image:linear-gradient(to_right,transparent_30%,black)]"
        )}
      />
      <div
        className={cn(
          "mx-auto grid w-full max-w-6xl gap-x-10 gap-y-14 px-5 pt-14 sm:px-8 lg:pt-20",
          !centred && "lg:grid-cols-12"
        )}
      >
        <div
          className={cn(
            "motion-safe:animate-pack-rise",
            centred
              ? "mx-auto flex max-w-3xl flex-col items-center text-center"
              : "pb-2 lg:col-span-5 lg:pb-24"
          )}
        >
          <h1 className="text-display font-pack-display tracking-display text-balance">
            {title}
          </h1>
          <p
            className={cn(
              "mt-5 text-body text-muted-foreground text-pretty",
              centred ? "max-w-[52ch]" : "max-w-[38ch]"
            )}
          >
            {description}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={primary.href}
              className={cn(
                "group inline-flex h-11 items-center gap-2 rounded-button bg-primary pl-5 pr-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 motion-reduce:transition-none",
                focus
              )}
            >
              {primary.label}
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />
              </svg>
            </a>
            <a
              href={secondary.href}
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-button border border-input bg-background px-5 text-sm font-medium transition-colors hover:bg-card motion-reduce:transition-none",
                focus
              )}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className="size-3"
                fill="currentColor"
              >
                <path d="M3 1.8v8.4a.5.5 0 0 0 .76.43l6.9-4.2a.5.5 0 0 0 0-.86l-6.9-4.2A.5.5 0 0 0 3 1.8Z" />
              </svg>
              {secondary.label}
            </a>
          </div>
          {notes.length ? (
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {notes.map((note) => (
                <li key={note} className="flex items-center gap-1.5">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 12 12"
                    className="size-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
                  </svg>
                  {note}
                </li>
              ))}
            </ul>
          ) : null}
          {proof ? (
            <div
              className={cn(
                "mt-10 flex items-center gap-3 border-t border-border pt-5",
                centred && "border-t-0 pt-0"
              )}
            >
              <span aria-hidden="true" className="flex -space-x-2">
                {proof.people.map((initials) => (
                  <span
                    key={initials}
                    className="grid size-8 place-items-center rounded-full border-2 border-background bg-card text-[0.6875rem] font-medium text-card-foreground"
                  >
                    {initials}
                  </span>
                ))}
              </span>
              <p className="text-sm text-muted-foreground">{proof.text}</p>
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "motion-safe:animate-pack-rise motion-safe:[animation-delay:120ms]",
            centred
              ? "mx-auto w-full max-w-5xl"
              : "lg:col-span-7 lg:-mr-28 lg:self-end"
          )}
        >
          {shot ?? <ScheduleShot />}
        </div>
      </div>
    </section>
  )
}

const hours = ["08:00", "09:00", "10:00", "11:00", "12:00"]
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
      aria-label="A week of clinic bookings in Harbor. A reminder has been confirmed and a cancelled slot has been filled from the waiting list."
      className="relative pt-6"
    >
      <div className="overflow-hidden rounded-t-card border border-b-0 border-border bg-card text-card-foreground shadow-2xl">
        {/* Window bar */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
          <span className="flex gap-1.5">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-2.5 rounded-full border border-input"
              />
            ))}
          </span>
          <span className="mx-auto hidden h-6 w-56 items-center justify-center rounded-button border border-border bg-background text-[0.6875rem] text-muted-foreground sm:flex">
            harbor.example/schedule
          </span>
        </div>
        <div className="grid sm:grid-cols-[3rem_1fr]">
          {/* Rail */}
          <div className="hidden flex-col items-center gap-2 border-r border-border py-3 sm:flex">
            {[true, false, false, false].map((on, index) => (
              <span
                key={index}
                className={cn(
                  "size-7 rounded-button border border-border",
                  on ? "border-transparent bg-primary" : "bg-background"
                )}
              />
            ))}
          </div>
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 text-sm">
              <span className="font-pack-heading">Week of 12 May</span>
              <span className="flex rounded-button border border-border bg-background p-0.5 text-xs">
                <span className="px-2 py-0.5 text-muted-foreground">Room 1</span>
                <span className="rounded-[calc(var(--radius-button)-2px)] bg-foreground px-2 py-0.5 text-background">
                  Room 2
                </span>
                <span className="hidden px-2 py-0.5 text-muted-foreground sm:inline">
                  Room 3
                </span>
              </span>
            </div>
            <div className="grid grid-cols-[2.75rem_repeat(2,1fr)] sm:grid-cols-[2.75rem_repeat(4,1fr)]">
              <div className="grid grid-rows-[repeat(5,2.75rem)] gap-1.5 pb-3 pt-9 text-right text-[0.6875rem] text-muted-foreground">
                {hours.map((hour) => (
                  <span key={hour} className="pr-2">
                    {hour}
                  </span>
                ))}
              </div>
              {days.map((day, column) => (
                <div
                  key={day}
                  className={cn(
                    "border-l border-border px-2 pb-3 pt-2.5",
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
                              : "border border-border bg-background text-foreground"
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
        </div>
      </div>

      {/* Two notices laid over the window. */}
      <div className="absolute left-3 top-0 flex max-w-[15rem] items-start gap-2.5 rounded-card border border-border bg-background p-3 text-xs shadow-lg motion-safe:animate-pack-rise motion-safe:[animation-delay:450ms] sm:-left-6">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <svg
            viewBox="0 0 12 12"
            className="size-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
          </svg>
        </span>
        <span>
          <span className="block font-medium text-foreground">
            R. Banerjee confirmed
          </span>
          <span className="block text-muted-foreground">
            Replied to the reminder text
          </span>
        </span>
      </div>
      <div className="absolute bottom-5 right-3 hidden w-60 rounded-card border border-border bg-background p-3 text-xs shadow-lg motion-safe:animate-pack-rise motion-safe:[animation-delay:650ms] sm:block lg:right-32">
        <p className="flex items-center justify-between font-medium text-foreground">
          Slot filled
          <span className="font-normal text-muted-foreground">08:12</span>
        </p>
        <p className="mt-1 text-muted-foreground">
          Offered to 3 people on the waiting list. Taken in 4 minutes.
        </p>
        <span className="mt-2.5 flex h-1.5 overflow-hidden rounded-full bg-card">
          <span className="w-full origin-left rounded-full bg-primary" />
        </span>
      </div>
    </div>
  )
}
