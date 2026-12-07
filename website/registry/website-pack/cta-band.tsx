// designlang Website pack: call to action band.
// Written for the pack; no third-party code. A band in the brand colour with
// ruled lines in its own ink, and a card from the product leaning out of it.

import * as React from "react"

import { cn } from "@/lib/utils"

export type CtaBandProps = {
  title?: string
  description?: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  /** Replaces the drawn card. Pass null to leave the side empty. */
  aside?: React.ReactNode
  className?: string
}

const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"

export function CtaBand({
  title = "Take your first online booking today",
  description = "Set your hours, share the link, and let the reminders run. Free for 14 days.",
  primary = { label: "Start free", href: "#start" },
  secondary = { label: "Book a 20-minute walkthrough", href: "#demo" },
  aside,
  className,
}: CtaBandProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
        <div className="group relative isolate grid items-center gap-x-12 gap-y-10 overflow-hidden rounded-card bg-primary px-6 py-10 text-primary-foreground sm:px-10 sm:py-14 lg:grid-cols-12">
          <svg
            aria-hidden="true"
            className="absolute inset-0 -z-10 size-full stroke-current opacity-15"
          >
            <defs>
              <pattern id="cta-band-rule" width="44" height="44" patternUnits="userSpaceOnUse">
                <path d="M44 0H0v44" fill="none" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#cta-band-rule)" stroke="none" />
          </svg>

          <div className="lg:col-span-7">
            <h2 className="text-title font-pack-display tracking-display text-balance">
              {title}
            </h2>
            <p className="mt-4 max-w-[46ch] text-body">{description}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a
                href={primary.href}
                className={cn(
                  "group/button inline-flex h-11 items-center gap-2 rounded-button bg-background pl-5 pr-4 text-sm font-medium text-foreground",
                  ring
                )}
              >
                {primary.label}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="size-3 transition-transform duration-200 group-hover/button:translate-x-0.5 motion-reduce:transition-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 6h8M6.5 2.5 10 6 6.5 9.5" />
                </svg>
              </a>
              {secondary ? (
                <a
                  href={secondary.href}
                  className={cn(
                    "rounded-button text-sm font-medium underline underline-offset-4",
                    ring
                  )}
                >
                  {secondary.label}
                </a>
              ) : null}
            </div>
          </div>

          {aside === null ? null : (
            <div className="lg:col-span-5 lg:-mb-24 lg:translate-x-6 lg:self-end">
              {aside ?? <TodayCard />}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

const today: [string, string, string, boolean][] = [
  ["09:00", "A. Okafor", "Confirmed", true],
  ["09:30", "R. Banerjee", "Confirmed", true],
  ["10:30", "From waiting list", "Filled 08:12", true],
  ["11:00", "M. Castillo", "Reminder sent", false],
  ["11:30", "J. Lindqvist", "Reminder sent", false],
]

function TodayCard() {
  return (
    <div
      role="img"
      aria-label="Today's bookings in Harbor: five appointments, three already confirmed"
      className="rounded-card border border-border bg-background text-foreground shadow-2xl transition-transform duration-500 ease-out group-hover:-translate-y-2 motion-reduce:transition-none lg:rotate-2"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3 text-sm">
        <span className="font-pack-heading">Today</span>
        <span className="text-xs text-muted-foreground">3 of 5 confirmed</span>
      </div>
      <ul className="text-sm">
        {today.map(([time, who, state, done], row) => (
          <li
            key={time}
            className={cn(
              "flex items-center gap-3 px-4 py-2.5",
              row > 0 && "border-t border-border"
            )}
          >
            <span className="w-10 tabular-nums text-muted-foreground">{time}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{who}</span>
            <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className={cn(
                  "size-2 rounded-full",
                  done ? "bg-primary" : "border border-input"
                )}
              />
              {state}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
