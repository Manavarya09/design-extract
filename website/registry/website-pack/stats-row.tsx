// designlang Website pack: stats row.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type StatsRowItem = { value: string; label: string }

export type StatsRowProps = {
  title?: string
  source?: string
  stats?: StatsRowItem[]
  className?: string
}

const defaultStats: StatsRowItem[] = [
  { value: "62%", label: "fewer no-shows in the first three months" },
  { value: "9 hrs", label: "of phone time saved at the front desk each week" },
  { value: "4 in 5", label: "cancelled slots filled from the waiting list" },
]

export function StatsRow({
  title = "What changes after a clinic switches",
  source = "Median across 310 clinics that joined in 2025, measured against their own previous quarter.",
  stats = defaultStats,
  className,
}: StatsRowProps) {
  return (
    <section
      className={cn(
        "border-y border-border bg-card text-card-foreground",
        className
      )}
    >
      <div className="mx-auto grid w-full max-w-6xl gap-x-12 gap-y-10 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <h2 className="text-2xl font-pack-heading tracking-tight text-balance">
            {title}
          </h2>
          {source ? (
            <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-muted-foreground">
              {source}
            </p>
          ) : null}
        </div>

        <dl className="grid gap-y-8 sm:grid-cols-3 lg:col-span-8">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col-reverse justify-end gap-2 border-l border-border pl-5"
            >
              <dt className="max-w-[22ch] text-sm leading-snug text-muted-foreground">
                {stat.label}
              </dt>
              <dd className="text-display font-pack-display tracking-display">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
