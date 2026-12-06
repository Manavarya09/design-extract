import * as React from "react"

import { StatCards, type StatCardProps } from "../stat-cards"

const week: StatCardProps[] = [
  {
    label: "Visits booked",
    value: "284",
    change: { direction: "up", value: "12%", label: "on last week" },
    series: [212, 226, 219, 241, 238, 254, 284],
    seriesLabel: "Visits booked a week over seven weeks, rising from 212 to 284.",
    emphasis: true,
  },
  {
    label: "No-shows",
    value: "9",
    change: { direction: "down", value: "3", label: "on last week" },
    series: [16, 14, 15, 12, 13, 12, 9],
    seriesLabel: "No-shows a week over seven weeks, falling from 16 to 9.",
  },
  {
    label: "Filled from the waiting list",
    value: "17",
    unit: "slots",
    change: { direction: "up", value: "5", label: "on last week" },
    series: [6, 8, 7, 11, 10, 12, 17],
    seriesLabel: "Slots filled from the waiting list over seven weeks, rising from 6 to 17.",
  },
  {
    label: "Reminders answered",
    value: "91",
    unit: "%",
    change: { direction: "flat", label: "since last week" },
    series: [88, 90, 91, 89, 92, 91, 91],
    seriesLabel: "Share of reminders answered over seven weeks, level at about 91%.",
  },
]

const today: StatCardProps[] = [
  { label: "Visits today", value: "46", change: { direction: "up", value: "4", label: "on Wednesday" }, series: [38, 41, 44, 42, 46] },
  { label: "Still to confirm", value: "7", change: { direction: "down", value: "2", label: "since 9:00" }, series: [14, 12, 11, 9, 7] },
  { label: "Free slots", value: "5", change: { direction: "flat", label: "since 9:00" }, series: [5, 6, 5, 5, 5] },
  { label: "Average wait", value: "2.4", unit: "days", change: { direction: "down", value: "0.6", label: "on April" }, series: [3.4, 3.1, 3.0, 2.7, 2.4] },
]

function Heading({ title, note }: { title: string; note: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 className="text-base font-pack-heading tracking-tight">{title}</h3>
      <p className="text-sm text-muted-foreground">{note}</p>
    </div>
  )
}

export default function StatCardsDemo() {
  return (
    <div className="grid grid-cols-1 gap-10">
      <section>
        <Heading title="This week at Northgate Dental" note="11 to 17 May, against the week before" />
        <StatCards items={week} />
      </section>
      <section>
        <Heading title="Today, compact" note="Thursday 14 May, joined into one strip" />
        <StatCards items={today} density="compact" joined />
      </section>
    </div>
  )
}
