// designlang Website pack: feature grid.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FeatureGridItem = { title: string; description: string }

export type FeatureGridProps = {
  title?: string
  description?: string
  /** The one feature given the large cell. */
  lead?: FeatureGridItem
  /** Shown at the foot of the large cell. The drawn text message is a stand-in. */
  leadVisual?: React.ReactNode
  features?: FeatureGridItem[]
  className?: string
}

const defaultFeatures: FeatureGridItem[] = [
  { title: "Online booking", description: "Patients choose from the times you open, on any device, without an account." },
  { title: "Waiting list", description: "A cancelled slot is offered to the next person in line, in the order they joined." },
  { title: "Shared calendars", description: "One view for every room and clinician, so nobody is booked twice." },
  { title: "Intake forms", description: "Questions are answered before the visit and arrive attached to the booking." },
]

export function FeatureGrid({
  title = "Everything between “I need an appointment” and the visit",
  description = "Four parts that work together, and one that most clinics switch on first.",
  lead = {
    title: "Reminders that get answered",
    description: "A text the day before, with one tap to confirm or move. No-shows drop without a phone call.",
  },
  leadVisual,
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
          <p className="text-body text-muted-foreground lg:col-span-5">
            {description}
          </p>
        </div>

        <div className="mt-12 grid gap-x-10 gap-y-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-10 rounded-card border border-border bg-card p-6 text-card-foreground sm:p-8 lg:col-span-5">
            <div>
              <h3 className="text-xl font-pack-heading tracking-tight">
                {lead.title}
              </h3>
              <p className="mt-2 max-w-[40ch] text-body text-muted-foreground">
                {lead.description}
              </p>
            </div>
            {leadVisual ?? <ReminderMessage />}
          </div>

          <ul className="grid content-start gap-x-10 sm:grid-cols-2 lg:col-span-7">
            {features.map((feature) => (
              <li key={feature.title} className="border-t border-border py-6">
                <h3 className="text-lg font-pack-heading tracking-tight">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function ReminderMessage() {
  return (
    <div
      role="img"
      aria-label="A reminder text with buttons to confirm or move the appointment"
      className="max-w-xs text-sm"
    >
      <p className="mb-2 text-xs text-muted-foreground">Tuesday, 17:00</p>
      <div className="rounded-card rounded-bl-none border border-border bg-background p-3.5 text-foreground">
        Hello Amara, you are booked with Dr Reyes tomorrow at 09:30. Can you
        still make it?
      </div>
      <div className="mt-2 flex gap-2">
        <span className="rounded-button bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
          Yes, see you then
        </span>
        <span className="rounded-button border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground">
          Move it
        </span>
      </div>
    </div>
  )
}
