import * as React from "react"

import { SlidingTabs, type SlidingTabsProps } from "../sliding-tabs"

function Panel({ title, text, rows }: { title: string; text: string; rows: [string, string][] }) {
  return (
    <div className="relative isolate overflow-hidden rounded-card border border-border bg-card p-5 text-card-foreground sm:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-primary/15 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 -z-10 h-px bg-linear-to-r from-transparent via-ring/70 to-transparent" />
      <h3 className="text-base font-pack-heading">{title}</h3>
      <p className="mt-1.5 max-w-[52ch] text-sm leading-relaxed text-muted-foreground">{text}</p>
      <dl className="mt-5 divide-y divide-border border-t border-border text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="text-right font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const TABS = [
  {
    label: "Bookings",
    content: (
      <Panel
        title="Online booking"
        text="Patients pick a time from the gaps you open. New bookings land in the diary without a phone call."
        rows={[["Booked today", "42"], ["Booked online", "31"], ["Next free slot", "Thu 09:40"]]}
      />
    ),
  },
  {
    label: "Reminders",
    content: (
      <Panel
        title="Text reminders"
        text="A text goes out the day before each visit. One tap confirms it, or hands the slot back."
        rows={[["Sent this week", "186"], ["Confirmed", "171"], ["Slots handed back", "9"]]}
      />
    ),
  },
  {
    label: "Waiting list",
    content: (
      <Panel
        title="Waiting list"
        text="When a slot is handed back, the next person on the list is offered it and has an hour to accept."
        rows={[["People waiting", "14"], ["Slots refilled this week", "7"], ["Typical wait", "3 days"]]}
      />
    ),
  },
  {
    label: "Reports",
    content: (
      <Panel
        title="Monthly report"
        text="Missed visits, busy hours and empty chair time for each room, sent on the first of the month."
        rows={[["Missed visits", "2.1%"], ["Busiest hour", "Tue 10:00"], ["Empty chair time", "6 hours"]]}
      />
    ),
  },
]

export default function Demo(props: SlidingTabsProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden">
        <div className="w-[27rem] scale-[1.7]">
          <SlidingTabs {...rest} tabs={TABS} label="Harbor features" autoplay />
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-xl min-w-0">
        <p className="text-sm text-muted-foreground">Harbor for clinics</p>
        <h2 className="mt-2 text-title font-pack-display tracking-display text-balance">One diary for the front desk</h2>
        <p className="mt-3 mb-7 text-sm text-muted-foreground">Pick a tab, or use the arrow keys.</p>
        <SlidingTabs {...rest} tabs={TABS} label="Harbor features" autoplay />
      </div>
    </div>
  )
}
