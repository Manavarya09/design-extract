// designlang Website pack: feature grid.
// Written for the pack; no third-party code. A bento: five cells of different
// widths, each with a small drawing of the feature made from markup, so every
// colour comes from the theme.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FeatureGridItem = {
  title: string
  description: string
  /** One of the drawn pictures, or your own node. */
  visual?: "thread" | "waitlist" | "lanes" | "checklist" | "bars" | React.ReactNode
  /** Columns out of 12 the cell takes from the `lg` breakpoint up. */
  span?: 4 | 5 | 6 | 7 | 8 | 12
}

export type FeatureGridProps = {
  title?: string
  description?: string
  features?: FeatureGridItem[]
  className?: string
}

const defaultFeatures: FeatureGridItem[] = [
  { title: "Reminders that get answered", description: "A text the day before, with one tap to confirm or move. No-shows drop without a phone call.", visual: "thread", span: 7 },
  { title: "Waiting list", description: "A cancelled slot is offered to the next person in line, in the order they joined.", visual: "waitlist", span: 5 },
  { title: "Shared calendars", description: "One view for every room and clinician, so nobody is booked twice.", visual: "lanes", span: 4 },
  { title: "Intake forms", description: "Questions are answered before the visit and arrive attached to the booking.", visual: "checklist", span: 4 },
  { title: "A weekly report", description: "Bookings, no-shows and filled slots, sent on Monday morning.", visual: "bars", span: 4 },
]

const spans = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  8: "lg:col-span-8",
  12: "lg:col-span-12",
}

export function FeatureGrid({
  title = "Everything between “I need an appointment” and the visit",
  description = "Five parts that work together. Most clinics switch on reminders first and add the rest in the same week.",
  features = defaultFeatures,
  className,
}: FeatureGridProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-end">
          <h2 className="text-title font-pack-display tracking-display text-balance lg:col-span-7">
            {title}
          </h2>
          <p className="text-body text-muted-foreground text-pretty lg:col-span-5">
            {description}
          </p>
        </div>

        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:mt-14 lg:grid-cols-12">
          {features.map((feature, index) => (
            <li
              key={feature.title}
              className={cn(
                "group flex flex-col overflow-hidden rounded-card border border-border bg-card text-card-foreground transition-colors hover:border-input motion-reduce:transition-none",
                index === 0 && "sm:col-span-2",
                spans[feature.span ?? 4]
              )}
            >
              <div className="p-6 pb-0 sm:p-7 sm:pb-0">
                <h3 className="text-lg font-pack-heading tracking-tight">
                  {feature.title}
                </h3>
                <p className="mt-1.5 max-w-[44ch] text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
              <div
                aria-hidden="true"
                className="mt-auto px-6 pt-6 transition-transform duration-300 ease-out group-hover:-translate-y-1 motion-reduce:transition-none sm:px-7"
              >
                {typeof feature.visual === "string" || !feature.visual
                  ? visuals[(feature.visual as string) ?? "bars"]
                  : feature.visual}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const sheet =
  "rounded-t-[calc(var(--radius-card)-2px)] border border-b-0 border-border bg-background text-foreground"

const visuals: Record<string, React.ReactNode> = {
  // A reminder text and its answer.
  thread: (
    <div className={cn(sheet, "grid gap-2.5 p-4 text-sm sm:p-5")}>
      <p className="text-center text-xs text-muted-foreground">
        Tuesday 16:02
      </p>
      <p className="max-w-[26rem] rounded-card rounded-bl-none border border-border bg-card px-3.5 py-2.5">
        Hello Amara, you are booked with Dr Okafor tomorrow at 09:30. Can you
        still make it?
      </p>
      <div className="flex gap-2">
        <span className="inline-flex h-8 items-center rounded-button border border-input px-3 text-xs font-medium">
          Yes, see you then
        </span>
        <span className="inline-flex h-8 items-center rounded-button border border-input px-3 text-xs font-medium">
          Move it
        </span>
      </div>
      <p className="ml-auto rounded-card rounded-br-none bg-primary px-3.5 py-2.5 font-medium text-primary-foreground">
        Yes, see you then
      </p>
      <p className="ml-auto flex items-center gap-1.5 pb-4 text-xs text-muted-foreground">
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
        </svg>
        Confirmed in the calendar
      </p>
    </div>
  ),
  // The queue, with the offer going to the person at the top.
  waitlist: (
    <div className={cn(sheet, "text-sm")}>
      {[
        ["DM", "Dara Mbeki", "Offered 09:30", true],
        ["LP", "Luis Pereira", "Next in line", false],
        ["NS", "Neha Sato", "Joined Monday", false],
        ["OB", "Owen Brandt", "Joined Monday", false],
      ].map(([initials, name, state, offered], row) => (
        <div
          key={name as string}
          className={cn(
            "flex items-center gap-3 px-4 py-3",
            row > 0 && "border-t border-border"
          )}
        >
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full text-xs font-medium",
              offered
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-card-foreground"
            )}
          >
            {initials}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{state}</span>
        </div>
      ))}
    </div>
  ),
  // Three lanes with bookings that do not overlap.
  lanes: (
    <div className={cn(sheet, "grid gap-2 p-4 text-xs")}>
      {[
        ["Room 1", [[0, 3], [4, 2], [7, 3]]],
        ["Room 2", [[1, 2], [3, 4]]],
        ["Dr Okafor", [[0, 2], [5, 3], [8, 2]]],
      ].map(([lane, blocks], row) => (
        <div key={lane as string} className="grid grid-cols-[4.25rem_1fr] items-center gap-2">
          <span className="truncate text-muted-foreground">{lane}</span>
          <span className="grid h-7 grid-cols-10 gap-1 rounded-button bg-card p-1">
            {(blocks as number[][]).map(([start, length], block) => (
              <span
                key={start}
                style={{ gridColumn: `${start + 1} / span ${length}` }}
                className={cn(
                  "rounded-[3px]",
                  row === 1 && block === 1
                    ? "bg-primary"
                    : "border border-input bg-background"
                )}
              />
            ))}
          </span>
        </div>
      ))}
      <span className="pb-3" />
    </div>
  ),
  // A form with most of its questions answered.
  checklist: (
    <div className={cn(sheet, "p-4 text-sm")}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Before your visit</span>
        <span>3 of 4</span>
      </div>
      <span className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-card">
        <span className="w-3/4 rounded-full bg-primary" />
      </span>
      <ul className="mt-3 grid gap-2 pb-4">
        {[
          ["Reason for the visit", true],
          ["Current medication", true],
          ["Allergies", true],
          ["Insurance details", false],
        ].map(([question, answered]) => (
          <li key={question as string} className="flex items-center gap-2.5">
            <span
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full",
                answered
                  ? "bg-primary text-primary-foreground"
                  : "border border-input"
              )}
            >
              {answered ? (
                <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
                </svg>
              ) : null}
            </span>
            <span className={cn(!answered && "text-muted-foreground")}>
              {question}
            </span>
          </li>
        ))}
      </ul>
    </div>
  ),
  // No-shows by week, falling.
  bars: (
    <div className={cn(sheet, "p-4 text-xs")}>
      <div className="flex items-baseline justify-between">
        <span className="text-muted-foreground">No-shows a week</span>
        <span className="text-base font-pack-heading tabular-nums">14 to 5</span>
      </div>
      <div className="mt-3 flex h-24 items-end gap-1.5 border-b border-border">
        {[14, 13, 11, 12, 9, 8, 6, 5].map((value, week) => (
          <span
            key={week}
            style={{ height: `${(value / 14) * 100}%` }}
            className={cn(
              "flex-1 origin-bottom rounded-t-[3px] motion-safe:animate-pack-grow",
              week === 7 ? "bg-primary" : "border border-b-0 border-input bg-card"
            )}
          />
        ))}
      </div>
      <div className="flex justify-between pb-3 pt-1.5 text-muted-foreground">
        <span>Week 1</span>
        <span>Week 8</span>
      </div>
    </div>
  ),
}
